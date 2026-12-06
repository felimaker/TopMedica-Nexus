import { useEffect, useRef, useState } from 'react';
import { Info, X } from 'lucide-react';

export interface InfoTipProps {
  title: string;
  description: string;
  tips?: string[];
  align?: 'left' | 'right';
  size?: 'sm' | 'md';
}

/**
 * Botón discreto tipo "i" circular que muestra una tarjeta de ayuda contextual
 * únicamente cuando el usuario hace clic sobre él.
 */
export function InfoTip({ title, description, tips, align = 'left', size = 'sm' }: InfoTipProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onDocClick(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const btnSize = size === 'sm' ? 'w-5 h-5' : 'w-6 h-6';
  const iconSize = size === 'sm' ? 'w-3 h-3' : 'w-3.5 h-3.5';

  return (
    <div ref={containerRef} className="relative inline-flex items-center">
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        aria-label={`Información sobre ${title}`}
        title={`¿Para qué sirve ${title}?`}
        className={`${btnSize} rounded-full border border-slate-300 dark:border-slate-700 bg-white/80 dark:bg-slate-900/80 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:border-blue-400 dark:hover:border-blue-500 flex items-center justify-center transition shadow-2xs`}
      >
        <Info className={iconSize} />
      </button>

      {open && (
        <div
          className={`absolute top-full mt-2 z-50 w-72 sm:w-80 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 shadow-xl text-left ${
            align === 'right' ? 'right-0' : 'left-0'
          }`}
        >
          <div className="flex items-start justify-between gap-2 mb-1.5">
            <div className="flex items-center gap-1.5">
              <span className="w-5 h-5 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                <Info className="w-3 h-3" />
              </span>
              <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 leading-snug">
                {title}
              </h4>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-0.5"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            {description}
          </p>
          {tips && tips.length > 0 && (
            <ul className="mt-2.5 pt-2.5 border-t border-slate-100 dark:border-slate-800 space-y-1">
              {tips.map((tip, i) => (
                <li key={i} className="text-[11px] text-slate-500 dark:text-slate-400 flex items-start gap-1.5">
                  <span className="text-blue-500 font-bold">•</span>
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

export interface ModuleHelpEntry {
  title: string;
  description: string;
  tips: string[];
}

/**
 * Centro de Información contextual para cada vista interna de TopMedica.
 */
export const MODULE_HELP_CENTER: Record<string, ModuleHelpEntry> = {
  dashboard: {
    title: 'Dashboard Operativo',
    description: 'Resumen en tiempo real de admisiones, citas del día, productividad y alertas clave de la sede seleccionada.',
    tips: [
      'Cambia de sede desde el selector superior si tienes multi-sede activa.',
      'Haz clic en los accesos rápidos para ir directo a Admisiones o Resultados.',
    ],
  },
  admissions: {
    title: 'Admisiones e Ingresos',
    description: 'Registra el ingreso de pacientes, valida documento (manual o con escáner PDF417), captura triage y asigna los procedimientos a realizar.',
    tips: [
      'Si trabajas bajo convenio hospitalario, vincula el número de orden/factura del hospital.',
      'Desde el detalle del paciente puedes ver su historia y abrir directamente el módulo de Resultados.',
    ],
  },
  'asistencial/sala-espera': {
    title: 'Sala de Espera',
    description: 'Monitorea los pacientes admitidos que aguardan atención en consultorio o sala de procedimientos.',
    tips: ['Llama al paciente por orden de prioridad clínica o llegada.'],
  },
  'asistencial/centro-agendamiento': {
    title: 'Centro de Agendamiento y Lista de Espera',
    description: 'Administra aperturas de agenda por horizonte (próxima semana o próximo mes), aprueba solicitudes de citas y notifica automáticamente a pacientes en lista de espera.',
    tips: [
      'Usa "Publicar y Notificar" para avisar a quienes dejaron sus datos en sede.',
      'Copia el enlace del Portal del Paciente para compartirlo por WhatsApp o QR.',
    ],
  },
  agenda: {
    title: 'Agenda Semanal',
    description: 'Calendario interno para visualizar citas confirmadas, crear reservas rápidas y controlar la ocupación por médico.',
    tips: ['Se alimenta de las plantillas semanales y del Centro de Agendamiento.'],
  },
  patients: {
    title: 'Directorio Maestro de Pacientes',
    description: 'Consulta la ficha demográfica completa, fecha de expedición del documento (clave para el Portal del Paciente), historia clínica, admisiones y resultados.',
    tips: ['Mantén registrada la fecha de expedición para que el paciente pueda ingresar a su Portal.'],
  },
  'resultados/tablero': {
    title: 'Tablero de Resultados',
    description: 'Bandeja central de estudios pendientes, en borrador auto-guardado o firmados listos para generar PDF final.',
    tips: [
      'Cada estudio toma los datos de triage (IMC, edad, signos) automáticamente.',
      'Al firmar el informe se bloquea la edición y queda listo para entrega.',
    ],
  },
  'resultados/plantillas': {
    title: 'Diseñador Visual de Plantillas PDF',
    description: 'Crea y personaliza plantillas modernas de hasta 2 páginas para tus estudios (Eco TT, Eco TE, Eco Stress, Holter, ECG) o configura carga de PDF externo.',
    tips: [
      'Las 2 plantillas estándar base están protegidas contra eliminación.',
      'Puedes asignar plantillas por procedimiento y por médico específico.',
    ],
  },
  'resultados/reglas-ia': {
    title: 'Reglas, Coincidencias e IA',
    description: 'Configura qué plantilla o flujo (generado vs. archivo PDF adjunto) aplica automáticamente según el procedimiento o médico.',
    tips: ['Útil para estudios como Holter 24h que suelen adjuntar el PDF generado por el equipo.'],
  },
  billing: {
    title: 'Panel Financiero y Facturación',
    description: 'Controla facturación particular, EPS, cuentas por cobrar y conciliación financiera de la institución.',
    tips: ['Revisa la pestaña Conglomerados Hospitalarios si operas dentro de un hospital aliado.'],
  },
  'facturacion/conglomerados': {
    title: 'Conglomerados Hospitalarios',
    description: 'Gestiona convenios donde TopMedica actúa como unidad de servicio dentro de un hospital y concilia sus facturas/órdenes aprobadas.',
    tips: ['Permite diferenciar cuándo facturas directamente vs. cuándo eres parte de la facturación del hospital.'],
  },
  rips: {
    title: 'Exportación RIPS (Res. 2275)',
    description: 'Genera y valida archivos RIPS JSON/planos conforme a la normativa del Ministerio de Salud de Colombia.',
    tips: ['Verifica que todos los procedimientos cuenten con código CUPS y diagnóstico CIE-10 válido.'],
  },
  'comercial/clientes': {
    title: 'Clientes, Convenios y Negocios',
    description: 'Administra EPS, hospitales aliados, tarifas diferenciadas por negocio/EPS y catálogo de servicios con siglas.',
    tips: ['Un mismo estudio (ej. ECO TT) puede tener tarifa distinta según el negocio y la EPS.'],
  },
  'entidad/dispositivos': {
    title: 'Activos y Dispositivos por Sede',
    description: 'Control inteligente de equipos biomédicos (INVIMA, clase de riesgo, calibraciones, mantenimientos) y activos generales de la sede activa.',
    tips: [
      'Si aún no manejas múltiples sedes, todo se gestiona en Sede Principal.',
      'Usa "Hoja de Vida" para registrar traslados entre sedes, mantenimientos o bajas.',
    ],
  },
  'entidad/general': {
    title: 'Configuración Institucional y Marca Blanca',
    description: 'Define NIT, códigos de habilitación, logos y la apariencia marca blanca del acceso web exclusivo de tu unidad.',
    tips: ['Comparte tu enlace /join/tu-clinica con tu equipo para ingreso directo marca blanca.'],
  },
  'configuracion/plantilla': {
    title: 'Apariencia, Paleta y Contraste',
    description: 'Alterna entre modo Claro, Oscuro o Personalizado con paletas clínicas profesionales y nivel de contraste en botones y notificaciones.',
    tips: ['Usa "Probar notificación" para validar el contraste visual en tiempo real.'],
  },
  'configuracion/notificaciones': {
    title: 'Centro de Notificaciones y Popups',
    description: 'Activa o desactiva notificaciones emergentes, elige su ubicación en pantalla y duración.',
    tips: ['Por defecto aparecen en la esquina superior derecha.'],
  },
  'entidad/usuarios': {
    title: 'Usuarios, Roles y Accesos por Sede',
    description: 'Administra el equipo médico/asistencial, asigna permisos granulares por módulo y define a qué sedes tiene acceso cada miembro.',
    tips: ['Un usuario con 0 restricciones de sede tiene acceso global a todas las sedes.'],
  },
  'control/jornada': {
    title: 'Control de Jornada Operacional',
    description: 'Apertura del día, seguimiento de tareas pendientes, auditoría y cierre diario de la sede.',
    tips: ['Realiza el cierre al finalizar la jornada para consolidar novedades.'],
  },
  'hub/apps/remote': {
    title: 'TopMedica Remote v2.0',
    description: 'Aplicación unificada de escritorio remoto (TopMedicaRemote-Setup-x64.exe), administración jerárquica de computadores, sesiones simultáneas y soporte seguro.',
    tips: [
      'Una sola aplicación para recibir asistencia e iniciar conexiones autorizadas.',
      'El acceso desatendido permanece apagado por defecto y nunca existen sesiones ocultas.',
    ],
  },
  'hub/apps': {
    title: 'Motores y Aplicaciones de TopMedica App',
    description: 'Catálogo limpio página por página de los motores técnicos desarrollados: Remote (.exe), Connect, iPacks (.exe), CardioBrain, Imaging y Telemedicine.',
    tips: [
      'Cada tarjeta abre su propia vista completa sin saturar la pantalla.',
      'Usa el botón superior Volver para regresar al nivel anterior en cualquier momento.',
    ],
  },
  'hub/nexus': {
    title: 'TopMedica Nexus (Estación Operativa)',
    description: 'Versión operativa integrada del motor de interoperabilidad Nexus para auditar órdenes, autorizaciones y habilitar el paso a equipos diagnósticos.',
    tips: [
      'Haz clic en "Abrir Motor Nexus Independiente (/nexus)" para usar la pasarela Saludtools, el Evaluador completo y las guías paso a paso.',
    ],
  },
  'hub/lab': {
    title: 'TopMedica Lab (Investigación Científica)',
    description: 'Unidad de I+D cardiovascular donde se entrenan y validan modelos propios antes de transferirlos a CardioBrain.',
    tips: ['Solo los algoritmos validados clínica y regulatoriamente pasan a uso asistivo.'],
  },
  hub: {
    title: 'Ecosistema TopMedica',
    description: 'Punto de entrada unificado a las 3 grandes unidades estratégicas: Apps (Motores), TopMedica Nexus y TopMedica Lab.',
    tips: ['Selecciona cualquiera de las 3 tarjetas para entrar a su módulo dedicado.'],
  },
};

export function resolveModuleHelp(pathname: string): ModuleHelpEntry | null {
  const clean = pathname
    .replace(/^\/t\/[^/]+\/app\//, '')
    .replace(/^\/app\/[^/]+\//, '');
  if (MODULE_HELP_CENTER[clean]) return MODULE_HELP_CENTER[clean];
  const prefix = Object.keys(MODULE_HELP_CENTER).find(k => clean.startsWith(k));
  return prefix ? MODULE_HELP_CENTER[prefix] : null;
}
