import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";
import { ApprovalExportTab } from "./components/ApprovalExportTab";
import { CasesTab } from "./components/CasesTab";
import { DrafterTab } from "./components/DrafterTab";
import { ResearchTab } from "./components/ResearchTab";
import { SourcesTab } from "./components/SourcesTab";
import { WorkflowsTab } from "./components/WorkflowsTab";
import {
  INITIAL_BORRADORES,
  INITIAL_EXPEDIENTES,
  INITIAL_VENCIMIENTOS,
} from "./data/paraguayLegalData";
import type {
  BorradorDocumento,
  ExpedienteItem,
  RegistroAuditoria,
  TabId,
  VencimientoItem,
} from "./types/lexia";

const NAV_TABS: Array<{ id: TabId; label: string }> = [
  { id: "flujos", label: "Flujos" },
  { id: "investigacion", label: "Investigación" },
  { id: "expedientes", label: "Expedientes" },
  { id: "redactor", label: "Redactor" },
  { id: "aprobacion", label: "Aprobación" },
  { id: "fuentes", label: "Fuentes CSJ" },
];

const TAB_TITLES: Record<TabId, { title: string; subtitle: string }> = {
  flujos: {
    title: "Arquitectura de Automatización Jurídica",
    subtitle: "Ocho flujos inteligentes para investigación normativa, expedientes, redacción forense y control humano.",
  },
  investigacion: {
    title: "Investigación Normativa y Jurisprudencia CSJ",
    subtitle: "Verificación de vigencia (Vigente, Modificada, Derogada) y relevamiento en BACN y Corte Suprema.",
  },
  expedientes: {
    title: "Expedientes, Auditoría Documental y Plazos",
    subtitle: "Gestión confidencial de causas, análisis de constancias y cómputo procesal paraguayo.",
  },
  redactor: {
    title: "Redactor Forense y Contractual",
    subtitle: "Elaboración de escritos judiciales, recursos, dictámenes y contratos conforme al Derecho paraguayo.",
  },
  aprobacion: {
    title: "Supervisión Humana y Exportación (Word / PDF)",
    subtitle: "Compuerta obligatoria de aprobación profesional antes de exportar o presentar en Gestión CSJ.",
  },
  fuentes: {
    title: "Fuentes Oficiales y Cumplimiento Normativo",
    subtitle: "Acceso directo y verificación de portales públicos y autenticados de la República del Paraguay.",
  },
};

