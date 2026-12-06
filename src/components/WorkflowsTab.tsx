import { ArrowRight, CheckCircle2, Search, ShieldCheck } from "lucide-react";
import { useMemo, useState } from "react";
import { WORKFLOWS_LEXIA } from "../data/paraguayLegalData";
import type { TabId } from "../types/lexia";

interface WorkflowsTabProps {
  onNavigateTab: (tab: TabId) => void;
}

export function WorkflowsTab({ onNavigateTab }: WorkflowsTabProps) {
  const [selectedId, setSelectedId] = useState<string>(WORKFLOWS_LEXIA[0].id);
  const [searchTerm, setSearchTerm] = useState("");

  const filteredWorkflows = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return WORKFLOWS_LEXIA;
    return WORKFLOWS_LEXIA.filter(
      (wf) =>
        wf.titulo.toLowerCase().includes(q) ||
        wf.objetivo.toLowerCase().includes(q) ||
        wf.desencadenante.toLowerCase().includes(q)
    );
  }, [searchTerm]);

  const activeWorkflow = useMemo(
    () => filteredWorkflows.find((wf) => wf.id === selectedId) ?? filteredWorkflows[0] ?? WORKFLOWS_LEXIA[0],
    [filteredWorkflows, selectedId]
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Lista compacta de los 8 flujos */}
      <div className="lg:col-span-5 bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-800 rounded-lg p-4">
        <div className="flex items-center justify-between gap-3 mb-3">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Catálogo de Flujos Inteligentes
          </h2>
          <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
            {filteredWorkflows.length} / {WORKFLOWS_LEXIA.length}
          </span>
        </div>

        <div className="relative mb-3">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Filtrar flujo por objetivo o tarea..."
            aria-label="Filtrar flujos de trabajo"
            className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 dark:bg-[#0B111E] border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-500"
          />
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800/80 max-h-[460px] overflow-y-auto pr-1">
          {filteredWorkflows.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
              No se encontraron flujos que coincidan con el filtro ingresado.
            </p>
          ) : (
            filteredWorkflows.map((wf) => {
              const isSelected = wf.id === activeWorkflow.id;
              return (
                <button
                  key={wf.id}
                  type="button"
                  onClick={() => setSelectedId(wf.id)}
                  className={`w-full text-left py-2.5 px-3 rounded-md transition-colors flex items-start gap-3 ${
                    isSelected
                      ? "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900"
                      : "hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-800 dark:text-slate-200"
                  }`}
                >
                  <span
                    className={`font-mono text-xs font-semibold tabular-nums mt-0.5 shrink-0 ${
                      isSelected ? "text-slate-300 dark:text-slate-600" : "text-slate-400 dark:text-slate-500"
                    }`}
                  >
                    {wf.numero}
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-medium leading-snug">{wf.titulo}</div>
                    <div
                      className={`text-xs mt-0.5 truncate ${
                        isSelected ? "text-slate-300 dark:text-slate-600" : "text-slate-500 dark:text-slate-400"
                      }`}
                    >
                      {wf.objetivo}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Detalle arquitectónico del flujo seleccionado */}
      <div className="lg:col-span-7 bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-800 rounded-lg p-5">
        <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">
              Flujo {activeWorkflow.numero} · {activeWorkflow.objetivo}
            </div>
            <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mt-1 text-balance">
              {activeWorkflow.titulo}
            </h3>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab(activeWorkflow.moduloDestino)}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-md bg-slate-900 text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white transition-colors whitespace-nowrap shrink-0"
          >
            <span>Ejecutar en módulo</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4 text-sm">
          <div className="space-y-3">
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-1">
                Desencadenante
              </h4>
              <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                {activeWorkflow.desencadenante}
              </p>
            </div>

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-1">
                Instrucciones Obligatorias
              </h4>
              <ul className="space-y-1.5 text-slate-700 dark:text-slate-300">
                {activeWorkflow.instrucciones.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2 leading-snug">
                    <span className="font-mono text-xs text-slate-400 mt-0.5">{idx + 1}.</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-1">
                Resultado Esperado
              </h4>
              <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                {activeWorkflow.resultado}
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-1">
                Acciones del Sistema
              </h4>
              <ul className="space-y-1.5 text-slate-700 dark:text-slate-300">
                {activeWorkflow.acciones.map((acc, idx) => (
                  <li key={idx} className="flex items-start gap-2 leading-snug">
                    <CheckCircle2 className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0 mt-0.5" />
                    <span>{acc}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-1">
                Validaciones de Integridad
              </h4>
              <ul className="space-y-1.5 text-slate-700 dark:text-slate-300">
                {activeWorkflow.validaciones.map((val, idx) => (
                  <li key={idx} className="flex items-start gap-2 leading-snug">
                    <span className="text-slate-400 select-none">•</span>
                    <span>{val}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">
                <ShieldCheck className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                <span>Supervisión Humana Obligatoria</span>
              </div>
              <p className="text-slate-700 dark:text-slate-300 leading-relaxed text-xs">
                {activeWorkflow.supervisionHumana}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
