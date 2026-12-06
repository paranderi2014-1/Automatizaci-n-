import type {
  BorradorDocumento,
  ExpedienteItem,
  FuenteOficial,
  JurisprudenciaItem,
  NormaParaguaya,
  VencimientoItem,
  WorkflowDefinition,
} from "../types/lexia";

export const WORKFLOWS_LEXIA: WorkflowDefinition[] = [
  {
    id: "flujo-1",
    numero: "01",
    titulo: "Investigación Normativa y Verificación de Vigencia",
    objetivo: "Objetivo 2 · Verificar legislación paraguaya vigente, modificada o derogada",
    moduloDestino: "investigacion",
    desencadenante: "Consulta del abogado por número de ley, código o materia, o invocación previa desde el redactor.",
    instrucciones: [
      "Consultar exclusivamente Legislación CSJ (csj.gov.py/legislacion/) y BACN (bacn.gov.py/leyes-paraguayas).",
      "Clasificar obligatoriamente cada norma en Vigente, Modificada o Derogada.",
      "Prohibido citar disposiciones de memoria; exigir enlace oficial verificable.",
    ],
    acciones: [
      "Búsqueda en el catálogo verificado local y consulta con respaldo web oficial.",
      "Extracción de estado de vigencia, cadena de modificaciones y artículos pertinentes.",
      "Bloqueo automático si la norma figura derogada sin advertencia expresa.",
    ],
    validaciones: [
      "Verificación de URL oficial activa y coincidencia de número/año.",
      "Alerta bloqueante ante normas derogadas (ej. Ley N° 4017/2010 respecto de Ley N° 6822/2021).",
    ],
    resultado: "Ficha normativa con texto de referencia, estado de vigencia y enlaces directos a BACN y CSJ.",
    supervisionHumana: "El profesional confirma la interpretación temporal de la norma antes de incorporarla al escrito.",
  },
  {
    id: "flujo-2",
    numero: "02",
    titulo: "Investigación de Jurisprudencia de la CSJ",
    objetivo: "Objetivo 6 · Relevar precedentes de Salas y Pleno de la Corte Suprema",
    moduloDestino: "investigacion",
    desencadenante: "Búsqueda por Sala, acción, norma de referencia o vinculación desde un expediente abierto.",
    instrucciones: [
      "Operar prioritariamente sobre https://www.csj.gov.py/jurisprudencia/.",
      "Prohibido inventar números de Acuerdo y Sentencia (A. y S.), Autos Interlocutorios (A.I.) o fechas.",
      "Distinguir entre sumario del IIJ y texto íntegro del fallo.",
    ],
    acciones: [
      "Filtrado por Sala (Constitucional, Civil y Comercial, Penal, Pleno) y norma aplicada.",
      "Cruce de la norma citada en el fallo contra el estado de vigencia actual.",
      "Registro de criterio jurisprudencial con enlace directo de verificación.",
    ],
    validaciones: [
      "Correspondencia exacta de número de resolución y Sala cuando consten en fuente oficial.",
      "Advertencia si el precedente aplicó legislación hoy modificada o derogada.",
    ],
    resultado: "Matriz de precedentes aplicables con sumario y vínculo verificable al portal CSJ.",
    supervisionHumana: "El abogado valida la pertinencia fáctica de la ratio decidendi y revisa el fallo completo en CSJ.",
  },
  {
    id: "flujo-3",
    numero: "03",
    titulo: "Monitoreo y Actualización Normativa Continua",
    objetivo: "Objetivo 5 · Detectar nuevas leyes, modificaciones, derogaciones y Acordadas",
    moduloDestino: "investigacion",
    desencadenante: "Ejecución programada diaria o consulta manual de novedades legislativas y judiciales.",
    instrucciones: [
      "Relevar novedades en BACN, Legislación CSJ y Poder Judicial (pj.gov.py).",
      "Detectar impactos sobre leyes vigentes, plazos procesales y plantillas contractuales.",
    ],
    acciones: [
      "Consulta estructurada de leyes promulgadas y Acordadas recientes.",
      "Marcado de plantillas o expedientes potencialmente impactados por reformas.",
      "Emisión de alerta en el panel de LexIA Paraguay.",
    ],
    validaciones: [
      "Deduplicación por número de norma y preservación de trazabilidad histórica.",
      "Bloqueo de cambio de estado definitivo sin validación jurídica humana.",
    ],
    resultado: "Boletín de novedades normativas con enlaces oficiales y análisis de impacto.",
    supervisionHumana: "El responsable jurídico aprueba la actualización de vigencia en el catálogo maestro.",
  },
  {
    id: "flujo-4",
    numero: "04",
    titulo: "Análisis Documental y Auditoría de Expedientes",
    objetivo: "Objetivo 3 · Extraer datos verificados sin inventar hechos ni fojas",
    moduloDestino: "expedientes",
    desencadenante: "Carga de archivo de texto o pegado de resolución, cédula electrónica o contrato descargado por el profesional.",
    instrucciones: [
      "Extraer exclusivamente hechos, partes, fechas y pretensiones presentes en el texto cargado.",
      "Consignar 'No consta en el documento' ante cualquier dato ausente.",
      "Aislar estrictamente la información por expediente para proteger la confidencialidad.",
    ],
    acciones: [
      "Lectura estructurada de carátula, órgano jurisdiccional, partes y fechas clave.",
      "Identificación de normativa citada y alertas de inconsistencias o riesgos.",
      "Vinculación de hallazgos al expediente correspondiente.",
    ],
    validaciones: [
      "Control de datos faltantes a verificar visualmente por el abogado.",
      "Prevención de cruce de datos entre expedientes de distintos clientes.",
    ],
    resultado: "Ficha técnica auditada con síntesis fáctica, riesgos procesales y lista de verificación.",
    supervisionHumana: "El abogado titular revisa y consolida los campos extraídos antes de usarlos en un escrito.",
  },
  {
    id: "flujo-5",
    numero: "05",
    titulo: "Gestión de Expedientes, Actuaciones y Vencimientos",
    objetivo: "Objetivo 7 · Controlar actuaciones y calcular plazos procesales paraguayos",
    moduloDestino: "expedientes",
    desencadenante: "Registro de cédula de notificación o providencia tras consulta personal del abogado en Gestión CSJ.",
    instrucciones: [
      "Aplicar cómputo según fuero (Ley 1337/1988 CPC, Ley 1286/1998 CPP, Ley 742/1961 CPT).",
      "Excluir fines de semana y feriados judiciales oficiales en plazos de días hábiles.",
      "No automatizar el acceso al portal privado https://www.csj.gov.py/gestion/.",
    ],
    acciones: [
      "Cálculo determinístico de fecha de vencimiento según fecha de notificación y tipo de días.",
      "Registro en la agenda procesal con estado inicial 'Pendiente de Confirmación'.",
      "Enlace directo para redactar el escrito dentro del plazo.",
    ],
    validaciones: [
      "Obligatoriedad de fecha cierta de notificación y fuero identificado.",
      "Alerta visual diferenciada para plazos perentorios próximos.",
    ],
    resultado: "Calendario de vencimientos auditado con base legal de cómputo.",
    supervisionHumana: "Confirmación explícita obligatoria del abogado sobre la fecha de inicio y vencimiento final.",
  },
  {
    id: "flujo-6",
    numero: "06",
    titulo: "Elaboración de Escritos Judiciales, Recursos y Dictámenes",
    objetivo: "Objetivos 1 y 4 · Redactar escritos forenses paraguayos con trazabilidad",
    moduloDestino: "redactor",
    desencadenante: "Solicitud de demanda, contestación, recurso (reposición, apelación, nulidad), escrito administrativo o dictamen.",
    instrucciones: [
      "Aplicar estructura forense paraguaya: Objeto, Encabezamiento, Hechos, Derecho, Pruebas y Petitorio.",
      "Insertar [COMPLETAR POR EL PROFESIONAL: ...] ante cualquier dato no provisto.",
      "Citar únicamente normas verificadas y vigentes.",
    ],
    acciones: [
      "Ensamblado formal desde plantilla paraguaya o generación asistida con grounding normativo.",
      "Inserción de apartado de control de fuentes y verificación.",
      "Ingreso del documento en estado 'Borrador para Revisión'.",
    ],
    validaciones: [
      "Detección automática de marcadores [COMPLETAR POR EL PROFESIONAL] pendientes.",
      "Bloqueo de exportación definitiva sin aprobación humana previa.",
    ],
    resultado: "Borrador forense editable listo para revisión profesional.",
    supervisionHumana: "Aprobación obligatoria del abogado matriculado; presentación manual en apps.csj.gov.py.",
  },
  {
    id: "flujo-7",
    numero: "07",
    titulo: "Generación y Revisión Contractual",
    objetivo: "Objetivo 4 · Redactar contratos conforme al Código Civil y Ley 6822/2021",
    moduloDestino: "redactor",
    desencadenante: "Selección de tipo contractual (servicios, locación, compraventa, NDA) o auditoría de minuta.",
    instrucciones: [
      "Adecuar cláusulas al Código Civil Paraguayo (Ley N° 1183/1985) y Código del Trabajo si corresponde.",
      "Para firma electrónica, referenciar exclusivamente la Ley N° 6822/2021 vigente.",
      "No inventar datos registrales, RUC, inmuebles ni cédulas de identidad.",
    ],
    acciones: [
      "Generación de clausulado completo con jurisdicción ordinaria de Asunción/Paraguay o arbitraje.",
      "Advertencia cuando el acto requiere escritura pública notarial.",
      "Envío a la cola de aprobación humana.",
    ],
    validaciones: [
      "Control de ausencia de referencias a la derogada Ley N° 4017/2010.",
      "Verificación de campos esenciales completos antes de exportar.",
    ],
    resultado: "Contrato borrador o informe de revisión contractual auditado.",
    supervisionHumana: "Revisión y autorización expresa del abogado antes de remitir al cliente o contraparte.",
  },
  {
    id: "flujo-8",
    numero: "08",
    titulo: "Compilación y Exportación Editable (Word y PDF)",
    objetivo: "Objetivo 8 · Exportar a .docx editable y .pdf listo para Gestión CSJ",
    moduloDestino: "aprobacion",
    desencadenante: "Aprobación explícita del documento por el abogado responsable en la cola de revisión.",
    instrucciones: [
      "Mantener formato forense limpio (tipografía formal, márgenes reglamentarios, alineación justificada).",
      "Garantizar PDF de texto seleccionable apto para carga manual en Ingresos Judiciales / Gestión CSJ.",
    ],
    acciones: [
      "Validación de firma de aprobación humana (nombre y matrícula CSJ) y registro en Audit Log.",
      "Compilación real en formato Word (.docx) mediante librería OOXML.",
      "Generación de vista de impresión/PDF forense limpia sin elementos de interfaz.",
    ],
    validaciones: [
      "Bloqueo o marca de advertencia si subsisten marcadores sin completar.",
      "Registro inmutable de usuario aprobante y fecha/hora en el historial de auditoría.",
    ],
    resultado: "Paquete documental exportado (.docx editable y PDF imprimible) listo para gestión manual del profesional.",
    supervisionHumana: "El profesional aplica su firma manuscrita o electrónica cualificada y presenta personalmente en CSJ.",
  },
];

