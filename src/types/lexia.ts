export type TabId =
  | "flujos"
  | "investigacion"
  | "expedientes"
  | "redactor"
  | "aprobacion"
  | "fuentes";

export type VigenciaEstado = "Vigente" | "Modificada" | "Derogada";

export interface WorkflowDefinition {
  id: string;
  numero: string;
  titulo: string;
  objetivo: string;
  moduloDestino: TabId;
  desencadenante: string;
  instrucciones: string[];
  acciones: string[];
  validaciones: string[];
  resultado: string;
  supervisionHumana: string;
}

export interface NormaParaguaya {
  id: string;
  numero: string;
  titulo: string;
  materia: string;
  estado: VigenciaEstado;
  notaVigencia: string;
  fuenteNombre: string;
  fuenteUrl: string;
  articulosClave: string;
  fechaVerificacion: string;
}

export interface JurisprudenciaItem {
  id: string;
  resolucion: string;
  sala: string;
  fecha: string;
  accion: string;
  normaReferencia: string;
  criterio: string;
  fuenteUrl: string;
}

export interface FuenteOficial {
  id: string;
  nombre: string;
  categoria: "Legislación" | "Jurisprudencia" | "Gestión Judicial" | "Institucional";
  url: string;
  acceso: "Público" | "Autenticado CSJ";
  descripcion: string;
  reglaIntegracion: string;
}

export interface VencimientoItem {
  id: string;
  expedienteId: string;
  caratula: string;
  actuacion: string;
  fuero: "Civil y Comercial" | "Penal" | "Laboral" | "Contencioso Administrativo" | "Niñez y Adolescencia";
  fechaNotificacion: string;
  plazoDias: number;
  tipoDias: "Hábiles" | "Corridos";
  fechaVencimiento: string;
  estadoConfirmacion: "Pendiente de Confirmación" | "Confirmado";
  baseLegal: string;
}

export interface ExpedienteItem {
  id: string;
  numeroExpediente: string;
  caratula: string;
  fuero: "Civil y Comercial" | "Penal" | "Laboral" | "Contencioso Administrativo" | "Niñez y Adolescencia";
  juzgado: string;
  estadoProcesal: string;
  ultimaActuacion: string;
  partes: string;
  notasConfidenciales: string;
}

export interface DocumentAuditResult {
  caratulaOTitulo: string;
  numeroReferencia: string;
  organoJurisdiccional: string;
  partesIdentificadas: string[];
  fechasClave: string[];
  sintesisHechos: string;
  normativaCitada: string[];
  riesgosYObservaciones: string[];
  datosFaltantesAVerificar: string[];
}

export interface BorradorDocumento {
  id: string;
  titulo: string;
  tipo: string;
  fuero: string;
  expedienteRef: string;
  contenido: string;
  normasCitadas: string[];
  estado: "Borrador para Revisión" | "Aprobado para Exportación";
  creadoEn: string;
  aprobadoPor?: string;
  matriculaCsj?: string;
  aprobadoEn?: string;
}

export interface RegistroAuditoria {
  id: string;
  fecha: string;
  accion: string;
  responsable: string;
  detalle: string;
}
