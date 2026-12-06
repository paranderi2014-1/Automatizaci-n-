import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, Type } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY no está configurada en el entorno del servidor.");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes("GEMINI_API_KEY")) {
    return {
      status: 503,
      message: "La clave GEMINI_API_KEY no está configurada en Settings > Secrets.",
    };
  }
  if (msg.includes("403") || msg.includes("PERMISSION_DENIED") || msg.includes("API_KEY_INVALID")) {
    return {
      status: 403,
      message: "Error de autenticación con Gemini API. Verifique su clave en Settings > Secrets.",
    };
  }
  if (msg.includes("429") || msg.includes("RESOURCE_EXHAUSTED")) {
    return {
      status: 429,
      message: "Límite de cuota alcanzado en Gemini API. Intente nuevamente en unos instantes.",
    };
  }
  return {
    status: 500,
    message: `Error en el servicio de análisis jurídico: ${msg}`,
  };
}

interface GroundingLink {
  title: string;
  url: string;
}

function extractGroundingLinks(response: unknown): GroundingLink[] {
  const r = response as {
    candidates?: Array<{
      groundingMetadata?: {
        groundingChunks?: Array<{
          web?: { uri?: string; title?: string };
        }>;
      };
    }>;
  };
  const chunks = r?.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
  const seen = new Set<string>();
  const links: GroundingLink[] = [];
  for (const chunk of chunks) {
    const uri = chunk?.web?.uri;
    if (uri && !seen.has(uri)) {
      seen.add(uri);
      links.push({
        title: chunk.web?.title || uri,
        url: uri,
      });
    }
  }
  return links;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "4mb" }));

  // 1. Verificación real de conectividad con portales jurídicos oficiales de Paraguay
  app.get("/api/sources/ping", async (_req, res) => {
    const targets = [
      { id: "bacn", name: "BACN Leyes Paraguayas", url: "https://www.bacn.gov.py/leyes-paraguayas" },
      { id: "pj", name: "Poder Judicial", url: "https://www.pj.gov.py/" },
      { id: "csj_leg", name: "Legislación CSJ", url: "https://www.csj.gov.py/legislacion/" },
      { id: "csj_jur", name: "Jurisprudencia CSJ", url: "https://www.csj.gov.py/jurisprudencia/" },
      { id: "csj_ges", name: "Gestión CSJ", url: "https://www.csj.gov.py/gestion/" },
      { id: "csj_portal", name: "Portal CSJ", url: "https://www.csj.gov.py/portal" },
    ];

    const checks = await Promise.all(
      targets.map(async (target) => {
        const started = Date.now();
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 5000);
        try {
          const response = await fetch(target.url, {
            method: "HEAD",
            signal: controller.signal,
            headers: {
              "User-Agent": "LexIA-Paraguay-Verifier/1.0",
            },
          });
          clearTimeout(timer);
          return {
            ...target,
            reachable: response.ok || (response.status >= 200 && response.status < 405),
            statusCode: response.status,
            latencyMs: Date.now() - started,
            checkedAt: new Date().toISOString(),
          };
        } catch {
          clearTimeout(timer);
          return {
            ...target,
            reachable: false,
            statusCode: 0,
            latencyMs: Date.now() - started,
            checkedAt: new Date().toISOString(),
          };
        }
      })
    );

    res.json({ checkedAt: new Date().toISOString(), sources: checks });
  });

  // 2. Flujo 1: Investigación normativa y vigencia en fuentes oficiales paraguayas
  app.post("/api/research/legislation", async (req, res) => {
    try {
      const query = String(req.body?.query ?? "").trim();
      const statusFilter = String(req.body?.statusFilter ?? "Todas");
      if (!query) {
        return res.status(400).json({ error: "Debe ingresar una consulta normativa o número de ley." });
      }

      const ai = getGeminiClient();
      const prompt = `Consulta jurídica sobre legislación de la República del Paraguay: "${query}".
Filtro de estado solicitado: ${statusFilter}.

Instrucciones obligatorias:
1. Busca exclusivamente en fuentes oficiales paraguayas (bacn.gov.py/leyes-paraguayas, csj.gov.py/legislacion/, pj.gov.py/).
2. Responde en castellano jurídico formal paraguayo.
3. Identifica el número de Ley, Decreto o Acordada, su denominación oficial exacta y su estado de vigencia real: VIGENTE, MODIFICADA (indicando qué norma la modificó) o DEROGADA (indicando qué norma la derogó).
4. Si no encuentras respaldo verificable en las fuentes oficiales, indica expresamente "Norma no localizada o vigencia no verificable en fuentes oficiales consultadas". NO inventes artículos ni números de ley.
5. Estructura la respuesta en secciones breves y claras: Identificación y Vigencia, Síntesis de Disposiciones Relevantes, Normas Relacionadas o Modificatorias, y Advertencia de Verificación.`;

      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: prompt,
        config: {
          systemInstruction:
            "Eres un arquitecto de investigación jurídica especialista en Derecho paraguayo. Prohibición absoluta de inventar leyes, artículos o enlaces. Cita únicamente fuentes verificadas mediante búsqueda oficial.",
          tools: [{ googleSearch: {} }],
        },
      });

      const links = extractGroundingLinks(response);
      res.json({
        analysis: response.text ?? "No se obtuvo respuesta textual del motor de investigación.",
        sources: links,
        consultedAt: new Date().toISOString(),
      });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 3. Flujo 2: Investigación de Jurisprudencia de la Corte Suprema de Justicia
  app.post("/api/research/jurisprudence", async (req, res) => {
    try {
      const query = String(req.body?.query ?? "").trim();
      const sala = String(req.body?.sala ?? "Todas las Salas");
      if (!query) {
        return res.status(400).json({ error: "Debe ingresar una materia, norma de referencia o palabra clave jurisprudencial." });
      }

      const ai = getGeminiClient();
      const prompt = `Investigación de jurisprudencia de la Corte Suprema de Justicia del Paraguay.
Tema o norma de referencia: "${query}".
Sala de interés: ${sala}.

Instrucciones obligatorias:
1. Prioriza resultados verificados de csj.gov.py/jurisprudencia/ y pj.gov.py/.
2. Prohibido inventar números de Acuerdo y Sentencia (A. y S.), Autos Interlocutorios (A.I.), fechas o votos de ministros.
3. Si un fallo específico no puede verificarse con número y fecha en los resultados recuperados, expón únicamente los criterios doctrinarios verificables de la CSJ con enlace a la fuente y señala expresamente qué datos deben corroborarse en el portal oficial https://www.csj.gov.py/jurisprudencia/.
4. Verifica si la norma discutida en los precedentes sigue vigente o fue modificada/derogada.`;

      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: prompt,
        config: {
          systemInstruction:
            "Eres investigador jurídico especializado en jurisprudencia de la Corte Suprema de Justicia de Paraguay. Nunca inventes números de resoluciones ni fallos.",
          tools: [{ googleSearch: {} }],
        },
      });

      const links = extractGroundingLinks(response);
      res.json({
        analysis: response.text ?? "No se obtuvo análisis jurisprudencial.",
        sources: links,
        consultedAt: new Date().toISOString(),
      });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 4. Flujo 3: Monitoreo normativo oficial
  app.post("/api/monitor/updates", async (req, res) => {
    try {
      const topic = String(req.body?.topic ?? "leyes promulgadas y acordadas recientes").trim();
      const ai = getGeminiClient();
      const prompt = `Releva novedades normativas y acordadas recientes de la República del Paraguay sobre: "${topic}".
Consulta prioritariamente bacn.gov.py/leyes-paraguayas, csj.gov.py/legislacion/ y pj.gov.py/.
Presenta una lista concisa diferenciando:
- Nuevas normas o Acordadas identificadas
- Modificaciones o derogaciones detectadas
- Impacto práctico para estudios jurídicos y expedientes
No inventes fechas ni números de leyes que no aparezcan en las fuentes recuperadas.`;

      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: prompt,
        config: {
          tools: [{ googleSearch: {} }],
        },
      });

      res.json({
        summary: response.text ?? "Sin novedades recuperadas.",
        sources: extractGroundingLinks(response),
        checkedAt: new Date().toISOString(),
      });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 5. Flujo 4: Análisis Documental y Auditoría de Expedientes/Contratos
  app.post("/api/analyze/document", async (req, res) => {
    try {
      const documentText = String(req.body?.documentText ?? "").trim();
      const documentRole = String(req.body?.documentRole ?? "Expediente Judicial");
      if (documentText.length < 25) {
        return res.status(400).json({ error: "Ingrese o cargue el texto del documento jurídico (mínimo 25 caracteres)." });
      }

      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: `Tipo de documento declarado: ${documentRole}\n\nTEXTO DEL DOCUMENTO:\n"""\n${documentText.slice(0, 30000)}\n"""`,
        config: {
          systemInstruction:
            "Analiza exclusivamente el texto entregado. REGLA OBLIGATORIA: No inventes hechos, fechas, fojas, montos ni partes. Si un dato no surge literalmente del documento, escribe exactamente 'No consta en el documento'.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              caratulaOTitulo: { type: Type.STRING },
              numeroReferencia: { type: Type.STRING },
              organoJurisdiccional: { type: Type.STRING },
              partesIdentificadas: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              fechasClave: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              sintesisHechos: { type: Type.STRING },
              normativaCitada: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              riesgosYObservaciones: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              datosFaltantesAVerificar: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: [
              "caratulaOTitulo",
              "numeroReferencia",
              "organoJurisdiccional",
              "partesIdentificadas",
              "fechasClave",
              "sintesisHechos",
              "normativaCitada",
              "riesgosYObservaciones",
              "datosFaltantesAVerificar",
            ],
          },
        },
      });

      const parsed = JSON.parse(response.text ?? "{}");
      res.json({
        audit: parsed,
        analyzedAt: new Date().toISOString(),
        humanValidationRequired: true,
      });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 6. Flujos 6 y 7: Generación de Escritos Judiciales, Recursos, Dictámenes y Contratos
  app.post("/api/draft/generate", async (req, res) => {
    try {
      const {
        docType,
        fuero,
        caratula,
        juzgado,
        partes,
        hechos,
        petitorio,
        selectedNorms,
      } = req.body ?? {};

      if (!docType || !hechos || String(hechos).trim().length < 15) {
        return res.status(400).json({
          error: "Debe indicar el tipo de documento y aportar los hechos o antecedentes verificados del caso.",
        });
      }

      const ai = getGeminiClient();
      const normsList = Array.isArray(selectedNorms) && selectedNorms.length > 0
        ? selectedNorms.join("; ")
        : "Solo las normas vigentes del ordenamiento jurídico paraguayo estrictamente pertinentes (verificadas previamente).";

      const prompt = `Redacta un borrador profesional en castellano utilizando técnica forense paraguaya formal.

PARÁMETROS PROVISTOS POR EL PROFESIONAL:
- Tipo de instrumento: ${docType}
- Fuero / Materia: ${fuero || "No especificado"}
- Carátula / Referencia: ${caratula || "[COMPLETAR POR EL PROFESIONAL: Carátula]"}
- Juzgado / Autoridad / Sede: ${juzgado || "[COMPLETAR POR EL PROFESIONAL: Juzgado o Autoridad]"}
- Partes intervinientes: ${partes || "[COMPLETAR POR EL PROFESIONAL: Datos completos de las partes, C.I./RUC y domicilio]"}
- Normativa verificada seleccionada: ${normsList}
- Hechos / Antecedentes verificados:
${hechos}
- Objeto / Petitorio o Cláusulas solicitadas:
${petitorio || "Conforme a derecho y práctica forense paraguaya"}

REGLAS ESTRICTAS:
1. Utiliza estructura forense paraguaya auténtica (OBJETO, encabezamiento al Juez/Tribunal o Comparecencia contractual, HECHOS, DERECHO, PRUEBAS si aplica, PETITORIO de rigor "Proveer de conformidad y será justicia", o cláusulas numeradas si es contrato).
2. NO inventes hechos, números de matrícula, domicilios, fechas, fojas ni montos no informados. Para todo dato faltante inserta exactamente el marcador [COMPLETAR POR EL PROFESIONAL: ...].
3. NO cites leyes derogadas (ej. no usar Ley 4017/2010 si trata firma electrónica; usar Ley 6822/2021).
4. Al final, agrega un apartado breve titulado "CONTROL DE SUPERVISIÓN HUMANA Y FUENTES" listando qué puntos debe verificar el abogado antes de aprobar y presentar manualmente en Gestión CSJ (https://www.csj.gov.py/gestion/).`;

      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: prompt,
        config: {
          systemInstruction:
            "Eres abogado litigante y redactor jurídico senior en Paraguay. Redactas únicamente borradores sujetos a aprobación humana obligatoria, sin inventar datos ni normativa.",
        },
      });

      res.json({
        draftText: response.text ?? "",
        generatedAt: new Date().toISOString(),
        status: "Pendiente de Aprobación Humana",
      });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // Vite middleware en desarrollo o archivos estáticos en producción
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get("*", (_req, res) => {
        res.sendFile(path.join(distPath, "index.html"));
      });
    }
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`LexIA Paraguay server listening on http://localhost:${PORT}`);
  });
}

startServer();
