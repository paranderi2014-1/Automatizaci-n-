import { CheckCircle2, ExternalLink, Globe, Loader2, ShieldAlert, XCircle } from "lucide-react";
import { useMemo, useState } from "react";
import { FUENTES_OFICIALES } from "../data/paraguayLegalData";

interface PingResult {
  id: string;
  url: string;
  reachable: boolean;
  statusCode: number;
  latencyMs: number;
}

export function SourcesTab() {
  const [catFilter, setCatFilter] = useState<string>("Todas");
  const [pinging, setPinging] = useState(false);
  const [pingMap, setPingMap] = useState<Record<string, PingResult>>({});
  const [lastCheck, setLastCheck] = useState<string | null>(null);

  const filteredSources = useMemo(() => {
    if (catFilter === "Todas") return FUENTES_OFICIALES;
    return FUENTES_OFICIALES.filter((f) => f.categoria === catFilter);
  }, [catFilter]);

  async function handlePingSources() {
    setPinging(true);
    try {
      const res = await fetch("/api/sources/ping");
      const data = await res.json();
      if (Array.isArray(data.sources)) {
        const nextMap: Record<string, PingResult> = {};
        for (const s of data.sources) {
          nextMap[s.url] = s;
        }
        setPingMap(nextMap);
        setLastCheck(data.checkedAt);
      }
    } catch {
      // Silencio controlado; el estado permanece sin verificar
    } finally {
      setPinging(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800/80 rounded-lg">
          {(["Todas", "Legislación", "Jurisprudencia", "Gestión Judicial", "Institucional"] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCatFilter(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                catFilter === cat
                  ? "bg-white dark:bg-[#111927] text-slate-900 dark:text-slate-100 shadow-sm"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          {lastCheck && (
            <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
              Verif.: {new Date(lastCheck).toLocaleTimeString("es-PY")}
            </span>
          )}
          <button
            type="button"
            onClick={handlePingSources}
            disabled={pinging}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-50 dark:bg-slate-100 dark:text-slate-900 transition-colors whitespace-nowrap shrink-0"
          >
            {pinging ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Globe className="w-3.5 h-3.5" />}
            <span>Verificar conectividad real</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {filteredSources.map((src) => {
          const ping = pingMap[src.url];
          return (
            <div
              key={src.id}
              className="bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-800 rounded-lg p-4 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                  <span>{src.categoria}</span>
                  <span
                    className={
                      src.acceso === "Autenticado CSJ"
                        ? "text-amber-700 dark:text-amber-400 font-semibold"
                        : "text-slate-600 dark:text-slate-300 font-medium"
                    }
                  >
                    {src.acceso}
                  </span>
                </div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-1">
                  {src.nombre}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
                  {src.descripcion}
                </p>
              </div>

              <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 space-y-2">
                <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                  {src.reglaIntegracion}
                </div>
                <div className="flex items-center justify-between gap-2">
                  <a
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-slate-900 dark:text-slate-100 hover:underline truncate"
                  >
                    <span>Abrir portal</span>
                    <ExternalLink className="w-3 h-3 shrink-0" />
                  </a>

                  {ping && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-mono tabular-nums shrink-0">
                      {ping.reachable ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                          <span className="text-emerald-700 dark:text-emerald-400">
                            HTTP {ping.statusCode} · {ping.latencyMs}ms
                          </span>
                        </>
                      ) : (
                        <>
                          <XCircle className="w-3.5 h-3.5 text-slate-400" />
                          <span className="text-slate-500">Sin respuesta directa</span>
                        </>
                      )}
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Matriz compacta de cumplimiento obligatorio */}
      <div className="bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-800 rounded-lg p-4">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-slate-100 mb-2">
          <ShieldAlert className="w-4 h-4 text-slate-600 dark:text-slate-400" />
          <span>Reglas Obligatorias de Cumplimiento e Integración Real</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs text-slate-600 dark:text-slate-300">
          <div>
            <strong className="text-slate-800 dark:text-slate-100">Cero Invención Normativa:</strong> Toda cita se respalda con enlace verificable a BACN o CSJ y diferencia Vigente, Modificada y Derogada.
          </div>
          <div>
            <strong className="text-slate-800 dark:text-slate-100">Frontera Gestión CSJ (Ac. 1107/2016):</strong> Prohibido automatizar credenciales personales; LexIA prepara el paquete y el profesional firma y presenta manualmente.
          </div>
          <div>
            <strong className="text-slate-800 dark:text-slate-100">Confidencialidad y Supervisión:</strong> Aislamiento por expediente y aprobación humana bloqueante previa a toda exportación definitiva o comunicación.
          </div>
        </div>
      </div>
    </div>
  );
}
