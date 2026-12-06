import { AlertTriangle, BookOpen, ExternalLink, Loader2, RefreshCw, Scale, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { JURISPRUDENCIA_ORIENTATIVA, NORMAS_PARAGUAY } from "../data/paraguayLegalData";
import type { NormaParaguaya, VigenciaEstado } from "../types/lexia";

interface ResearchTabProps {
  selectedNormsForDraft: string[];
  onToggleNormForDraft: (normLabel: string) => void;
  onLogAudit: (accion: string, detalle: string) => void;
}

type SubView = "legislacion" | "jurisprudencia" | "monitoreo";

interface GroundingSource {
  title: string;
  url: string;
}

export function ResearchTab({
  selectedNormsForDraft,
  onToggleNormForDraft,
  onLogAudit,
}: ResearchTabProps) {
  const [subView, setSubView] = useState<SubView>("legislacion");
  const [searchQuery, setSearchQuery] = useState("");
  const [vigenciaFilter, setVigenciaFilter] = useState<"Todas" | VigenciaEstado>("Todas");
  const [selectedNorm, setSelectedNorm] = useState<NormaParaguaya>(NORMAS_PARAGUAY[0]);

  // Estados de investigación en línea con respaldo oficial
  const [liveQuery, setLiveQuery] = useState("");
  const [liveLoading, setLiveLoading] = useState(false);
  const [liveError, setLiveError] = useState<string | null>(null);
  const [liveResult, setLiveResult] = useState<{
    text: string;
    sources: GroundingSource[];
    timestamp: string;
  } | null>(null);

  // Jurisprudencia filtros
  const [salaFilter, setSalaFilter] = useState("Todas las Salas");
  const [jurQuery, setJurQuery] = useState("");
  const [jurLoading, setJurLoading] = useState(false);
  const [jurError, setJurError] = useState<string | null>(null);
  const [jurResult, setJurResult] = useState<{
    text: string;
    sources: GroundingSource[];
    timestamp: string;
  } | null>(null);

  // Monitoreo normativo
  const [monTopic, setMonTopic] = useState("leyes promulgadas y acordadas recientes CSJ Paraguay");
  const [monLoading, setMonLoading] = useState(false);
  const [monError, setMonError] = useState<string | null>(null);
  const [monResult, setMonResult] = useState<{
    text: string;
    sources: GroundingSource[];
    timestamp: string;
  } | null>(null);

  const filteredNorms = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return NORMAS_PARAGUAY.filter((n) => {
      const matchesVigencia = vigenciaFilter === "Todas" || n.estado === vigenciaFilter;
      const matchesText =
        !q ||
        n.numero.toLowerCase().includes(q) ||
        n.titulo.toLowerCase().includes(q) ||
        n.materia.toLowerCase().includes(q) ||
        n.articulosClave.toLowerCase().includes(q);
      return matchesVigencia && matchesText;
    });
  }, [searchQuery, vigenciaFilter]);

  const filteredJurisprudencia = useMemo(() => {
    const q = jurQuery.trim().toLowerCase();
    return JURISPRUDENCIA_ORIENTATIVA.filter((item) => {
      const matchesSala = salaFilter === "Todas las Salas" || item.sala === salaFilter;
      const matchesQuery =
        !q ||
        item.accion.toLowerCase().includes(q) ||
        item.normaReferencia.toLowerCase().includes(q) ||
        item.criterio.toLowerCase().includes(q);
      return matchesSala && matchesQuery;
    });
  }, [jurQuery, salaFilter]);

  async function runLiveLegislationSearch(e: React.FormEvent) {
    e.preventDefault();
    if (!liveQuery.trim()) return;
    setLiveLoading(true);
    setLiveError(null);
    try {
      const res = await fetch("/api/research/legislation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: liveQuery, statusFilter: vigenciaFilter }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "No se pudo completar la consulta normativa.");
      }
      setLiveResult({
        text: data.analysis,
        sources: data.sources || [],
        timestamp: data.consultedAt,
      });
      onLogAudit("Investigación Normativa", `Consulta verificada: "${liveQuery}"`);
    } catch (err) {
      setLiveError(err instanceof Error ? err.message : "Error de conexión con el servidor.");
    } finally {
      setLiveLoading(false);
    }
  }

  async function runLiveJurisprudenceSearch(e: React.FormEvent) {
    e.preventDefault();
    if (!jurQuery.trim()) return;
    setJurLoading(true);
    setJurError(null);
    try {
      const res = await fetch("/api/research/jurisprudence", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: jurQuery, sala: salaFilter }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "No se pudo consultar jurisprudencia.");
      }
      setJurResult({
        text: data.analysis,
        sources: data.sources || [],
        timestamp: data.consultedAt,
      });
      onLogAudit("Investigación Jurisprudencia CSJ", `Consulta en ${salaFilter}: "${jurQuery}"`);
    } catch (err) {
      setJurError(err instanceof Error ? err.message : "Error al consultar jurisprudencia.");
    } finally {
      setJurLoading(false);
    }
  }

  async function runMonitorUpdates() {
    setMonLoading(true);
    setMonError(null);
    try {
      const res = await fetch("/api/monitor/updates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic: monTopic }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "No se pudo ejecutar el relevamiento normativo.");
      }
      setMonResult({
        text: data.summary,
        sources: data.sources || [],
        timestamp: data.checkedAt,
      });
      onLogAudit("Monitoreo Normativo", `Relevamiento ejecutado sobre: "${monTopic}"`);
    } catch (err) {
      setMonError(err instanceof Error ? err.message : "Error en el monitoreo normativo.");
    } finally {
      setMonLoading(false);
    }
  }

  function estadoColorText(estado: VigenciaEstado) {
    if (estado === "Vigente") return "text-emerald-700 dark:text-emerald-400 font-semibold";
    if (estado === "Modificada") return "text-amber-700 dark:text-amber-400 font-semibold";
    return "text-red-700 dark:text-red-400 font-semibold";
  }

  return (
    <div className="space-y-4">
      {/* Sub-navegación segmentada */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800/80 rounded-lg">
          <button
            type="button"
            onClick={() => setSubView("legislacion")}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              subView === "legislacion"
                ? "bg-white dark:bg-[#111927] text-slate-900 dark:text-slate-100 shadow-sm"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
            }`}
          >
            Legislación y Vigencia (Flujo 1)
          </button>
          <button
            type="button"
            onClick={() => setSubView("jurisprudencia")}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              subView === "jurisprudencia"
                ? "bg-white dark:bg-[#111927] text-slate-900 dark:text-slate-100 shadow-sm"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
            }`}
          >
            Jurisprudencia CSJ (Flujo 2)
          </button>
          <button
            type="button"
            onClick={() => setSubView("monitoreo")}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              subView === "monitoreo"
                ? "bg-white dark:bg-[#111927] text-slate-900 dark:text-slate-100 shadow-sm"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
            }`}
          >
            Monitoreo Normativo (Flujo 3)
          </button>
        </div>

        <div className="text-xs text-slate-500 dark:text-slate-400">
          Fuentes prioritarias: BACN · Legislación CSJ · Jurisprudencia CSJ
        </div>
      </div>

      {subView === "legislacion" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Catálogo y filtros */}
          <div className="lg:col-span-7 bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-800 rounded-lg p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar por ley, código, materia o artículo..."
                  aria-label="Buscar legislación paraguaya"
                  className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 dark:bg-[#0B111E] border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-500"
                />
              </div>

              <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-[#0B111E] rounded-md border border-slate-200 dark:border-slate-800">
                {(["Todas", "Vigente", "Modificada", "Derogada"] as const).map((est) => (
                  <button
                    key={est}
                    type="button"
                    onClick={() => setVigenciaFilter(est)}
                    className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                      vigenciaFilter === est
                        ? "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900"
                        : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
                    }`}
                  >
                    {est}
                  </button>
                ))}
              </div>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[410px] overflow-y-auto pr-1">
              {filteredNorms.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                  Sin normas locales coincidentes. Utilice el verificador oficial en línea a la derecha.
                </p>
              ) : (
                filteredNorms.map((norma) => {
                  const isSelected = norma.id === selectedNorm.id;
                  const label = `${norma.numero} (${norma.titulo})`;
                  const inDraft = selectedNormsForDraft.includes(label);
                  return (
                    <div
                      key={norma.id}
                      onClick={() => setSelectedNorm(norma)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") setSelectedNorm(norma);
                      }}
                      className={`py-2.5 px-3 rounded-md cursor-pointer transition-colors ${
                        isSelected
                          ? "bg-slate-100 dark:bg-slate-800/80"
                          : "hover:bg-slate-50 dark:hover:bg-slate-800/40"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                              {norma.numero}
                            </span>
                            <span aria-hidden="true" className="text-slate-400">·</span>
                            <span className={estadoColorText(norma.estado)}>{norma.estado}</span>
                            <span aria-hidden="true" className="text-slate-400">·</span>
                            <span className="text-slate-500 dark:text-slate-400">{norma.materia}</span>
                          </div>
                          <div className="text-sm font-medium text-slate-800 dark:text-slate-200 mt-0.5">
                            {norma.titulo}
                          </div>
                        </div>

                        {norma.estado !== "Derogada" && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onToggleNormForDraft(label);
                            }}
                            className={`px-2.5 py-1 text-xs font-medium rounded border transition-colors whitespace-nowrap shrink-0 ${
                              inDraft
                                ? "bg-slate-900 text-white border-slate-900 dark:bg-slate-100 dark:text-slate-900 dark:border-slate-100"
                                : "border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                            }`}
                          >
                            {inDraft ? "Seleccionada" : "Citar en escrito"}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Ficha seleccionada + Verificación Oficial en Línea */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-800 rounded-lg p-4">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                <span className="text-xs font-mono font-semibold text-slate-500 dark:text-slate-400">
                  {selectedNorm.numero}
                </span>
                <span className={`text-xs ${estadoColorText(selectedNorm.estado)}`}>
                  Estado: {selectedNorm.estado}
                </span>
              </div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-2">
                {selectedNorm.titulo}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
                {selectedNorm.notaVigencia}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
                <strong className="text-slate-700 dark:text-slate-200">Disposiciones clave:</strong>{" "}
                {selectedNorm.articulosClave}
              </p>

              {selectedNorm.estado === "Derogada" && (
                <div className="mt-3 p-2.5 rounded bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 flex items-start gap-2 text-xs text-red-800 dark:text-red-300">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>Norma derogada: bloqueada para fundamentación vigente en escritos y contratos.</span>
                </div>
              )}

              <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                <span className="text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                  Verif.: {selectedNorm.fechaVerificacion}
                </span>
                <a
                  href={selectedNorm.fuenteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-slate-800 dark:text-slate-200 hover:underline"
                >
                  <span>Abrir {selectedNorm.fuenteNombre}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            {/* Consulta verificada en línea */}
            <div className="bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-800 rounded-lg p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100 mb-2">
                <BookOpen className="w-4 h-4 text-slate-600 dark:text-slate-400" />
                <span>Verificador Normativo en Portales Oficiales</span>
              </div>
              <form onSubmit={runLiveLegislationSearch} className="flex gap-2">
                <input
                  type="text"
                  value={liveQuery}
                  onChange={(e) => setLiveQuery(e.target.value)}
                  placeholder="Ej.: Ley 6822/2021 o Ley 5282 acceso información"
                  aria-label="Consulta normativa en portales oficiales"
                  className="flex-1 px-3 py-2 text-xs bg-slate-50 dark:bg-[#0B111E] border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-500"
                />
                <button
                  type="submit"
                  disabled={liveLoading || !liveQuery.trim()}
                  className="px-3.5 py-2 text-xs font-semibold rounded-md bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-50 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5"
                >
                  {liveLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
                  <span>Verificar</span>
                </button>
              </form>

              {liveError && (
                <div className="mt-3 p-2.5 rounded bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
                  {liveError}
                </div>
              )}

              {liveResult && (
                <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2 max-h-52 overflow-y-auto">
                  <div className="text-xs text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed">
                    {liveResult.text}
                  </div>
                  {liveResult.sources.length > 0 && (
                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                      <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                        Enlaces recuperados:
                      </div>
                      <ul className="space-y-1">
                        {liveResult.sources.map((src, i) => (
                          <li key={i}>
                            <a
                              href={src.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-xs text-slate-700 dark:text-slate-300 hover:underline break-all"
                            >
                              <ExternalLink className="w-3 h-3 shrink-0" />
                              <span>{src.title}</span>
                            </a>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {subView === "jurisprudencia" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-6 bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-800 rounded-lg p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Criterios y Búsqueda en Jurisprudencia CSJ
              </h3>
              <select
                value={salaFilter}
                onChange={(e) => setSalaFilter(e.target.value)}
                aria-label="Filtrar por Sala de la CSJ"
                className="px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-[#0B111E] border border-slate-200 dark:border-slate-700 rounded-md text-slate-800 dark:text-slate-200"
              >
                <option value="Todas las Salas">Todas las Salas</option>
                <option value="Sala Constitucional">Sala Constitucional</option>
                <option value="Sala Civil y Comercial">Sala Civil y Comercial</option>
                <option value="Sala Penal">Sala Penal</option>
              </select>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredJurisprudencia.map((jur) => (
                <div key={jur.id} className="py-3">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">{jur.sala}</span>
                    <span>{jur.fecha}</span>
                  </div>
                  <div className="text-sm font-medium text-slate-900 dark:text-slate-100 mt-1">
                    {jur.accion}
                  </div>
                  <div className="text-xs font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                    {jur.normaReferencia}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
                    {jur.criterio}
                  </p>
                  <a
                    href={jur.fuenteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-800 dark:text-slate-200 hover:underline mt-2"
                  >
                    <span>Consultar buscador oficial IIJ-CSJ</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6 bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-800 rounded-lg p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100 mb-2">
              <Scale className="w-4 h-4 text-slate-600 dark:text-slate-400" />
              <span>Investigador Jurisprudencial (CSJ)</span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
              Regla estricta: el sistema no inventa números de A. y S. ni fechas; todo precedente debe corroborarse en csj.gov.py/jurisprudencia/.
            </p>
            <form onSubmit={runLiveJurisprudenceSearch} className="flex gap-2">
              <input
                type="text"
                value={jurQuery}
                onChange={(e) => setJurQuery(e.target.value)}
                placeholder="Ej.: caducidad de instancia Art. 172 CPC o arbitrariedad..."
                aria-label="Buscar precedentes de la CSJ"
                className="flex-1 px-3 py-2 text-xs bg-slate-50 dark:bg-[#0B111E] border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-500"
              />
              <button
                type="submit"
                disabled={jurLoading || !jurQuery.trim()}
                className="px-3.5 py-2 text-xs font-semibold rounded-md bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-50 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5"
              >
                {jurLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
                <span>Investigar</span>
              </button>
            </form>

            {jurError && (
              <div className="mt-3 p-2.5 rounded bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
                {jurError}
              </div>
            )}

            {jurResult && (
              <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2 max-h-72 overflow-y-auto">
                <div className="text-xs text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed">
                  {jurResult.text}
                </div>
                {jurResult.sources.length > 0 && (
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                    <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                      Fuentes oficiales vinculadas:
                    </div>
                    <ul className="space-y-1">
                      {jurResult.sources.map((src, i) => (
                        <li key={i}>
                          <a
                            href={src.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs text-slate-700 dark:text-slate-300 hover:underline break-all"
                          >
                            <ExternalLink className="w-3 h-3 shrink-0" />
                            <span>{src.title}</span>
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {subView === "monitoreo" && (
        <div className="bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-800 rounded-lg p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Monitoreo de Novedades Normativas y Acordadas
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Releva publicaciones recientes de BACN, Legislación CSJ y Poder Judicial para detectar reformas o derogaciones.
              </p>
            </div>
            <button
              type="button"
              onClick={runMonitorUpdates}
              disabled={monLoading}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-md bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-50 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white transition-colors whitespace-nowrap shrink-0"
            >
              {monLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
              <span>Ejecutar relevamiento</span>
            </button>
          </div>

          <div className="mt-3 flex flex-wrap gap-2 items-center">
            <label htmlFor="monTopicInput" className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Área a monitorear:
            </label>
            <input
              id="monTopicInput"
              type="text"
              value={monTopic}
              onChange={(e) => setMonTopic(e.target.value)}
              className="flex-1 min-w-[240px] px-3 py-1.5 text-xs bg-slate-50 dark:bg-[#0B111E] border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
            />
          </div>

          {monError && (
            <div className="mt-3 p-2.5 rounded bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
              {monError}
            </div>
          )}

          {monResult ? (
            <div className="mt-4 space-y-3 max-h-72 overflow-y-auto">
              <div className="text-xs text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed">
                {monResult.text}
              </div>
              {monResult.sources.length > 0 && (
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                  <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                    Portales verificados:
                  </div>
                  <div className="flex flex-wrap gap-3">
                    {monResult.sources.map((src, i) => (
                      <a
                        key={i}
                        href={src.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-slate-700 dark:text-slate-300 hover:underline"
                      >
                        <ExternalLink className="w-3 h-3" />
                        <span>{src.title}</span>
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="mt-4 py-6 text-center text-xs text-slate-500 dark:text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-md">
              Presione «Ejecutar relevamiento» para consultar novedades recientes en fuentes oficiales paraguayas.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