export const NORMAS_PARAGUAY: NormaParaguaya[] = [
  {
    id: "cn-1992",
    numero: "Constitución Nacional (1992)",
    titulo: "Constitución de la República del Paraguay",
    materia: "Constitucional",
    estado: "Vigente",
    notaVigencia: "Norma suprema vigente sancionada el 20 de junio de 1992 (Enmienda 2011 sobre Art. 120).",
    fuenteNombre: "BACN Leyes Paraguayas",
    fuenteUrl: "https://www.bacn.gov.py/leyes-paraguayas",
    articulosClave: "Arts. 16 (Defensa en juicio), 17 (Derechos procesales), 47 (Igualdad), 132 (Inconstitucionalidad), 256 (Forma de los juicios).",
    fechaVerificacion: "2026-12-06",
  },
  {
    id: "ley-1183-1985",
    numero: "Ley N° 1183/1985",
    titulo: "Código Civil Paraguayo",
    materia: "Civil y Comercial",
    estado: "Modificada",
    notaVigencia: "Vigente con modificaciones parciales posteriores (ej. Ley N° 1/1992, Ley N° 388/1994, Ley N° 4593/2012, entre otras).",
    fuenteNombre: "Legislación CSJ / BACN",
    fuenteUrl: "https://www.csj.gov.py/legislacion/",
    articulosClave: "Arts. 357-420 (Hechos y actos jurídicos), 421-474 (Obligaciones), 669-736 (Contratos en general), 1833-1871 (Responsabilidad civil).",
    fechaVerificacion: "2026-12-06",
  },
  {
    id: "ley-1337-1988",
    numero: "Ley N° 1337/1988",
    titulo: "Código Procesal Civil",
    materia: "Procesal Civil",
    estado: "Modificada",
    notaVigencia: "Vigente con reformas parciales (ej. Ley N° 600/1995, Ley N° 1996/2002, Ley N° 4420/2011 y acordadas reglamentarias del expediente electrónico).",
    fuenteNombre: "Legislación CSJ",
    fuenteUrl: "https://www.csj.gov.py/legislacion/",
    articulosClave: "Arts. 133-148 (Notificaciones y plazos), 215 (Requisitos de la demanda), 235 (Contestación), 395-408 (Apelación y nulidad).",
    fechaVerificacion: "2026-12-06",
  },
  {
    id: "ley-1286-1998",
    numero: "Ley N° 1286/1998",
    titulo: "Código Procesal Penal",
    materia: "Procesal Penal",
    estado: "Modificada",
    notaVigencia: "Vigente con modificaciones posteriores (ej. Ley N° 2341/2003, Ley N° 4431/2011, Ley N° 5810/2017).",
    fuenteNombre: "BACN Leyes Paraguayas",
    fuenteUrl: "https://www.bacn.gov.py/leyes-paraguayas",
    articulosClave: "Arts. 129-135 (Plazos en el procedimiento penal), 165-171 (Nulidades), 449-476 (Recursos de reposición, apelación y casación).",
    fechaVerificacion: "2026-12-06",
  },
  {
    id: "ley-1160-1997",
    numero: "Ley N° 1160/1997",
    titulo: "Código Penal de la República del Paraguay",
    materia: "Penal",
    estado: "Modificada",
    notaVigencia: "Vigente con reforma integral parcial por Ley N° 3440/2008 y leyes especiales posteriores.",
    fuenteNombre: "Legislación CSJ",
    fuenteUrl: "https://www.csj.gov.py/legislacion/",
    articulosClave: "Arts. 1-24 (Principios y hecho punible), 187-193 (Estafa y lesión de confianza).",
    fechaVerificacion: "2026-12-06",
  },
  {
    id: "ley-213-1993",
    numero: "Ley N° 213/1993",
    titulo: "Código del Trabajo",
    materia: "Laboral",
    estado: "Modificada",
    notaVigencia: "Vigente con modificaciones (ej. Ley N° 496/1995 y normativa laboral complementaria).",
    fuenteNombre: "BACN Leyes Paraguayas",
    fuenteUrl: "https://www.bacn.gov.py/leyes-paraguayas",
    articulosClave: "Arts. 17-46 (Contrato individual de trabajo), 78-99 (Terminación y despido injustificado), 399-406 (Prescripción).",
    fechaVerificacion: "2026-12-06",
  },
  {
    id: "ley-6822-2021",
    numero: "Ley N° 6822/2021",
    titulo: "De los Servicios de Confianza para las Transacciones Electrónicas, del Documento Electrónico y los Documentos Transmisibles Electrónicos",
    materia: "Derecho Digital / Contractual",
    estado: "Vigente",
    notaVigencia: "Vigente. Sustituyó íntegramente el régimen anterior y derogó expresamente las Leyes N° 4017/2010 y N° 4610/2012.",
    fuenteNombre: "BACN Leyes Paraguayas",
    fuenteUrl: "https://www.bacn.gov.py/leyes-paraguayas",
    articulosClave: "Regula firma electrónica, firma electrónica cualificada, sello de tiempo y validez probatoria del documento electrónico.",
    fechaVerificacion: "2026-12-06",
  },
  {
    id: "ley-4017-2010",
    numero: "Ley N° 4017/2010",
    titulo: "De Validez Jurídica de la Firma Electrónica, la Firma Digital, los Mensajes de Datos y el Expediente Electrónico",
    materia: "Derecho Digital",
    estado: "Derogada",
    notaVigencia: "DEROGADA expresamente por la Ley N° 6822/2021. No utilizar como fundamento vigente en escritos o contratos nuevos.",
    fuenteNombre: "Legislación CSJ",
    fuenteUrl: "https://www.csj.gov.py/legislacion/",
    articulosClave: "Referencia histórica únicamente; sustituida por Ley N° 6822/2021.",
    fechaVerificacion: "2026-12-06",
  },
  {
    id: "ley-4610-2012",
    numero: "Ley N° 4610/2012",
    titulo: "Que modifica y amplía la Ley N° 4017/2010",
    materia: "Derecho Digital",
    estado: "Derogada",
    notaVigencia: "DEROGADA por la Ley N° 6822/2021. Reemplazada por el régimen actual de servicios de confianza.",
    fuenteNombre: "Legislación CSJ",
    fuenteUrl: "https://www.csj.gov.py/legislacion/",
    articulosClave: "Referencia histórica únicamente.",
    fechaVerificacion: "2026-12-06",
  },
  {
    id: "acordada-1107-2016",
    numero: "Acordada CSJ N° 1107/2016",
    titulo: "Reglamento de Tramitación Electrónica del Poder Judicial",
    materia: "Gestión Judicial Electrónica",
    estado: "Vigente",
    notaVigencia: "Vigente y complementada por acordadas de ampliación del Trámite Judicial Electrónico. Establece carácter personal e intransferible de credenciales.",
    fuenteNombre: "Corte Suprema de Justicia",
    fuenteUrl: "https://www.csj.gov.py/legislacion/",
    articulosClave: "Uso personal de usuario/contraseña en Gestión CSJ, notificaciones electrónicas y presentación de escritos digitales.",
    fechaVerificacion: "2026-12-06",
  },
  {
    id: "ley-1680-2001",
    numero: "Ley N° 1680/2001",
    titulo: "Código de la Niñez y la Adolescencia",
    materia: "Niñez y Adolescencia",
    estado: "Modificada",
    notaVigencia: "Vigente con modificaciones posteriores (ej. Ley N° 6486/2020 de cuidados alternativos y adopción).",
    fuenteNombre: "BACN Leyes Paraguayas",
    fuenteUrl: "https://www.bacn.gov.py/leyes-paraguayas",
    articulosClave: "Arts. 3 (Interés superior), 167-189 (Procedimiento en la jurisdicción especializada).",
    fechaVerificacion: "2026-12-06",
  },
];

