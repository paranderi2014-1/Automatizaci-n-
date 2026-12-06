import { AlertCircle, CheckCircle2, FileText, Loader2, Send } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { NORMAS_PARAGUAY, PLANTILLAS_FORENSES } from "../data/paraguayLegalData";
import type { BorradorDocumento, ExpedienteItem } from "../types/lexia";

interface DrafterTabProps {
  expedientes: ExpedienteItem[];
  preselectedExpediente: ExpedienteItem | null;
  selectedNorms: string[];
  onToggleNorm: (normLabel: string) => void;
  onSendToApproval: (draft: BorradorDocumento) => void;
  onLogAudit: (accion: string, detalle: string) => void;
}

export function DrafterTab({
  expedientes,
  preselectedExpediente,
  selectedNorms,
  onToggleNorm,
  onSendToApproval,
  onLogAudit,
}: DrafterTabProps) {
  const templateKeys = Object.keys(PLANTILLAS_FORENSES);
  const [docType, setDocType] = useState<string>(templateKeys[0]);
  const [linkedExpId, setLinkedExpId] = useState<string>(preselectedExpediente?.id ?? "");
  const [caratula, setCaratula] = useState(preselectedExpediente?.caratula ?? "");
  const [juzgado, setJuzgado] = useState(preselectedExpediente?.juzgado ?? "");
  const [partes, setPartes] = useState(preselectedExpediente?.partes ?? "");
  const [hechos, setHechos] = useState("");
  const [petitorio, setPetitorio] = useState("");
  const [draftContent, setDraftContent] = useState("");
  const [loadingAi, setLoadingAi] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [sentNotice, setSentNotice] = useState<string | null>(null);

  useEffect(() => {
    if (preselectedExpediente) {
      setLinkedExpId(preselectedExpediente.id);
      setCaratula(preselectedExpediente.caratula);
      setJuzgado(preselectedExpediente.juzgado);
      setPartes(preselectedExpediente.partes);
    }
  }, [preselectedExpediente]);

  function handleSelectExpediente(id: string) {
    setLinkedExpId(id);
    const found = expedientes.find((e) => e.id === id);
    if (found) {
      setCaratula(found.caratula);
      setJuzgado(found.juzgado);
      setPartes(found.partes);
    }
  }

  const activeTemplate = PLANTILLAS_FORENSES[docType] ?? PLANTILLAS_FORENSES[templateKeys[0]];
  const normasVigentes = useMemo(
    () => NORMAS_PARAGUAY.filter((n) => n.estado !== "Derogada"),
    []
  );

  const pendingMarkersCount = useMemo(() => {
    const matches = draftContent.match(/\[COMPLETAR POR EL PROFESIONAL/g);
    return matches ? matches.length : 0;
  }, [draftContent]);

  function handleAssembleTemplate() {
    setErrorMsg(null);
    setSentNotice(null);
    const assembled = activeTemplate.construirPlantilla({
      caratula,
      juzgado,
      partes,
      hechos,
      petitorio,
      normas: selectedNorms.length > 0 ? selectedNorms : activeTemplate.normasSugeridas,
    });
    setDraftContent(assembled);
    onLogAudit("Ensamblado Forense", `Plantilla "${docType}" ensamblada para revisión.`);
  }

  async function handleGenerateWithAi() {
    if (hechos.trim().length < 15) {
      setErrorMsg("Debe consignar los hechos o antecedentes verificados (mínimo 15 caracteres) antes de redactar.");
      return;
    }
    setLoadingAi(true);
    setErrorMsg(null);
    setSentNotice(null);
    try {
      const res = await fetch("/api/draft/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          docType,
          fuero: activeTemplate.fuero,
          caratula,
          juzgado,
          partes,
          hechos,
          petitorio,
          selectedNorms: selectedNorms.length > 0 ? selectedNorms : activeTemplate.normasSugeridas,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "No se pudo generar el borrador.");
      }
      setDraftContent(data.draftText || "");
      onLogAudit("Redacción Asistida", `Borrador "${docType}" generado en espera de aprobación humana.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Error generando borrador.");
    } finally {
      setLoadingAi(false);
    }
  }

  function handleSendToQueue() {
    if (!draftContent.trim()) return;
    const linkedExp = expedientes.find((e) => e.id === linkedExpId);
    const borrador: BorradorDocumento = {
      id: `bor-${Date.now()}`,
      titulo: `${docType}${linkedExp ? ` — Exp. ${linkedExp.numeroExpediente}` : caratula ? ` — ${caratula.slice(0, 38)}` : ""}`,
      tipo: docType,
      fuero: activeTemplate.fuero,
      expedienteRef: linkedExp?.numeroExpediente || "Sin expediente vinculado",
      contenido: draftContent,
      normasCitadas: selectedNorms.length > 0 ? selectedNorms : activeTemplate.normasSugeridas,
      estado: "Borrador para Revisión",
      creadoEn: new Date().toISOString().slice(0, 16).replace("T", " "),
    };
    onSendToApproval(borrador);
    setSentNotice("Documento enviado a la Cola de Aprobación Humana.");
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Parámetros y hechos verificados */}
      <div className="lg:col-span-5 bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-800 rounded-lg p-4 space-y-3">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
            <FileText className="w-4 h-4 text-slate-600 dark:text-slate-400" />
            <span>Parámetros Forenses y Hechos</span>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400">{activeTemplate.fuero}</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">Tipo de instrumento</label>
            <select
              value={docType}
              onChange={(e) => setDocType(e.target.value)}
              className="w-full px-2.5 py-2 text-xs bg-slate-50 dark:bg-[#0B111E] border border-slate-200 dark:border-slate-700 rounded-md"
            >
              {templateKeys.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">Vincular expediente</label>
            <select
              value={linkedExpId}
              onChange={(e) => handleSelectExpediente(e.target.value)}
              className="w-full px-2.5 py-2 text-xs bg-slate-50 dark:bg-[#0B111E] border border-slate-200 dark:border-slate-700 rounded-md"
            >
              <option value="">Sin expediente vinculado</option>
              {expedientes.map((exp) => (
                <option key={exp.id} value={exp.id}>
                  Exp. {exp.numeroExpediente}
                </option>
              ))}
            </select>
          </div>
        </div>

        <input
          type="text"
          value={caratula}
          onChange={(e) => setCaratula(e.target.value)}
          placeholder="Carátula o denominación del contrato/dictamen"
          className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-[#0B111E] border border-slate-200 dark:border-slate-700 rounded-md"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <input
            type="text"
            value={juzgado}
            onChange={(e) => setJuzgado(e.target.value)}
            placeholder="Juzgado / Tribunal / Sede"
            className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-[#0B111E] border border-slate-200 dark:border-slate-700 rounded-md"
          />
          <input
            type="text"
            value={partes}
            onChange={(e) => setPartes(e.target.value)}
            placeholder="Partes intervinientes"
            className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-[#0B111E] border border-slate-200 dark:border-slate-700 rounded-md"
          />
        </div>

        <div>
          <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
            Hechos y antecedentes verificados (Regla Cero Invención)
          </label>
          <textarea
            rows={4}
            value={hechos}
            onChange={(e) => setHechos(e.target.value)}
            placeholder="Describa únicamente hechos ciertos respaldados por constancias del expediente o antecedentes contractuales..."
            className="w-full p-2.5 text-xs bg-slate-50 dark:bg-[#0B111E] border border-slate-200 dark:border-slate-700 rounded-md leading-relaxed"
          />
        </div>

        <div>
          <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
            Petitorio / Objeto específico
          </label>
          <input
            type="text"
            value={petitorio}
            onChange={(e) => setPetitorio(e.target.value)}
            placeholder="Ej.: Rechazar la demanda con costas / Condenar al cumplimiento..."
            className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-[#0B111E] border border-slate-200 dark:border-slate-700 rounded-md"
          />
        </div>

        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mb-1.5">
            Normativa vigente seleccionada para fundamentar:
          </div>
          <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
            {normasVigentes.slice(0, 6).map((n) => {
              const label = `${n.numero} (${n.titulo})`;
              const active = selectedNorms.includes(label);
              return (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => onToggleNorm(label)}
                  className={`px-2 py-1 text-[11px] font-medium rounded border transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? "bg-slate-900 text-white border-slate-900 dark:bg-slate-100 dark:text-slate-900 dark:border-slate-100"
                      : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                  }`}
                >
                  {n.numero}
                </button>
              );
            })}
          </div>
        </div>

        {errorMsg && (
          <div className="p-2.5 rounded bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
            {errorMsg}
          </div>
        )}

        <div className="flex flex-wrap gap-2 pt-1">
          <button
            type="button"
            onClick={handleAssembleTemplate}
            className="flex-1 py-2 px-3 text-xs font-semibold rounded-md border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            Ensamblar plantilla forense
          </button>
          <button
            type="button"
            onClick={handleGenerateWithAi}
            disabled={loadingAi}
            className="flex-1 py-2 px-3 text-xs font-semibold rounded-md bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-50 dark:bg-slate-100 dark:text-slate-900 transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            {loadingAi ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
            <span>Redactar con LexIA</span>
          </button>
        </div>
      </div>

      {/* Editor de borrador forense */}
      <div className="lg:col-span-7 bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-800 rounded-lg p-4 flex flex-col">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Editor de Borrador Forense Editable
            </h3>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-2">
              {pendingMarkersCount > 0 ? (
                <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400 font-medium">
                  <AlertCircle className="w-3.5 h-3.5" />
                  <span>{pendingMarkersCount} campos [COMPLETAR POR EL PROFESIONAL]</span>
                </span>
              ) : draftContent ? (
                <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Sin marcadores pendientes</span>
                </span>
              ) : (
                <span>Ensamble o genere un borrador para editarlo aquí</span>
              )}
            </div>
          </div>

          <button
            type="button"
            disabled={!draftContent.trim()}
            onClick={handleSendToQueue}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-40 dark:bg-slate-100 dark:text-slate-900 transition-colors whitespace-nowrap shrink-0"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Enviar a aprobación</span>
          </button>
        </div>

        {sentNotice && (
          <div className="mt-3 p-2.5 rounded bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-800 dark:text-emerald-300">
            {sentNotice}
          </div>
        )}

        <textarea
          rows={18}
          value={draftContent}
          onChange={(e) => setDraftContent(e.target.value)}
          placeholder="El borrador forense estructurado aparecerá aquí para su edición jurídica previa a la compuerta de aprobación..."
          className="mt-3 w-full p-4 text-xs font-mono bg-slate-50 dark:bg-[#0B111E] border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 leading-relaxed focus:outline-none focus:ring-2 focus:ring-slate-500"
        />
      </div>
    </div>
  );
}
