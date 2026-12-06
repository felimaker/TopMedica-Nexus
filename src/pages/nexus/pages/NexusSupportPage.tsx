import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowDownUp,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  CreditCard,
  FileCheck2,
  HelpCircle,
  Search,
  UserCheck,
} from 'lucide-react';
import { InfoTip } from '../../../shared/components/InfoTip';

interface StepGuide {
  id: string;
  badge: string;
  title: string;
  whenToUse: string;
  route: string;
  routeLabel: string;
  steps: string[];
}

const B2B_STEP_GUIDES: StepGuide[] = [
  {
    id: 'guide-quick-user',
    badge: 'Servicio 1 · Opción A',
    title: 'Cómo validar rápidamente un usuario solo con su documento',
    whenToUse:
      'Úsalo en recepción, call center o confirmación telefónica cuando solo necesitas saber si el afiliado está activo, su régimen y cuánto debe pagar de cuota moderadora.',
    route: '/nexus/evaluator',
    routeLabel: 'Ir a 1. Validar Usuarios',
    steps: [
      'Ingresa en el menú izquierdo a "1. Validar Usuarios" y selecciona la pestaña "Consulta Rápida".',
      'Elige el tipo de documento (CC, TI, CE, PA), escribe el número de identificación y selecciona la EPS o aseguradora.',
      'Haz clic en "Consultar Usuario en Nexus".',
      'Revisa el estado (ACTIVO / SUSPENDIDO), la cuota moderadora estimada y descarga o copia el JSON si necesitas adjuntarlo.',
    ],
  },
  {
    id: 'guide-single-order',
    badge: 'Servicio 1 · Opción B',
    title: 'Cómo evaluar una orden médica completa uno a uno (7 puntos anti-glosa)',
    whenToUse:
      'Úsalo cuando tienes en mano la orden médica y la autorización del paciente y deseas comprobar que no exista riesgo de glosa antes de atenderlo.',
    route: '/nexus/evaluator',
    routeLabel: 'Abrir Evaluador 1 a 1',
    steps: [
      'Entra a "1. Validar Usuarios" y elige la pestaña "Orden Médica 1 a 1".',
      'Completa los datos del paciente, EPS, número de orden médica, fecha de emisión, diagnóstico CIE-10, código CUPS y número/vigencia de autorización.',
      'Haz clic en "Evaluar Registro Ahora".',
      'Nexus calificará automáticamente los 7 puntos críticos (vigencia de orden, coherencia CIE-10/CUPS, vigencia de autorización, sede asignada y consentimiento) y generará tu certificado JSON.',
    ],
  },
  {
    id: 'guide-batch-eps',
    badge: 'Servicio 1 · Opción C',
    title: 'Cómo validar un lote de varios pacientes de una misma EPS',
    whenToUse:
      'Úsalo cuando vas a auditar la programación del día siguiente para una misma aseguradora (por ejemplo 10 o 30 pacientes de Nueva EPS o Sanitas).',
    route: '/nexus/evaluator',
    routeLabel: 'Abrir Validación por Grupo EPS',
    steps: [
      'En "1. Validar Usuarios", haz clic en la pestaña "Por Grupo (Misma EPS)".',
      'Configura una sola vez arriba el nombre de la EPS, régimen, sede y fecha programada.',
      'Agrega las filas de los pacientes con su documento, nombre, orden, CUPS y autorización.',
      'Pulsa "Evaluar Grupo Completo" para obtener de inmediato quiénes están aprobados y quiénes tienen riesgo de glosa, además del JSON consolidado.',
    ],
  },
  {
    id: 'guide-connect-system',
    badge: 'Servicio 2 · Integración B2B',
    title: 'Cómo conectar Saludtools o tu propio sistema (Puerta de Entrada y Salida JSON)',
    whenToUse:
      'Úsalo si tu empresa utiliza Saludtools, un HIS o un ERP propio y quiere enviar automáticamente los pacientes del día o de días previos y recibir el JSON certificado.',
    route: '/nexus/gateway',
    routeLabel: 'Ir a 2. Conectar Sistema',
    steps: [
      'Entra a "2. Conectar Sistema": en la franja superior encontrarás tu API Key B2B lista para copiar y el campo para registrar la URL Webhook de tu software.',
      'En la etapa "1. Puerta de Entrada", tu sistema envía (o tú cargas) el JSON con formato nexus.gateway.in.v1 con los pacientes de hoy o de días previos.',
      'En la etapa "2. Validar Uno a Uno", tu equipo puede revisar cómodamente paciente por paciente, completar autorizaciones pendientes y aprobar o retener.',
      'En la etapa "3. Puerta de Salida", obtienes tanto una tabla ejecutiva limpia como el JSON estructurado nexus.gateway.out.v1 listo para consumir en tu plataforma.',
    ],
  },
  {
    id: 'guide-subscription',
    badge: 'Suscripción B2B',
    title: 'Cómo controlar tu bolsa mensual de consultas y rotar tu llave API',
    whenToUse:
      'Úsalo cuando necesites revisar cuántas consultas disponibles le quedan a tu empresa en el mes, cambiar de plan B2B o regenerar tu API Key por seguridad.',
    route: '/nexus/subscription',
    routeLabel: 'Ir a Plan B2B y Consumo',
    steps: [
      'Abre "Plan B2B y Consumo" en el menú lateral.',
      'Verifica que tu estado aparezca como "Suscripción B2B Pagada · Activa" y revisa la barra de consumo mensual.',
      'Si necesitas regenerar la llave para tu equipo de sistemas, haz clic en "Generar / Rotar API Key" y pégala en tu software externo.',
    ],
  },
];