export const JURISPRUDENCIA_ORIENTATIVA: JurisprudenciaItem[] = [
  {
    id: "jur-1",
    resolucion: "Portal Oficial de Sumarios IIJ-CSJ (Base 1995–Actualidad)",
    sala: "Sala Constitucional",
    fecha: "Verificación en línea",
    accion: "Acción de Inconstitucionalidad / Arbitrariedad de Sentencias",
    normaReferencia: "Art. 256 Constitución Nacional · Ley N° 609/1995",
    criterio:
      "La Sala Constitucional exige fundamentación suficiente y congruencia en las resoluciones judiciales; corresponde consultar el número exacto de A. y S. directamente en el buscador oficial del IIJ antes de citarlo en juicio.",
    fuenteUrl: "https://www.csj.gov.py/jurisprudencia/",
  },
  {
    id: "jur-2",
    resolucion: "Portal Oficial de Sumarios IIJ-CSJ",
    sala: "Sala Civil y Comercial",
    fecha: "Verificación en línea",
    accion: "Recurso de Apelación y Nulidad / Obligaciones y Contratos",
    normaReferencia: "Ley N° 1183/1985 (Código Civil) · Ley N° 1337/1988 (CPC)",
    criterio:
      "La expresión de agravios debe contener una crítica concreta y razonada de las partes del fallo consideradas erróneas, evitando meras disconformidades genéricas (Art. 419 CPC). Verificar precedentes concretos por año y materia en CSJ.",
    fuenteUrl: "https://www.csj.gov.py/jurisprudencia/",
  },
  {
    id: "jur-3",
    resolucion: "Portal Oficial de Sumarios IIJ-CSJ",
    sala: "Sala Penal",
    fecha: "Verificación en línea",
    accion: "Recurso Extraordinario de Casación",
    normaReferencia: "Arts. 477-480 Ley N° 1286/1998 (CPP)",
    criterio:
      "La admisibilidad formal del recurso extraordinario de casación requiere la invocación precisa de alguno de los motivos taxativos del Art. 478 del CPP y la demostración del agravio en la sentencia impugnada.",
    fuenteUrl: "https://www.csj.gov.py/jurisprudencia/",
  },
];

