import { CalendarClock, Check, FileSearch, FolderPlus, Loader2, Plus, Search, Upload } from "lucide-react";
import { useMemo, useState } from "react";
import { FERIADOS_PARAGUAY_FIJOS } from "../data/paraguayLegalData";
import type { DocumentAuditResult, ExpedienteItem, VencimientoItem } from "../types/lexia";
import { calcularFechaVencimientoParaguay } from "../utils/exportDocuments";

interface CasesTabProps {
  expedientes: ExpedienteItem[];
  vencimientos: VencimientoItem[];
  onAddExpediente: (exp: ExpedienteItem) => void;
  onAddVencimiento: (ven: VencimientoItem) => void;
  onConfirmVencimiento: (id: string) => void;
  onUseExpedienteInDraft: (exp: ExpedienteItem) => void;
  onLogAudit: (accion: string, detalle: string) => void;
}

type SubView = "expedientes" | "auditoria" | "plazos";

export function CasesTab({
  expedientes,
  vencimientos,
  onAddExpediente,
  onAddVencimiento,
  onConfirmVencimiento,
  onUseExpedienteInDraft,
  onLogAudit,
}: CasesTabProps) {
  const [subView, setSubView] = useState<SubView>("expedientes");
  const [searchTerm, setSearchTerm] = useState("");
  const [fueroFilter, setFueroFilter] = useState("Todos");
  const [selectedExpId, setSelectedExpId] = useState<string>(expedientes[0]?.id ?? "");

  // Formulario de nuevo expediente
  const [showNewForm, setShowNewForm] = useState(false);
  const [newNum, setNewNum] = useState("");
  const [newCaratula, setNewCaratula] = useState("");
  const [newFuero, setNewFuero] = useState<ExpedienteItem["fuero"]>("Civil y Comercial");
  const [newJuzgado, setNewJuzgado] = useState("");
  const [newPartes, setNewPartes] = useState("");

  // Flujo 4: Auditoría Documental
  const [docRole, setDocRole] = useState("Resolución o Cédula Judicial CSJ");
  const [docText, setDocText] = useState("");
  const [auditLoading, setAuditLoading] = useState(false);
  const [auditError, setAuditError] = useState<string | null>(null);
  const [auditResult, setAuditResult] = useState<DocumentAuditResult | null>(null);

  // Flujo 5: Calculadora de Plazos
  const [plazoExpId, setPlazoExpId] = useState<string>(expedientes[0]?.id ?? "");
  const [plazoActuacion, setPlazoActuacion] = useState("Recurso de Apelación contra Sentencia Definitiva (Art. 396 CPC)");
  const [plazoNotif, setPlazoNotif] = useState("2026-12-07");
  const [plazoDias, setPlazoDias] = useState<number>(5);
  const [plazoTipo, setPlazoTipo] = useState<"Hábiles" | "Corridos">("Hábiles");
  const [plazoBaseLegal, setPlazoBaseLegal] = useState("Art. 396 Ley N° 1337/1988 (CPC) — 5 días hábiles");

  const filteredExpedientes = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return expedientes.filter((e) => {
      const matchesFuero = fueroFilter === "Todos" || e.fuero === fueroFilter;
      const matchesText =
        !q ||
        e.numeroExpediente.toLowerCase().includes(q) ||
        e.caratula.toLowerCase().includes(q) ||
        e.juzgado.toLowerCase().includes(q) ||
        e.partes.toLowerCase().includes(q);
      return matchesFuero && matchesText;
    });
  }, [expedientes, fueroFilter, searchTerm]);

  const activeExp = useMemo(
    () => filteredExpedientes.find((e) => e.id === selectedExpId) ?? filteredExpedientes[0] ?? null,
    [filteredExpedientes, selectedExpId]
  );

  function handleCreateExpediente(e: React.FormEvent) {
    e.preventDefault();
    if (!newNum.trim() || !newCaratula.trim()) return;
    const created: ExpedienteItem = {
      id: `exp-${Date.now()}`,
      numeroExpediente: newNum.trim(),
      caratula: newCaratula.trim(),
      fuero: newFuero,
      juzgado: newJuzgado.trim() || "[A completar por el profesional]",
      estadoProcesal: "Ingresado en cartera",
      ultimaActuacion: "Alta inicial en LexIA Paraguay",
      partes: newPartes.trim() || "[A completar por el profesional]",
      notasConfidenciales: "Carpeta cifrada aislada por causa.",
    };
    onAddExpediente(created);
    setSelectedExpId(created.id);
    setPlazoExpId(created.id);
    setNewNum("");
    setNewCaratula("");
    setNewJuzgado("");
    setNewPartes("");
    setShowNewForm(false);
    onLogAudit("Alta de Expediente", `Expediente ${created.numeroExpediente} registrado.`);
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setDocText(text.slice(0, 30000));
  }

  async function handleAnalyzeDocument(e: React.FormEvent) {
    e.preventDefault();
    if (docText.trim().length < 25) return;
    setAuditLoading(true);
    setAuditError(null);
    try {
      const res = await fetch("/api/analyze/document", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ documentText: docText, documentRole: docRole }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "No se pudo analizar el documento.");
      }
      setAuditResult(data.audit);
      onLogAudit("Auditoría Documental", `Análisis estructurado de ${docRole}.`);
    } catch (err) {
      setAuditError(err instanceof Error ? err.message : "Error analizando documento.");
    } finally {
      setAuditLoading(false);
    }
  }

  function handleCreateExpedienteFromAudit() {
    if (!auditResult) return;
    const created: ExpedienteItem = {
      id: `exp-${Date.now()}`,
      numeroExpediente: auditResult.numeroReferencia || "S/N",
      caratula: auditResult.caratulaOTitulo || "Expediente auditado",
      fuero: "Civil y Comercial",
      juzgado: auditResult.organoJurisdiccional || "No consta en el documento",
      estadoProcesal: "Auditado documentalmente — Pendiente de validación humana",
      ultimaActuacion: auditResult.fechasClave[0] || "Revisión documental inicial",
      partes: auditResult.partesIdentificadas.join(" | ") || "No consta en el documento",
      notasConfidenciales: auditResult.sintesisHechos,
    };
    onAddExpediente(created);
    setSelectedExpId(created.id);
    setSubView("expedientes");
    onLogAudit("Expediente desde Auditoría", `Carátula incorporada: ${created.caratula}`);
  }

  function handleCalculateAndAddDeadline(e: React.FormEvent) {
    e.preventDefault();
    const exp = expedientes.find((item) => item.id === plazoExpId) ?? expedientes[0];
    if (!exp || !plazoNotif || plazoDias <= 0) return;

    const fechaVenc = calcularFechaVencimientoParaguay(
      plazoNotif,
      plazoDias,
      plazoTipo,
      FERIADOS_PARAGUAY_FIJOS
    );
    if (!fechaVenc) return;

    const newVen: VencimientoItem = {
      id: `ven-${Date.now()}`,
      expedienteId: exp.id,
      caratula: exp.caratula,
      actuacion: plazoActuacion.trim(),
      fuero: exp.fuero,
      fechaNotificacion: plazoNotif,
      plazoDias,
      tipoDias: plazoTipo,
      fechaVencimiento: fechaVenc,
      estadoConfirmacion: "Pendiente de Confirmación",
      baseLegal: plazoBaseLegal.trim(),
    };
    onAddVencimiento(newVen);
    onLogAudit("Cómputo de Plazo", `${exp.numeroExpediente} · Vencimiento tentativo ${fechaVenc}`);
  }

  const previewDeadline = useMemo(
    () => calcularFechaVencimientoParaguay(plazoNotif, plazoDias, plazoTipo, FERIADOS_PARAGUAY_FIJOS),
    [plazoNotif, plazoDias, plazoTipo]
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800/80 rounded-lg">
          <button
            type="button"
            onClick={() => setSubView("expedientes")}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              subView === "expedientes"
                ? "bg-white dark:bg-[#111927] text-slate-900 dark:text-slate-100 shadow-sm"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
            }`}
          >
            Expedientes Confidenciales
          </button>
          <button
            type="button"
            onClick={() => setSubView("auditoria")}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              subView === "auditoria"
                ? "bg-white dark:bg-[#111927] text-slate-900 dark:text-slate-100 shadow-sm"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
            }`}
          >
            Auditoría Documental (Flujo 4)
          </button>
          <button
            type="button"
            onClick={() => setSubView("plazos")}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              subView === "plazos"
                ? "bg-white dark:bg-[#111927] text-slate-900 dark:text-slate-100 shadow-sm"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
            }`}
          >
            Cálculo de Vencimientos (Flujo 5)
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            setSubView("expedientes");
            setShowNewForm((prev) => !prev);
          }}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{showNewForm ? "Cerrar formulario" : "Nuevo expediente"}</span>
        </button>
      </div>

      {subView === "expedientes" && (
        <div className="space-y-4">
          {showNewForm && (
            <form
              onSubmit={handleCreateExpediente}
              className="bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-800 rounded-lg p-4 grid grid-cols-1 md:grid-cols-4 gap-3"
            >
              <input
                type="text"
                required
                value={newNum}
                onChange={(e) => setNewNum(e.target.value)}
                placeholder="N° Exp. / Año (ej. 520/2026)"
                className="px-3 py-2 text-xs bg-slate-50 dark:bg-[#0B111E] border border-slate-200 dark:border-slate-700 rounded-md"
              />
              <input
                type="text"
                required
                value={newCaratula}
                onChange={(e) => setNewCaratula(e.target.value)}
                placeholder="Carátula exacta del expediente"
                className="md:col-span-2 px-3 py-2 text-xs bg-slate-50 dark:bg-[#0B111E] border border-slate-200 dark:border-slate-700 rounded-md"
              />
              <select
                value={newFuero}
                onChange={(e) => setNewFuero(e.target.value as ExpedienteItem["fuero"])}
                className="px-3 py-2 text-xs bg-slate-50 dark:bg-[#0B111E] border border-slate-200 dark:border-slate-700 rounded-md"
              >
                <option value="Civil y Comercial">Civil y Comercial</option>
                <option value="Laboral">Laboral</option>
                <option value="Penal">Penal</option>
                <option value="Contencioso Administrativo">Contencioso Administrativo</option>
                <option value="Niñez y Adolescencia">Niñez y Adolescencia</option>
              </select>
              <input
                type="text"
                value={newJuzgado}
                onChange={(e) => setNewJuzgado(e.target.value)}
                placeholder="Juzgado / Tribunal y Turno"
                className="md:col-span-2 px-3 py-2 text-xs bg-slate-50 dark:bg-[#0B111E] border border-slate-200 dark:border-slate-700 rounded-md"
              />
              <input
                type="text"
                value={newPartes}
                onChange={(e) => setNewPartes(e.target.value)}
                placeholder="Partes intervinientes"
                className="px-3 py-2 text-xs bg-slate-50 dark:bg-[#0B111E] border border-slate-200 dark:border-slate-700 rounded-md"
              />
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold rounded-md bg-slate-900 text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 transition-colors"
              >
                Guardar expediente
              </button>
            </form>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-7 bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-800 rounded-lg p-4">
              <div className="flex flex-wrap items-center gap-2 mb-3">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Buscar por N° expediente, carátula o juzgado..."
                    className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 dark:bg-[#0B111E] border border-slate-200 dark:border-slate-700 rounded-md"
                  />
                </div>
                <select
                  value={fueroFilter}
                  onChange={(e) => setFueroFilter(e.target.value)}
                  aria-label="Filtrar expedientes por fuero"
                  className="px-2.5 py-2 text-xs bg-slate-50 dark:bg-[#0B111E] border border-slate-200 dark:border-slate-700 rounded-md"
                >
                  <option value="Todos">Todos los fueros</option>
                  <option value="Civil y Comercial">Civil y Comercial</option>
                  <option value="Laboral">Laboral</option>
                  <option value="Penal">Penal</option>
                  <option value="Contencioso Administrativo">Contencioso Administrativo</option>
                  <option value="Niñez y Adolescencia">Niñez y Adolescencia</option>
                </select>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[380px] overflow-y-auto">
                {filteredExpedientes.length === 0 ? (
                  <p className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                    No existen expedientes para el criterio seleccionado.
                  </p>
                ) : (
                  filteredExpedientes.map((exp) => {
                    const isSelected = activeExp?.id === exp.id;
                    return (
                      <button
                        key={exp.id}
                        type="button"
                        onClick={() => setSelectedExpId(exp.id)}
                        className={`w-full text-left py-3 px-3 rounded-md transition-colors ${
                          isSelected
                            ? "bg-slate-100 dark:bg-slate-800/80"
                            : "hover:bg-slate-50 dark:hover:bg-slate-800/40"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                            Exp. {exp.numeroExpediente}
                          </span>
                          <span className="text-slate-500 dark:text-slate-400">{exp.fuero}</span>
                        </div>
                        <div className="text-sm font-medium text-slate-800 dark:text-slate-200 mt-1">
                          {exp.caratula}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                          {exp.juzgado} · {exp.estadoProcesal}
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            <div className="lg:col-span-5 bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-800 rounded-lg p-4">
              {activeExp ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                    <span className="font-mono text-xs font-semibold text-slate-500 dark:text-slate-400">
                      Exp. {activeExp.numeroExpediente}
                    </span>
                    <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                      {activeExp.fuero}
                    </span>
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {activeExp.caratula}
                  </h3>
                  <div className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
                    <div>
                      <strong className="text-slate-800 dark:text-slate-100">Órgano:</strong> {activeExp.juzgado}
                    </div>
                    <div>
                      <strong className="text-slate-800 dark:text-slate-100">Partes:</strong> {activeExp.partes}
                    </div>
                    <div>
                      <strong className="text-slate-800 dark:text-slate-100">Estado:</strong> {activeExp.estadoProcesal}
                    </div>
                    <div>
                      <strong className="text-slate-800 dark:text-slate-100">Última actuación:</strong>{" "}
                      {activeExp.ultimaActuacion}
                    </div>
                    <div>
                      <strong className="text-slate-800 dark:text-slate-100">Reserva confidencial:</strong>{" "}
                      {activeExp.notasConfidenciales}
                    </div>
                  </div>
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => onUseExpedienteInDraft(activeExp)}
                      className="px-3.5 py-2 text-xs font-semibold rounded-md bg-slate-900 text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 transition-colors"
                    >
                      Redactar escrito para esta causa
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPlazoExpId(activeExp.id);
                        setSubView("plazos");
                      }}
                      className="px-3.5 py-2 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    >
                      Calcular plazo
                    </button>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-500 py-8 text-center">Seleccione un expediente.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {subView === "auditoria" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form
            onSubmit={handleAnalyzeDocument}
            className="lg:col-span-6 bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-800 rounded-lg p-4 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                <FileSearch className="w-4 h-4 text-slate-600 dark:text-slate-400" />
                <span>Ingesta Documental Aislada</span>
              </div>
              <label className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded border border-slate-300 dark:border-slate-700 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800">
                <Upload className="w-3.5 h-3.5" />
                <span>Cargar .txt</span>
                <input type="file" accept=".txt,.md,.csv" onChange={handleFileUpload} className="hidden" />
              </label>
            </div>

            <select
              value={docRole}
              onChange={(e) => setDocRole(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-[#0B111E] border border-slate-200 dark:border-slate-700 rounded-md"
            >
              <option value="Resolución o Cédula Judicial CSJ">Resolución o Cédula Judicial CSJ</option>
              <option value="Demanda o Contestación">Demanda o Contestación</option>
              <option value="Contrato o Minuta Privada">Contrato o Minuta Privada</option>
              <option value="Dictamen o Actuación Administrativa">Dictamen o Actuación Administrativa</option>
            </select>

            <textarea
              rows={9}
              value={docText}
              onChange={(e) => setDocText(e.target.value)}
              placeholder="Pegue aquí el texto del documento descargado de Gestión CSJ o del contrato a auditar. El sistema extraerá exclusivamente datos verificables en el texto..."
              className="w-full p-3 text-xs bg-slate-50 dark:bg-[#0B111E] border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 leading-relaxed focus:outline-none focus:ring-2 focus:ring-slate-500"
            />

            {auditError && (
              <div className="p-2.5 rounded bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
                {auditError}
              </div>
            )}

            <button
              type="submit"
              disabled={auditLoading || docText.trim().length < 25}
              className="w-full py-2 px-4 text-xs font-semibold rounded-md bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-50 dark:bg-slate-100 dark:text-slate-900 transition-colors inline-flex items-center justify-center gap-2"
            >
              {auditLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
              <span>Auditar documento sin invención de datos</span>
            </button>
          </form>

          <div className="lg:col-span-6 bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-800 rounded-lg p-4">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Ficha Técnica Extraída
              </h3>
              {auditResult && (
                <button
                  type="button"
                  onClick={handleCreateExpedienteFromAudit}
                  className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900"
                >
                  <FolderPlus className="w-3.5 h-3.5" />
                  <span>Crear expediente</span>
                </button>
              )}
            </div>

            {auditResult ? (
              <div className="mt-3 space-y-2.5 text-xs max-h-[340px] overflow-y-auto pr-1">
                <div>
                  <span className="font-semibold text-slate-500 dark:text-slate-400">Carátula / Título:</span>{" "}
                  <span className="text-slate-900 dark:text-slate-100">{auditResult.caratulaOTitulo}</span>
                </div>
                <div className="flex flex-wrap gap-4">
                  <span>
                    <strong className="text-slate-500 dark:text-slate-400">N° Ref.:</strong>{" "}
                    <span className="font-mono">{auditResult.numeroReferencia}</span>
                  </span>
                  <span>
                    <strong className="text-slate-500 dark:text-slate-400">Órgano:</strong>{" "}
                    {auditResult.organoJurisdiccional}
                  </span>
                </div>
                <div>
                  <strong className="text-slate-500 dark:text-slate-400">Partes:</strong>{" "}
                  {auditResult.partesIdentificadas.join(" · ") || "No consta en el documento"}
                </div>
                <div>
                  <strong className="text-slate-500 dark:text-slate-400">Síntesis fáctica:</strong>
                  <p className="mt-1 text-slate-700 dark:text-slate-300 leading-relaxed">
                    {auditResult.sintesisHechos}
                  </p>
                </div>
                <div>
                  <strong className="text-slate-500 dark:text-slate-400">Riesgos y observaciones:</strong>
                  <ul className="mt-1 space-y-1 text-slate-700 dark:text-slate-300">
                    {auditResult.riesgosYObservaciones.map((r, idx) => (
                      <li key={idx}>• {r}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <strong className="text-amber-700 dark:text-amber-400">Datos faltantes a verificar por el profesional:</strong>
                  <ul className="mt-1 space-y-1 text-slate-700 dark:text-slate-300">
                    {auditResult.datosFaltantesAVerificar.map((d, idx) => (
                      <li key={idx}>• {d}</li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : (
              <div className="py-12 text-center text-xs text-slate-500 dark:text-slate-400">
                Cargue o pegue un documento jurídico a la izquierda para extraer su ficha auditada.
              </div>
            )}
          </div>
        </div>
      )}

      {subView === "plazos" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form
            onSubmit={handleCalculateAndAddDeadline}
            className="lg:col-span-5 bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-800 rounded-lg p-4 space-y-3"
          >
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
              <CalendarClock className="w-4 h-4 text-slate-600 dark:text-slate-400" />
              <span>Calculadora Forense de Plazos (Paraguay)</span>
            </div>

            <div>
              <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">Expediente</label>
              <select
                value={plazoExpId}
                onChange={(e) => setPlazoExpId(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-[#0B111E] border border-slate-200 dark:border-slate-700 rounded-md"
              >
                {expedientes.map((exp) => (
                  <option key={exp.id} value={exp.id}>
                    Exp. {exp.numeroExpediente} — {exp.caratula.slice(0, 48)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">Actuación / Carga procesal</label>
              <input
                type="text"
                required
                value={plazoActuacion}
                onChange={(e) => setPlazoActuacion(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-[#0B111E] border border-slate-200 dark:border-slate-700 rounded-md"
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">Notificación</label>
                <input
                  type="date"
                  required
                  value={plazoNotif}
                  onChange={(e) => setPlazoNotif(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs font-mono bg-slate-50 dark:bg-[#0B111E] border border-slate-200 dark:border-slate-700 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">Días</label>
                <input
                  type="number"
                  min={1}
                  max={365}
                  required
                  value={plazoDias}
                  onChange={(e) => setPlazoDias(Number(e.target.value))}
                  className="w-full px-2.5 py-2 text-xs font-mono bg-slate-50 dark:bg-[#0B111E] border border-slate-200 dark:border-slate-700 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">Cómputo</label>
                <select
                  value={plazoTipo}
                  onChange={(e) => setPlazoTipo(e.target.value as "Hábiles" | "Corridos")}
                  className="w-full px-2 py-2 text-xs bg-slate-50 dark:bg-[#0B111E] border border-slate-200 dark:border-slate-700 rounded-md"
                >
                  <option value="Hábiles">Hábiles</option>
                  <option value="Corridos">Corridos</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">Base legal aplicada</label>
              <input
                type="text"
                value={plazoBaseLegal}
                onChange={(e) => setPlazoBaseLegal(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-[#0B111E] border border-slate-200 dark:border-slate-700 rounded-md"
              />
            </div>

            <div className="p-2.5 rounded bg-slate-50 dark:bg-[#0B111E] border border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
              <span className="text-slate-600 dark:text-slate-400">Vencimiento tentativo calculado:</span>
              <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                {previewDeadline || "—"}
              </span>
            </div>

            <button
              type="submit"
              className="w-full py-2 px-4 text-xs font-semibold rounded-md bg-slate-900 text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 transition-colors"
            >
              Registrar en agenda (Pendiente de confirmación)
            </button>
          </form>

          <div className="lg:col-span-7 bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-800 rounded-lg p-4">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Agenda de Vencimientos Procesales
              </h3>
              <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                {vencimientos.length} registros
              </span>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[340px] overflow-y-auto">
              {vencimientos.map((ven) => (
                <div key={ven.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                        Vence: {ven.fechaVencimiento}
                      </span>
                      <span aria-hidden="true" className="text-slate-400">·</span>
                      <span
                        className={
                          ven.estadoConfirmacion === "Confirmado"
                            ? "text-emerald-700 dark:text-emerald-400 font-semibold"
                            : "text-amber-700 dark:text-amber-400 font-semibold"
                        }
                      >
                        {ven.estadoConfirmacion}
                      </span>
                      <span aria-hidden="true" className="text-slate-400">·</span>
                      <span className="text-slate-500 dark:text-slate-400">{ven.fuero}</span>
                    </div>
                    <div className="text-sm font-medium text-slate-800 dark:text-slate-200 mt-0.5">
                      {ven.actuacion}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {ven.caratula} · Notif.: {ven.fechaNotificacion} ({ven.plazoDias} días {ven.tipoDias.toLowerCase()})
                    </div>
                  </div>

                  {ven.estadoConfirmacion === "Pendiente de Confirmación" && (
                    <button
                      type="button"
                      onClick={() => onConfirmVencimiento(ven.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-md border border-emerald-700/30 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition-colors whitespace-nowrap shrink-0"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Confirmar plazo</span>
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
