import { AlertTriangle, CheckCircle2, Download, ExternalLink, FileDown, History, Printer, ShieldCheck } from "lucide-react";
import { useMemo, useState } from "react";
import type { BorradorDocumento, RegistroAuditoria } from "../types/lexia";
import { exportarDocumentoDocx } from "../utils/exportDocuments";

interface ApprovalExportTabProps {
  borradores: BorradorDocumento[];
  auditLog: RegistroAuditoria[];
  onApproveDraft: (id: string, abogado: string, matricula: string) => void;
  onLogAudit: (accion: string, detalle: string) => void;
}

export function ApprovalExportTab({
  borradores,
  auditLog,
  onApproveDraft,
  onLogAudit,
}: ApprovalExportTabProps) {
  const [selectedId, setSelectedId] = useState<string>(borradores[0]?.id ?? "");
  const [filterEstado, setFilterEstado] = useState<"Todos" | "Borrador para Revisión" | "Aprobado para Exportación">("Todos");
  const [showAuditLog, setShowAuditLog] = useState(false);

  const [abogadoNombre, setAbogadoNombre] = useState("");
  const [matriculaCsj, setMatriculaCsj] = useState("");
  const [exportStatus, setExportStatus] = useState<string | null>(null);

  const filteredDrafts = useMemo(() => {
    if (filterEstado === "Todos") return borradores;
    return borradores.filter((b) => b.estado === filterEstado);
  }, [borradores, filterEstado]);

  const activeDraft = useMemo(
    () => filteredDrafts.find((b) => b.id === selectedId) ?? filteredDrafts[0] ?? null,
    [filteredDrafts, selectedId]
  );

  const validationIssues = useMemo(() => {
    if (!activeDraft) return { markers: 0, repealedRef: false };
    const markers = (activeDraft.contenido.match(/\[COMPLETAR POR EL PROFESIONAL/g) ?? []).length;
    const repealedRef = /Ley\s*N?°?\s*(4017\/2010|4610\/2012)/i.test(activeDraft.contenido);
    return { markers, repealedRef };
  }, [activeDraft]);

  function handleApprove(e: React.FormEvent) {
    e.preventDefault();
    if (!activeDraft || !abogadoNombre.trim() || !matriculaCsj.trim()) return;
    onApproveDraft(activeDraft.id, abogadoNombre.trim(), matriculaCsj.trim());
    setExportStatus("Documento aprobado por el profesional. Exportación oficial habilitada.");
  }

  async function handleDownloadDocx() {
    if (!activeDraft) return;
    await exportarDocumentoDocx(activeDraft);
    onLogAudit("Exportación Word (.docx)", `${activeDraft.titulo} (${activeDraft.estado})`);
    setExportStatus("Archivo .docx editable descargado correctamente.");
  }

  function handlePrintPdf() {
    if (!activeDraft) return;
    onLogAudit("Exportación PDF / Impresión", `${activeDraft.titulo} (${activeDraft.estado})`);
    window.print();
  }

  return (
    <>
      <div className="no-print space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800/80 rounded-lg">
            {(["Todos", "Borrador para Revisión", "Aprobado para Exportación"] as const).map((est) => (
              <button
                key={est}
                type="button"
                onClick={() => {
                  setShowAuditLog(false);
                  setFilterEstado(est);
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  !showAuditLog && filterEstado === est
                    ? "bg-white dark:bg-[#111927] text-slate-900 dark:text-slate-100 shadow-sm"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
                }`}
              >
                {est}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowAuditLog((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
              showAuditLog
                ? "bg-slate-900 text-white border-slate-900 dark:bg-slate-100 dark:text-slate-900 dark:border-slate-100"
                : "border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>Registro de Auditoría ({auditLog.length})</span>
          </button>
        </div>

        {showAuditLog ? (
          <div className="bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-800 rounded-lg p-4">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-3">
              Trazabilidad de Acciones y Aprobaciones (Audit Log)
            </h3>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[380px] overflow-y-auto">
              {auditLog.map((entry) => (
                <div key={entry.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <span className="font-semibold text-slate-900 dark:text-slate-100">{entry.accion}</span>
                    <span aria-hidden="true" className="mx-2 text-slate-400">·</span>
                    <span className="text-slate-600 dark:text-slate-300">{entry.detalle}</span>
                  </div>
                  <div className="text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                    {entry.responsable} · {entry.fecha}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Cola de documentos */}
            <div className="lg:col-span-4 bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-800 rounded-lg p-4">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Cola de Revisión
                </h3>
                <span className="text-xs font-mono tabular-nums text-slate-500">
                  {filteredDrafts.length}
                </span>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-800 mt-2 max-h-[400px] overflow-y-auto">
                {filteredDrafts.length === 0 ? (
                  <p className="py-8 text-center text-xs text-slate-500">No hay documentos en este estado.</p>
                ) : (
                  filteredDrafts.map((item) => {
                    const isSelected = activeDraft?.id === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setSelectedId(item.id);
                          setExportStatus(null);
                        }}
                        className={`w-full text-left py-2.5 px-3 rounded-md transition-colors ${
                          isSelected
                            ? "bg-slate-100 dark:bg-slate-800/80"
                            : "hover:bg-slate-50 dark:hover:bg-slate-800/40"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span
                            className={
                              item.estado === "Aprobado para Exportación"
                                ? "text-emerald-700 dark:text-emerald-400 font-semibold"
                                : "text-amber-700 dark:text-amber-400 font-semibold"
                            }
                          >
                            {item.estado}
                          </span>
                          <span className="font-mono text-slate-400 tabular-nums">{item.creadoEn}</span>
                        </div>
                        <div className="text-xs font-medium text-slate-900 dark:text-slate-100 mt-1">
                          {item.titulo}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                          {item.tipo} · {item.fuero}
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {/* Compuerta Humana y Exportación */}
            <div className="lg:col-span-8 bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-800 rounded-lg p-4 space-y-4">
              {activeDraft ? (
                <>
                  <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                    <div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {activeDraft.tipo} · Ref.: {activeDraft.expedienteRef} · {activeDraft.fuero}
                      </div>
                      <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                        {activeDraft.titulo}
                      </h3>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handleDownloadDocx}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md bg-slate-900 text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 transition-colors whitespace-nowrap"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Exportar Word (.docx)</span>
                      </button>
                      <button
                        type="button"
                        onClick={handlePrintPdf}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>Imprimir / PDF</span>
                      </button>
                    </div>
                  </div>

                  {/* Validaciones automáticas */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="p-2.5 rounded bg-slate-50 dark:bg-[#0B111E] border border-slate-200 dark:border-slate-800 flex items-center gap-2">
                      {validationIssues.markers > 0 ? (
                        <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                      )}
                      <span>
                        {validationIssues.markers > 0
                          ? `Atención: ${validationIssues.markers} campos [COMPLETAR POR EL PROFESIONAL] sin rellenar.`
                          : "Sin campos [COMPLETAR POR EL PROFESIONAL] pendientes."}
                      </span>
                    </div>

                    <div className="p-2.5 rounded bg-slate-50 dark:bg-[#0B111E] border border-slate-200 dark:border-slate-800 flex items-center gap-2">
                      {validationIssues.repealedRef ? (
                        <AlertTriangle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0" />
                      ) : (
                        <ShieldCheck className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                      )}
                      <span>
                        {validationIssues.repealedRef
                          ? "Alerta: Se detectó mención a Ley 4017/2010 o 4610/2012 (Derogadas por Ley 6822/2021)."
                          : "Control de vigencia: sin citas a normas electrónicas derogadas."}
                      </span>
                    </div>
                  </div>

                  {/* Vista previa compacta */}
                  <pre className="p-4 text-xs font-mono bg-slate-50 dark:bg-[#0B111E] border border-slate-200 dark:border-slate-800 rounded-md whitespace-pre-wrap leading-relaxed max-h-56 overflow-y-auto text-slate-800 dark:text-slate-200">
                    {activeDraft.contenido}
                  </pre>

                  {/* Compuerta de aprobación humana */}
                  {activeDraft.estado === "Borrador para Revisión" ? (
                    <form
                      onSubmit={handleApprove}
                      className="p-3.5 rounded-md bg-slate-50 dark:bg-[#0B111E] border border-slate-200 dark:border-slate-800 space-y-2.5"
                    >
                      <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                        <ShieldCheck className="w-4 h-4 text-slate-700 dark:text-slate-300" />
                        <span>Compuerta de Supervisión Humana Obligatoria</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <input
                          type="text"
                          required
                          value={abogadoNombre}
                          onChange={(e) => setAbogadoNombre(e.target.value)}
                          placeholder="Nombre del Abogado/a responsable"
                          className="px-3 py-1.5 text-xs bg-white dark:bg-[#111927] border border-slate-300 dark:border-slate-700 rounded-md"
                        />
                        <input
                          type="text"
                          required
                          value={matriculaCsj}
                          onChange={(e) => setMatriculaCsj(e.target.value)}
                          placeholder="Matrícula C.S.J. N°"
                          className="px-3 py-1.5 text-xs font-mono bg-white dark:bg-[#111927] border border-slate-300 dark:border-slate-700 rounded-md"
                        />
                        <button
                          type="submit"
                          className="px-3 py-1.5 text-xs font-semibold rounded-md bg-emerald-700 text-white hover:bg-emerald-800 transition-colors whitespace-nowrap"
                        >
                          Aprobar para exportación
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className="p-3 rounded-md bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/60 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-900 dark:text-emerald-200">
                      <span className="font-medium">
                        Aprobado por {activeDraft.aprobadoPor} (Mat. CSJ {activeDraft.matriculaCsj}) el {activeDraft.aprobadoEn}
                      </span>
                      <div className="flex flex-wrap items-center gap-3">
                        <a
                          href="https://www.csj.gov.py/gestion/"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-semibold underline"
                        >
                          <span>Presentar manualmente en Gestión CSJ</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                        <a
                          href="https://apps.csj.gov.py/ingresos-judiciales"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-semibold underline"
                        >
                          <span>Ingresos Judiciales</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    </div>
                  )}

                  {exportStatus && (
                    <div className="text-xs text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                      <FileDown className="w-3.5 h-3.5" />
                      <span>{exportStatus}</span>
                    </div>
                  )}
                </>
              ) : (
                <p className="py-12 text-center text-xs text-slate-500">
                  Seleccione un borrador de la cola para revisar y exportar.
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Hoja limpia exclusivamente visible al imprimir / guardar como PDF */}
      {activeDraft && (
        <div className="hidden print-only-sheet font-serif text-[12pt] leading-relaxed p-8">
          {activeDraft.estado !== "Aprobado para Exportación" && (
            <div className="text-center font-bold text-xs mb-4 border-b pb-2">
              BORRADOR INTERNO — PENDIENTE DE APROBACIÓN HUMANA — NO APTO PARA PRESENTACIÓN
            </div>
          )}
          <div className="whitespace-pre-wrap">{activeDraft.contenido}</div>
          <div className="mt-8 pt-4 border-t text-[9pt] text-slate-600">
            LexIA Paraguay · Estado: {activeDraft.estado}
            {activeDraft.aprobadoPor ? ` · Aprobado por ${activeDraft.aprobadoPor} (Mat. CSJ ${activeDraft.matriculaCsj})` : ""}
          </div>
        </div>
      )}
    </>
  );
}