export const FUENTES_OFICIALES: FuenteOficial[] = [
  {
    id: "bacn",
    nombre: "BACN — Leyes Paraguayas",
    categoria: "Legislación",
    url: "https://www.bacn.gov.py/leyes-paraguayas",
    acceso: "Público",
    descripcion: "Biblioteca y Archivo Central del Congreso Nacional. Repositorio oficial de textos completos de leyes sancionadas y promulgadas.",
    reglaIntegracion: "Consulta directa y verificación documental en Flujos 1 y 3.",
  },
  {
    id: "csj-legislacion",
    nombre: "Legislación CSJ (IIJ)",
    categoria: "Legislación",
    url: "https://www.csj.gov.py/legislacion/",
    acceso: "Público",
    descripcion: "Base jurídica administrada por el Instituto de Investigaciones Jurídicas de la CSJ con análisis de vigencia, modificaciones y derogaciones.",
    reglaIntegracion: "Fuente prioritaria para confirmar estado Vigente / Modificada / Derogada.",
  },
  {
    id: "csj-jurisprudencia",
    nombre: "Jurisprudencia CSJ",
    categoria: "Jurisprudencia",
    url: "https://www.csj.gov.py/jurisprudencia/",
    acceso: "Público",
    descripcion: "Sistema de Información de la Jurisprudencia del Poder Judicial con fallos sumarizados e indizados desde 1995.",
    reglaIntegracion: "Búsqueda manual asistida y verificación obligatoria de A. y S. / A.I. antes de citar.",
  },
  {
    id: "pj",
    nombre: "Poder Judicial del Paraguay",
    categoria: "Institucional",
    url: "https://www.pj.gov.py/",
    acceso: "Público",
    descripcion: "Portal principal del Poder Judicial con Acordadas, circulares, suspensiones de plazos y comunicados oficiales.",
    reglaIntegracion: "Monitoreo de asuetos, ferias judiciales y acordadas procesales en Flujos 3 y 5.",
  },
  {
    id: "csj-portal",
    nombre: "Portal CSJ",
    categoria: "Institucional",
    url: "https://www.csj.gov.py/portal",
    acceso: "Público",
    descripcion: "Portal institucional de servicios de la Corte Suprema de Justicia de la República del Paraguay.",
    reglaIntegracion: "Acceso referencial a servicios y resoluciones administrativas de la CSJ.",
  },
  {
    id: "csj-gestion",
    nombre: "Gestión Jurisdiccional CSJ",
    categoria: "Gestión Judicial",
    url: "https://www.csj.gov.py/gestion/",
    acceso: "Autenticado CSJ",
    descripcion: "Plataforma del Trámite Judicial Electrónico (Acordada N° 1107/2016). Requiere credenciales personales e intransferibles.",
    reglaIntegracion: "Solo ingesta asistida y descarga de paquetes preparados; prohibido scraping o presentación autónoma.",
  },
  {
    id: "apps-login",
    nombre: "Acceso Auxiliares CSJ",
    categoria: "Gestión Judicial",
    url: "https://apps.csj.gov.py/login",
    acceso: "Autenticado CSJ",
    descripcion: "Inicio de sesión oficial para abogados, procuradores y auxiliares de justicia habilitados en el expediente electrónico.",
    reglaIntegracion: "Ejecución exclusivamente humana con la credencial personal del profesional.",
  },
  {
    id: "apps-ingresos",
    nombre: "Ingresos Judiciales CSJ",
    categoria: "Gestión Judicial",
    url: "https://apps.csj.gov.py/ingresos-judiciales",
    acceso: "Autenticado CSJ",
    descripcion: "Sistema de liquidación y pago de tasas judiciales e ingresos administrativos del Poder Judicial.",
    reglaIntegracion: "Cálculo preparatorio en LexIA; liquidación y pago ejecutado manualmente por el profesional.",
  },
];