function loadStored<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>("flujos");
  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof document === "undefined") return false;
    return document.documentElement.classList.contains("dark");
  });

  const [expedientes, setExpedientes] = useState<ExpedienteItem[]>(() =>
    loadStored("lexia_py_expedientes", INITIAL_EXPEDIENTES)
  );
  const [vencimientos, setVencimientos] = useState<VencimientoItem[]>(() =>
    loadStored("lexia_py_vencimientos", INITIAL_VENCIMIENTOS)
  );
  const [borradores, setBorradores] = useState<BorradorDocumento[]>(() =>
    loadStored("lexia_py_borradores", INITIAL_BORRADORES)
  );
  const [auditLog, setAuditLog] = useState<RegistroAuditoria[]>(() =>
    loadStored("lexia_py_audit", [
      {
        id: "aud-init",
        fecha: "2026-12-06 09:00",
        accion: "Inicio de Entorno",
        responsable: "Sistema LexIA Paraguay",
        detalle: "Base operativa inicializada bajo control de supervisión humana.",
      },
    ])
  );

  const [selectedNormsForDraft, setSelectedNormsForDraft] = useState<string[]>([
    "Ley N° 1183/1985 (Código Civil Paraguayo)",
    "Ley N° 1337/1988 (Código Procesal Civil)",
  ]);
  const [draftExpedienteTarget, setDraftExpedienteTarget] = useState<ExpedienteItem | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem("lexia_py_expedientes", JSON.stringify(expedientes));
    } catch {}
  }, [expedientes]);

  useEffect(() => {
    try {
      localStorage.setItem("lexia_py_vencimientos", JSON.stringify(vencimientos));
    } catch {}
  }, [vencimientos]);

  useEffect(() => {
    try {
      localStorage.setItem("lexia_py_borradores", JSON.stringify(borradores));
    } catch {}
  }, [borradores]);

  useEffect(() => {
    try {
      localStorage.setItem("lexia_py_audit", JSON.stringify(auditLog));
    } catch {}
  }, [auditLog]);

  function toggleTheme() {
    const next = !isDark;
    setIsDark(next);
    if (next) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("lexia_py_theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("lexia_py_theme", "light");
    }
  }

  function appendAudit(accion: string, detalle: string, responsable = "Profesional en sesión") {
    const now = new Date();
    const stamp = `${now.toISOString().slice(0, 10)} ${now.toTimeString().slice(0, 5)}`;
    setAuditLog((prev) => [
      {
        id: `aud-${Date.now()}`,
        fecha: stamp,
        accion,
        responsable,
        detalle,
      },
      ...prev.slice(0, 49),
    ]);
  }

  function handleToggleNormForDraft(normLabel: string) {
    setSelectedNormsForDraft((prev) =>
      prev.includes(normLabel) ? prev.filter((item) => item !== normLabel) : [...prev, normLabel]
    );
  }

  function handleAddExpediente(exp: ExpedienteItem) {
    setExpedientes((prev) => [exp, ...prev]);
  }

  function handleAddVencimiento(ven: VencimientoItem) {
    setVencimientos((prev) => [ven, ...prev]);
  }

  function handleConfirmVencimiento(id: string) {
    setVencimientos((prev) =>
      prev.map((v) => (v.id === id ? { ...v, estadoConfirmacion: "Confirmado" } : v))
    );
    appendAudit("Confirmación de Plazo", `Vencimiento ${id} validado por el abogado.`);
  }

  function handleUseExpedienteInDraft(exp: ExpedienteItem) {
    setDraftExpedienteTarget(exp);
    setActiveTab("redactor");
  }

  function handleSendToApproval(draft: BorradorDocumento) {
    setBorradores((prev) => [draft, ...prev]);
    appendAudit("Envío a Revisión", `${draft.titulo} ingresado en cola de aprobación.`);
    setActiveTab("aprobacion");
  }

  function handleApproveDraft(id: string, abogado: string, matricula: string) {
    const stamp = new Date().toISOString().slice(0, 16).replace("T", " ");
    setBorradores((prev) =>
      prev.map((b) =>
        b.id === id
          ? {
              ...b,
              estado: "Aprobado para Exportación",
              aprobadoPor: abogado,
              matriculaCsj: matricula,
              aprobadoEn: stamp,
            }
          : b
      )
    );
    appendAudit("Aprobación Humana", `Documento ${id} aprobado por ${abogado} (Mat. CSJ ${matricula}).`, abogado);
  }

  const pendingApprovals = borradores.filter((b) => b.estado === "Borrador para Revisión").length;
  const pendingDeadlines = vencimientos.filter((v) => v.estadoConfirmacion === "Pendiente de Confirmación").length;
  const currentMeta = TAB_TITLES[activeTab];

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9FA] text-[#111827] dark:bg-[#0B111E] dark:text-[#F1F5F9] transition-colors duration-150">
      {/* Barra superior de 3 zonas */}
      <header className="no-print sticky top-0 z-30 bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-8">
          <a
            href="#inicio"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab("flujos");
            }}
            className="text-base font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0"
          >
            LexIA Paraguay
          </a>

          <nav aria-label="Módulos principales" className="hidden md:flex items-center gap-6 overflow-x-auto">
            {NAV_TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                    isActive
                      ? "border-slate-900 text-slate-900 dark:border-slate-100 dark:text-slate-100"
                      : "border-transparent text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
              className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              <span>{isDark ? "Modo claro" : "Modo oscuro"}</span>
            </button>
          </div>
        </div>

        {/* Navegación móvil compacta */}
        <div className="md:hidden border-t border-slate-100 dark:border-slate-800 px-4 py-1.5 flex items-center gap-2 overflow-x-auto">
          {NAV_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-2.5 py-1 text-xs font-medium rounded whitespace-nowrap shrink-0 ${
                activeTab === tab.id
                  ? "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900"
                  : "text-slate-600 dark:text-slate-400"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </header>

      {/* Área de trabajo compacta */}
      <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-6 py-5 space-y-4">
        {/* Encabezado contextual compacto con métricas tabulares reales */}
        <section className="no-print flex flex-wrap items-end justify-between gap-4 pb-3 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 text-balance">
              {currentMeta.title}
            </h1>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              {currentMeta.subtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 dark:text-slate-400 tabular-nums">
            <span>
              Expedientes: <strong className="font-mono text-slate-900 dark:text-slate-100">{expedientes.length}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Plazos por confirmar:{" "}
              <strong className="font-mono text-slate-900 dark:text-slate-100">{pendingDeadlines}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Borradores en revisión:{" "}
              <strong className="font-mono text-slate-900 dark:text-slate-100">{pendingApprovals}</strong>
            </span>
          </div>
        </section>

        {/* Contenido por pestaña (sin scroll extenso) */}
        <section>
          {activeTab === "flujos" && <WorkflowsTab onNavigateTab={setActiveTab} />}
          {activeTab === "investigacion" && (
            <ResearchTab
              selectedNormsForDraft={selectedNormsForDraft}
              onToggleNormForDraft={handleToggleNormForDraft}
              onLogAudit={(a, d) => appendAudit(a, d)}
            />
          )}
          {activeTab === "expedientes" && (
            <CasesTab
              expedientes={expedientes}
              vencimientos={vencimientos}
              onAddExpediente={handleAddExpediente}
              onAddVencimiento={handleAddVencimiento}
              onConfirmVencimiento={handleConfirmVencimiento}
              onUseExpedienteInDraft={handleUseExpedienteInDraft}
              onLogAudit={(a, d) => appendAudit(a, d)}
            />
          )}
          {activeTab === "redactor" && (
            <DrafterTab
              expedientes={expedientes}
              preselectedExpediente={draftExpedienteTarget}
              selectedNorms={selectedNormsForDraft}
              onToggleNorm={handleToggleNormForDraft}
              onSendToApproval={handleSendToApproval}
              onLogAudit={(a, d) => appendAudit(a, d)}
            />
          )}
          {activeTab === "aprobacion" && (
            <ApprovalExportTab
              borradores={borradores}
              auditLog={auditLog}
              onApproveDraft={handleApproveDraft}
              onLogAudit={(a, d) => appendAudit(a, d)}
            />
          )}
          {activeTab === "fuentes" && <SourcesTab />}
        </section>
      </main>

      <footer className="no-print border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>LexIA Paraguay · Sistema de Automatización Jurídica para Derecho Paraguayo</span>
          <span>Supervisión humana obligatoria previa a presentaciones en Gestión CSJ</span>
        </div>
      </footer>
    </div>
  );
}