export default function NexusSupportPage() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  const filteredGuides = B2B_STEP_GUIDES.filter(g => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      g.title.toLowerCase().includes(q) ||
      g.whenToUse.toLowerCase().includes(q) ||
      g.steps.some(s => s.toLowerCase().includes(q))
    );
  });

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm space-y-3">
        <div className="flex items-center gap-2">
          <HelpCircle className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
          <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white">
            Centro de Ayuda y Guías Paso a Paso — Servicio B2B Nexus
          </h1>
          <InfoTip
            title="¿Cómo funciona TopMedica Nexus para tu empresa?"
            description="Nexus te evita lidiar con configuraciones técnicas complejas. TopMedica mantiene internamente las integraciones institucionales para que tú solo valides usuarios o conectes tu software."
          />
        </div>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-3xl leading-relaxed">
          Aquí encontrarás para qué sirve cada sección de tu portal B2B y los paso a paso concretos para aprovechar tu suscripción desde el primer minuto.
        </p>

        <div className="relative max-w-md pt-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/3" />
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Buscar guía (ej. Saludtools, cédula, lote EPS, JSON, API Key)..."
            className="form-input pl-9 text-xs"
          />
        </div>
      </div>

      {/* Resumen claro de las 4 secciones del cliente */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[
          {
            icon: UserCheck,
            title: '1. Validar Usuarios',
            desc: 'Para consultar afiliación rápida por cédula, evaluar una orden médica 1 a 1 o validar un grupo de la misma EPS.',
            to: '/nexus/evaluator',
          },
          {
            icon: ArrowDownUp,
            title: '2. Conectar Sistema',
            desc: 'Para integrar Saludtools o tu HIS con Puerta de Entrada JSON, revisión cómoda y Puerta de Salida JSON.',
            to: '/nexus/gateway',
          },
          {
            icon: FileCheck2,
            title: 'Historial y Certificados',
            desc: 'Para descargar los soportes y JSON auditables de todas las consultas realizadas por tu empresa.',
            to: '/nexus/history',
          },
          {
            icon: CreditCard,
            title: 'Plan B2B y Consumo',
            desc: 'Para consultar tus unidades disponibles del mes, ampliar tu plan pagado y copiar tu API Key.',
            to: '/nexus/subscription',
          },
        ].map(card => {
          const Icon = card.icon;
          return (
            <button
              key={card.title}
              type="button"
              onClick={() => navigate(card.to)}
              className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-500 text-left space-y-2 shadow-sm transition-colors"
            >
              <div className="w-8 h-8 rounded-xl bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                <Icon className="w-4 h-4" />
              </div>
              <h2 className="text-xs font-extrabold text-slate-900 dark:text-white">{card.title}</h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">{card.desc}</p>
            </button>
          );
        })}
      </div>

      {/* Guías Paso a Paso */}
      <div className="space-y-4">
        <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-indigo-600" /> Guías Operativas Paso a Paso
        </h2>

        {filteredGuides.map(guide => (
          <div
            key={guide.id}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1 max-w-3xl">
                <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 text-[10px] font-bold">
                  {guide.badge}
                </span>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white pt-1">
                  {guide.title}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">{guide.whenToUse}</p>
              </div>
              <button
                type="button"
                onClick={() => navigate(guide.route)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shrink-0"
              >
                {guide.routeLabel} <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <ol className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
              {guide.steps.map((step, idx) => (
                <li
                  key={step}
                  className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-300"
                >
                  <span className="w-5 h-5 rounded-full bg-indigo-600 text-white text-[10px] font-extrabold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                    {idx + 1}
                  </span>
                  <span className="leading-snug">{step}</span>
                </li>
              ))}
            </ol>

            <div className="flex items-center gap-1.5 text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Sin configuraciones técnicas: las conexiones hacia EPS y operadores corren internamente en TopMedica.</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