export const INITIAL_EXPEDIENTES: ExpedienteItem[] = [
  {
    id: "exp-1",
    numeroExpediente: "412/2026",
    caratula: "Administradora del Sur S.A. c/ Constructora Guaraní S.R.L. s/ Cumplimiento de Contrato",
    fuero: "Civil y Comercial",
    juzgado: "Juzgado de Primera Instancia en lo Civil y Comercial del 4° Turno — Capital",
    estadoProcesal: "Traslado de demanda corrido",
    ultimaActuacion: "Cédula de notificación electrónica recibida",
    partes: "Actora: Administradora del Sur S.A. | Demandada: Constructora Guaraní S.R.L.",
    notasConfidenciales: "Registro interno del estudio. Verificar anexos contractuales y recibos de pago antes de contestar.",
  },
  {
    id: "exp-2",
    numeroExpediente: "189/2026",
    caratula: "Benítez, Carlos c/ Logística Central S.A. s/ Cobro de Guaraníes por Despido Injustificado",
    fuero: "Laboral",
    juzgado: "Juzgado de Primera Instancia en lo Laboral del 2° Turno — Capital",
    estadoProcesal: "Periodo probatorio abierto",
    ultimaActuacion: "Providencia de apertura de causa a prueba",
    partes: "Actor: Carlos Benítez | Demandada: Logística Central S.A.",
    notasConfidenciales: "Controlar liquidación laboral conforme Ley N° 213/1993 y recibos de IPS.",
  },
];

