export interface SuiteProduct {
  slug: 'app' | 'nexus' | 'lab' | 'ipacks' | 'remote';
  category: 'suite' | 'app';
  name: string;
  tagline: string;
  badge: string;
  iconSrc: string;
  accentColor: string;
  summary: string;
  primaryUrl: string;
  primaryUrlLabel: string;
  secondaryUrl?: string;
  secondaryUrlLabel?: string;
  highlights: { title: string; description: string }[];
  modules: { code: string; name: string; detail: string }[];
  workflow: string[];
}

export const SUITE_PRODUCTS: SuiteProduct[] = [
  {
    slug: 'app',
    category: 'suite',
    name: 'TopMedica App',
    tagline: 'Operación clínica integral, cardiología, imágenes y telemedicina',
    badge: 'Suite Principal',
    iconSrc: '/icon-cardio.svg',
    accentColor: 'blue',
    summary:
      'Plataforma clínica multi-tenant y multi-sede que unifica admisiones, agenda, historia clínica, resultados asistidos por IA y facturación RIPS bajo una sola arquitectura.',
    primaryUrl: 'https://topmedica.co/login',
    primaryUrlLabel: 'Ingresar a TopMedica App',
    secondaryUrl: 'https://topmedica.co/topmedica',
    secondaryUrlLabel: 'Ver arquitectura pública',
    highlights: [
      {
        title: '4 Motores Integrados',
        description: 'Connect, CardioBrain IA, Imaging (DICOM/PACS) y Telemedicine operando sobre la misma ficha clínica.',
      },
      {
        title: 'Multi-Tenant y Multi-Sede',
        description: 'Aislamiento estricto por institución y sede física con control RBAC/ABAC granular.',
      },
      {
        title: 'Normativa Colombia (RIPS / DIAN)',
        description: 'Validación nativa de códigos CUPS, CIE-10, facturación electrónica y trazabilidad clínica.',
      },
    ],
    modules: [
      { code: '01', name: 'Connect', detail: 'Orquestación de aplicaciones conectadas, puentes locales y dispositivos biomédicos.' },
      { code: '02', name: 'CardioBrain IA', detail: 'Asistencia clínica determinística e IA para informes de ecocardiografía y cardiología.' },
      { code: '03', name: 'Imaging (PACS)', detail: 'Worklist MWL, recepción de estudios DICOM, visor clínico y conciliación automática.' },
      { code: '04', name: 'Telemedicine', detail: 'Teleconsulta, segunda lectura especializada y entrega segura de resultados al paciente.' },
    ],
    workflow: [
      'Admisión del paciente con validación de derechos y sede.',
      'Ejecución clínica o envío automático de orden al equipo biomédico.',
      'Lectura médica asistida, firma digital y publicación de resultados.',
    ],
  },
  {
    slug: 'nexus',
    category: 'suite',
    name: 'TopMedica Nexus',
    tagline: 'Motor transversal de autorizaciones, auditoría anti-glosas y consulta B2B',
    badge: 'Suite B2B & Auditoría',
    iconSrc: '/icon-nexus.svg',
    accentColor: 'sky',
    summary:
      'Compuerta inteligente que valida órdenes médicas, derechos, autorizaciones y reglas de negocio antes de liberar procedimientos, evitando glosas y reprocesos.',
    primaryUrl: 'https://topmedica.co/nexus',
    primaryUrlLabel: 'Abrir TopMedica Nexus',
    highlights: [
      {
        title: 'Auditoría Transversal Pre-Servicio',
        description: 'Verifica requisitos documentales, autorizaciones y reglas de contrato antes de pasar a Worklist o atención.',
      },
      {
        title: 'Evaluador y Gateway Externo',
        description: 'Conecta aseguradores, IPS y prestadores externos mediante APIs y reglas determinísticas.',
      },
      {
        title: 'Trazabilidad Anti-Glosas',
        description: 'Registro inmutable de cada verificación, checklist aprobado y evidencia adjunta.',
      },
    ],
    modules: [
      { code: '01', name: 'Autorizaciones', detail: 'Checklist obligatorio y validación de vigencias antes de ejecutar estudios.' },
      { code: '02', name: 'Evaluador B2B', detail: 'Motor de reglas contractuales, tarifas y elegibilidad en tiempo real.' },
      { code: '03', name: 'Data Hub & Monitor', detail: 'Monitoreo de transacciones, colas de sincronización e integridad operacional.' },
    ],
    workflow: [
      'Recepción de solicitud o admisión clínica.',
      'Evaluación automática de cobertura, anexos y autorización.',
      'Liberación auditada hacia Worklist, Lab o facturación.',
    ],
  },
  {
    slug: 'lab',
    category: 'suite',
    name: 'TopMedica Lab',
    tagline: 'Gestión integral de laboratorio clínico, órdenes y resultados',
    badge: 'Suite Diagnóstica',
    iconSrc: '/icon-ai.svg',
    accentColor: 'amber',
    summary:
      'Módulo especializado para recepción de muestras, procesamiento de órdenes de laboratorio clínico, validación bioquímica y entrega digital de reportes.',
    primaryUrl: 'https://topmedica.co/lab',
    primaryUrlLabel: 'Abrir TopMedica Lab',
    highlights: [
      {
        title: 'Flujo de Muestras y Órdenes',
        description: 'Control completo desde la toma de muestra hasta la validación final por profesional.',
      },
      {
        title: 'Resultados Estructurados',
        description: 'Rangos de referencia por edad/sexo, alertas críticas y firma electrónica.',
      },
      {
        title: 'Integración con Historia Clínica',
        description: 'Los resultados quedan disponibles al instante para el médico tratante y el portal del paciente.',
      },
    ],
    modules: [
      { code: '01', name: 'Recepción y Etiquetado', detail: 'Ingreso rápido de órdenes y trazabilidad por código único.' },
      { code: '02', name: 'Procesamiento y Validación', detail: 'Revisión técnica y médica con historial comparativo.' },
      { code: '03', name: 'Portal de Entrega', detail: 'Descarga segura de PDF firmado y notificación automática.' },
    ],
    workflow: [
      'Registro de orden y toma de muestra en sede.',
      'Procesamiento analítico y control de calidad.',
      'Validación profesional y publicación inmediata.',
    ],
  },
  {
    slug: 'ipacks',
    category: 'app',
    name: 'TopMedica iPacks',
    tagline: 'Gateway DICOM local para Windows con Worklist MWL y respaldo sin internet',
    badge: 'App Windows (.exe)',
    iconSrc: '/icon-ipacks.svg',
    accentColor: 'indigo',
    summary:
      'Aplicación instalable en Windows que conecta ecógrafos y equipos biomédicos en red local (LAN) con TopMedica Cloud mediante token seguro IPK1 y puerta dedicada.',
    primaryUrl: 'https://github.com/felimaker/TopMedica/releases/tag/ipacks-v1.2.0',
    primaryUrlLabel: 'Descargar iPacks v1.2.0 (.exe)',
    secondaryUrl: 'https://topmedica.co/soporte/ipacks',
    secondaryUrlLabel: 'Guía de configuración',
    highlights: [
      {
        title: 'Cero Digitación (Worklist MWL)',
        description: 'Envía al ecógrafo los pacientes autorizados por Nexus para evitar errores de tipeo.',
      },
      {
        title: 'Mapa de Conexión en Vivo',
        description: 'Esquema visual en tiempo real con líneas verdes y rojas entre Ecógrafo, Puerta iPacks y TopMedica Web.',
      },
      {
        title: 'Continuidad sin Internet (SQLite WAL)',
        description: 'Si falla internet en la sede, custodia los estudios localmente y los sincroniza al reconectar.',
      },
    ],
    modules: [
      { code: '01', name: 'Enlace /ipack/token', detail: 'Vinculación guiada de empresa, sede, puerta y equipo médico con SN obligatorio.' },
      { code: '02', name: 'Monitor System Tray', detail: 'Control rápido en la esquina inferior derecha de Windows para activar o pausar.' },
      { code: '03', name: 'Seguridad DPAPI', detail: 'Credenciales cifradas por usuario de Windows y expiración automática de tokens.' },
    ],
    workflow: [
      'Instala TopMedica-iPacks-Setup.exe en el PC conectado al ecógrafo.',
      'Genera tu token IPK1 en topmedica.co/ipack/token y pégalo en la app.',
      'Verifica las líneas verdes en la pestaña Conexión y opera sin digitación manual.',
    ],
  },
  {
    slug: 'remote',
    category: 'app',
    name: 'TopMedica Remote',
    tagline: 'Operación remota, monitoreo de sedes y conectividad clínica distribuida',
    badge: 'App Operación Remota',
    iconSrc: '/icon-plugin.svg',
    accentColor: 'violet',
    summary:
      'Plataforma de operación y gestión remota para coordinar sedes, supervisar servicios conectados en campo y habilitar atención médica distribuida en Colombia.',
    primaryUrl: 'https://topmedica.com.co',
    primaryUrlLabel: 'Ir a TopMedica Remote',
    highlights: [
      {
        title: 'Supervisión Multi-Sede',
        description: 'Visibilidad centralizada del estado operativo de cada sede y punto de atención remoto.',
      },
      {
        title: 'Conectividad Segura',
        description: 'Acceso controlado por tenant y rol sin exponer infraestructura interna de la clínica.',
      },
      {
        title: 'Operación Colombia',
        description: 'Desplegado en topmedica.com.co para coordinación asistencial y soporte en tiempo real.',
      },
    ],
    modules: [
      { code: '01', name: 'Consola de Sedes', detail: 'Estado en línea de estaciones, enlaces y disponibilidad operativa.' },
      { code: '02', name: 'Gestión Remota', detail: 'Coordinación de flujos clínicos y soporte técnico centralizado.' },
      { code: '03', name: 'Trazabilidad', detail: 'Bitácora de eventos y auditoría de conexiones por institución.' },
    ],
    workflow: [
      'Vinculación de la sede operativa al tenant institucional.',
      'Monitoreo continuo de disponibilidad y servicios conectados.',
      'Gestión remota segura desde cualquier estación autorizada.',
    ],
  },
];

export const ECOSYSTEM_DOMAINS = [
  { domain: 'topmedica.app', role: 'Suite Completa (App · Nexus · Lab · iPacks · Remote)', icon: '/favicon.svg' },
  { domain: 'topmedica.co', role: 'Portal Principal, Clínico y Enlace /ipack/token', icon: '/icon-cardio.svg' },
  { domain: 'topmedica.com.co', role: 'Operador Colombia · TopMedica Remote', icon: '/icon-colombia.svg' },
  { domain: 'topmedica.us', role: 'Versión Internacional (English)', icon: '/icon-usa.svg' },
];