export const INITIAL_VENCIMIENTOS: VencimientoItem[] = [
  {
    id: "ven-1",
    expedienteId: "exp-1",
    caratula: "Administradora del Sur S.A. c/ Constructora Guaraní S.R.L.",
    actuacion: "Contestación de Demanda Ordinaria (Art. 235 CPC)",
    fuero: "Civil y Comercial",
    fechaNotificacion: "2026-12-01",
    plazoDias: 18,
    tipoDias: "Hábiles",
    fechaVencimiento: "2026-12-29",
    estadoConfirmacion: "Pendiente de Confirmación",
    baseLegal: "Art. 235 Ley N° 1337/1988 (18 días hábiles en juicio ordinario)",
  },
];

export const INITIAL_BORRADORES: BorradorDocumento[] = [
  {
    id: "bor-1",
    titulo: "Borrador de Contestación de Demanda — Exp. 412/2026",
    tipo: "Contestación de Demanda",
    fuero: "Civil y Comercial",
    expedienteRef: "412/2026",
    estado: "Borrador para Revisión",
    creadoEn: "2026-12-06 10:15",
    normasCitadas: ["Ley N° 1183/1985 (Código Civil)", "Ley N° 1337/1988 (CPC)"],
    contenido: `OBJETO: CONTESTAR DEMANDA ORDINARIA Y OPONER DEFENSAS.-

SEÑOR/A JUEZ/A DE PRIMERA INSTANCIA EN LO CIVIL Y COMERCIAL DEL CUARTO TURNO DE LA CAPITAL:

[COMPLETAR POR EL PROFESIONAL: Nombre completo del abogado patrocinante o procurador], abogado/a con Matrícula C.S.J. N° [COMPLETAR POR EL PROFESIONAL: N° de Matrícula], constituyendo domicilio procesal en [COMPLETAR POR EL PROFESIONAL: Domicilio procesal y usuario electrónico en Gestión CSJ], en nombre y representación de CONSTRUCTORA GUARANÍ S.R.L., conforme Poder General/Especial que acompaño, en los autos caratulados: "ADMINISTRADORA DEL SUR S.A. c/ CONSTRUCTORA GUARANÍ S.R.L. s/ CUMPLIMIENTO DE CONTRATO" (Exp. N° 412/2026), a V.S. respetuosamente digo:

I. OBJETO
Que, dentro del plazo legal previsto en el artículo 235 del Código Procesal Civil (Ley N° 1337/1988), vengo a contestar en tiempo y forma la demanda ordinaria promovida, solicitando su oportuno rechazo con expresa imposición de costas a la parte actora, en mérito a las consideraciones de hecho y de derecho que paso a exponer.

II. NEGATIVA GENERAL Y PARTICULAR DE LOS HECHOS
Por imperativo procesal del artículo 235 inc. a) del Código Procesal Civil, niego todos y cada uno de los hechos expuestos en el escrito inicial que no sean objeto de expreso reconocimiento en la presente contestación.
[COMPLETAR POR EL PROFESIONAL: Detallar los hechos reales acreditados con recibos, actas de entrega o notas cursadas entre las partes].

III. DERECHO
Fundo la presente defensa en las disposiciones del Código Civil Paraguayo (Ley N° 1183/1985), en especial lo relativo a los efectos de los contratos y la mora del acreedor/deudor, así como en los artículos 235 y concordantes del Código Procesal Civil (Ley N° 1337/1988).

IV. OFRECIMIENTO DE PRUEBAS
1. Documental: [COMPLETAR POR EL PROFESIONAL: Individualizar cada documento acompañado en copia/original].
2. Instrumental y demás medios probatorios pertinentes en la etapa procesal oportuna.

V. PETITORIO
Por lo expuesto, a V.S. respetuosamente solicito:
1. Tenerme por presentado en el carácter invocado y por constituido el domicilio procesal indicado.
2. Tener por contestada en tiempo y forma la demanda ordinaria incoada.
3. Oportunamente, previo los trámites de rigor, dictar Sentencia Definitiva rechazando la demanda en todas sus partes, con costas.

PROVEER DE CONFORMIDAD Y SERÁ JUSTICIA.`,
  },
];

export const PLANTILLAS_FORENSES: Record<
  string,
  {
    fuero: string;
    normasSugeridas: string[];
    construirPlantilla: (params: {
      caratula: string;
      juzgado: string;
      partes: string;
      hechos: string;
      petitorio: string;
      normas: string[];
    }) => string;
  }
> = {
  "Demanda Ordinaria Civil": {
    fuero: "Civil y Comercial",
    normasSugeridas: ["Ley N° 1337/1988 (Código Procesal Civil)", "Ley N° 1183/1985 (Código Civil)"],
    construirPlantilla: ({ caratula, juzgado, partes, hechos, petitorio, normas }) => `OBJETO: PROMOVER DEMANDA ORDINARIA.-

SEÑOR/A JUEZ/A DE PRIMERA INSTANCIA EN LO CIVIL Y COMERCIAL (${juzgado || "[COMPLETAR POR EL PROFESIONAL: Turno y Circunscripción]"}):

[COMPLETAR POR EL PROFESIONAL: Nombre completo del abogado/a], con Matrícula C.S.J. N° [COMPLETAR POR EL PROFESIONAL: N° de Matrícula], constituyendo domicilio procesal en [COMPLETAR POR EL PROFESIONAL: Dirección y domicilio electrónico], en representación de ${partes || "[COMPLETAR POR EL PROFESIONAL: Nombre/Razón Social, C.I./RUC y domicilio real de la parte actora]"}, ante V.S. respetuosamente me presento y digo:

I. OBJETO
Que vengo por el presente escrito a promover formal demanda ordinaria sobre ${caratula || "[COMPLETAR POR EL PROFESIONAL: Objeto de la acción]"}, contra [COMPLETAR POR EL PROFESIONAL: Datos completos y domicilio real de la parte demandada], conforme a los hechos y fundamentos de derecho que seguidamente expongo.

II. HECHOS
${hechos || "[COMPLETAR POR EL PROFESIONAL: Relación cronológica y circunstanciada de los hechos verificados]."}

III. DERECHO
Fundo la presente demanda en las disposiciones legales vigentes aplicables al caso: ${normas.length ? normas.join(", ") : "Art. 215 y concordantes del Código Procesal Civil (Ley N° 1337/1988) y normas pertinentes del Código Civil Paraguayo (Ley N° 1183/1985)"}.

IV. PRUEBAS
Acompaño las documentales que hacen al derecho invocado y ofrezco los demás medios probatorios pertinentes en su oportunidad procesal:
[COMPLETAR POR EL PROFESIONAL: Enumerar documentos adjuntos y liquidación de tasa judicial en Ingresos Judiciales CSJ].

V. PETITORIO
Por tanto, a V.S. respetuosamente solicito:
1. Tenerme por presentado en el carácter invocado y por constituido el domicilio procesal.
2. Tener por promovida la presente demanda ordinaria y correr traslado a la parte demandada por el término de ley (Art. 222 CPC).
3. ${petitorio || "Oportunamente, dictar Sentencia Definitiva haciendo lugar íntegramente a la demanda, con expresa imposición de costas."}

PROVEER DE CONFORMIDAD Y SERÁ JUSTICIA.`,
  },
  "Contestación de Demanda": {
    fuero: "Civil y Comercial",
    normasSugeridas: ["Ley N° 1337/1988 (Código Procesal Civil)", "Ley N° 1183/1985 (Código Civil)"],
    construirPlantilla: ({ caratula, juzgado, partes, hechos, petitorio, normas }) => `OBJETO: CONTESTAR DEMANDA.-

SEÑOR/A JUEZ/A (${juzgado || "[COMPLETAR POR EL PROFESIONAL: Juzgado y Turno]"}):

[COMPLETAR POR EL PROFESIONAL: Nombre del abogado/a, Matrícula C.S.J. N° ...], constituyendo domicilio procesal en [COMPLETAR POR EL PROFESIONAL: Domicilio], en representación de ${partes || "[COMPLETAR POR EL PROFESIONAL: Parte demandada]"}, en los autos caratulados "${caratula || "[COMPLETAR POR EL PROFESIONAL: Carátula y N° de Expediente]"}", a V.S. respetuosamente digo:

I. OBJETO
Que en tiempo oportuno vengo a contestar la demanda incoada, solicitando su rechazo con costas.

II. HECHOS Y CONTESTACIÓN CIRCUNSTANCIADA
Niego categóricamente los hechos alegados por la actora que no resulten expresamente admitidos. En cuanto a la realidad de lo acontecido:
${hechos || "[COMPLETAR POR EL PROFESIONAL: Exposición fáctica verificada]."}

III. DERECHO
Resultan aplicables: ${normas.length ? normas.join(", ") : "Art. 235 y concordantes de la Ley N° 1337/1988 (CPC) y Código Civil (Ley N° 1183/1985)"}.

IV. PETITORIO
${petitorio || "Tener por contestada la demanda en tiempo y forma, y oportunamente rechazar la acción promovida, con costas."}

PROVEER DE CONFORMIDAD Y SERÁ JUSTICIA.`,
  },
  "Recurso de Apelación (Expresión de Agravios)": {
    fuero: "Civil y Comercial",
    normasSugeridas: ["Ley N° 1337/1988 (Arts. 395-425 CPC)", "Constitución Nacional (Art. 256)"],
    construirPlantilla: ({ caratula, juzgado, partes, hechos, petitorio, normas }) => `OBJETO: EXPRESAR AGRAVIOS.-

EXCMA. CÁMARA DE APELACIÓN (${juzgado || "[COMPLETAR POR EL PROFESIONAL: Sala y Fuero]"}):

[COMPLETAR POR EL PROFESIONAL: Nombre del abogado/a, Matrícula C.S.J. N° ...], por la representación acreditada de ${partes || "[COMPLETAR POR EL PROFESIONAL: Parte apelante]"}, en los autos caratulados "${caratula || "[COMPLETAR POR EL PROFESIONAL: Carátula y Expediente]"}", a V.E. respetuosamente digo:

I. OBJETO
Que, habiendo sido concedido el recurso de apelación interpuesto contra la resolución individualizada en autos, vengo en término hábil a expresar agravios solicitando la revocación del decisorio recurrido.

II. ANTECEDENTES Y AGRAVIOS CONCRETOS
${hechos || "[COMPLETAR POR EL PROFESIONAL: Indicar número y fecha exacta de la S.D. o A.I. apelado y crítica concreta y razonada de cada error jurídico o fáctico]."}

III. FUNDAMENTACIÓN NORMATIVA
Sustento los agravios expuestos en: ${normas.length ? normas.join(", ") : "Arts. 395, 419 y concordantes del Código Procesal Civil (Ley N° 1337/1988) y Art. 256 de la Constitución Nacional"}.

IV. PETITORIO
Por lo expuesto, a V.E. solicito:
1. Tener por expresados los agravios en tiempo y forma.
2. ${petitorio || "Previo traslado de ley, revocar la resolución apelada en cuanto fue materia de agravios, con costas."}

SERÁ JUSTICIA.`,
  },
  "Dictamen Jurídico": {
    fuero: "Consultivo / Corporativo",
    normasSugeridas: ["Constitución Nacional (1992)", "Ley N° 1183/1985 (Código Civil)", "Ley N° 6822/2021"],
    construirPlantilla: ({ caratula, juzgado, partes, hechos, petitorio, normas }) => `DICTAMEN JURÍDICO

Asunto: ${caratula || "[COMPLETAR POR EL PROFESIONAL: Materia objeto de consulta]"}
Requirente: ${partes || "[COMPLETAR POR EL PROFESIONAL: Cliente o Dirección solicitante]"}
Referencia / Ámbito: ${juzgado || "República del Paraguay"}
Fecha: ${new Date().toISOString().slice(0, 10)}

1. ANTECEDENTES CONSULTADOS
${hechos || "[COMPLETAR POR EL PROFESIONAL: Documentación y hechos remitidos para análisis]."}

2. MARCO NORMATIVO PARAGUAYO VERIFICADO
${normas.length ? normas.join("; ") : "Legislación vigente verificada en BACN (bacn.gov.py) y Legislación CSJ (csj.gov.py/legislacion/)."}

3. ANÁLISIS JURÍDICO Y RIESGOS IDENTIFICADOS
[COMPLETAR POR EL PROFESIONAL: Desarrollar ponderación jurídica basada exclusivamente en la documentación verificada y normas vigentes].

4. CONCLUSIÓN Y RECOMENDACIONES OPERATIVAS
${petitorio || "Se recomienda documentar los respaldos contractuales y verificar la vigencia normativa previa a cualquier actuación."}

---
Documento sujeto a revisión y firma del profesional responsable.`,
  },
  "Contrato de Prestación de Servicios": {
    fuero: "Civil y Comercial",
    normasSugeridas: ["Ley N° 1183/1985 (Código Civil, Arts. 845 y ss.)", "Ley N° 6822/2021 (Servicios de Confianza)"],
    construirPlantilla: ({ caratula, partes, hechos, petitorio, normas }) => `CONTRATO DE PRESTACIÓN DE SERVICIOS PROFESIONALES

En la ciudad de Asunción, República del Paraguay, a los [COMPLETAR POR EL PROFESIONAL: día, mes y año], entre ${partes || "[COMPLETAR POR EL PROFESIONAL: EL COMITENTE (Nombre/Razón Social, RUC/C.I., domicilio) y EL PRESTADOR (Nombre/Razón Social, RUC/C.I., domicilio)]"}, convienen celebrar el presente Contrato de Prestación de Servicios, sujeto a las siguientes cláusulas:

PRIMERA (OBJETO): ${caratula || "El Prestador se obliga a ejecutar en favor del Comitente los servicios profesionales detallados a continuación"}:
${hechos || "[COMPLETAR POR EL PROFESIONAL: Alcance técnico específico, entregables y cronograma]."}

SEGUNDA (NATURALEZA AUTÓNOMA): Las partes dejan constancia expresa de que la presente relación se rige por las disposiciones del Código Civil Paraguayo (Ley N° 1183/1985) sobre locación de servicios, sin que exista relación de dependencia laboral bajo la Ley N° 213/1993.

TERCERA (HONORARIOS Y FORMA DE PAGO): [COMPLETAR POR EL PROFESIONAL: Monto en Guaraníes o moneda pactada, IVA incluido, calendario de facturación y cuenta bancaria].

CUARTA (CONFIDENCIALIDAD Y PROTECCIÓN DE INFORMACIÓN): El Prestador mantendrá estricta reserva sobre toda documentación e información a la que acceda durante la ejecución del contrato.

QUINTA (FIRMA Y DOCUMENTO ELECTRÓNICO): En caso de suscripción por medios electrónicos, las partes se sujetan a lo dispuesto en la Ley N° 6822/2021 de Servicios de Confianza para las Transacciones Electrónicas de la República del Paraguay.

SEXTA (MARCO LEGAL Y JURISDICCIÓN): Normativa aplicable: ${normas.length ? normas.join(", ") : "Ley N° 1183/1985 (Código Civil Paraguayo)"}. Para toda controversia, las partes se someten a la jurisdicción de los Juzgados y Tribunales ordinarios de la Capital, República del Paraguay, ${petitorio || "constituyendo domicilios especiales en los denunciados en el encabezamiento"}.

En prueba de conformidad, suscriben las partes dos ejemplares de un mismo tenor y a un solo efecto.`,
  },
};

export const FERIADOS_PARAGUAY_FIJOS = [
  "01-01", // Año Nuevo
  "03-01", // Día de los Héroes
  "05-01", // Día del Trabajador
  "05-14", // Independencia Nacional
  "05-15", // Independencia Nacional
  "06-12", // Paz del Chaco
  "08-15", // Fundación de Asunción
  "09-29", // Victoria de Boquerón
  "12-08", // Virgen de Caacupé
  "12-25", // Navidad
];
