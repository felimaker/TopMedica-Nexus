import { useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowDownUp,
  CreditCard,
  FileCheck2,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Menu,
  Network,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import TopMedicaAppsLauncher from '../../components/ecosystem/TopMedicaAppsLauncher';
import { InfoTip } from '../../shared/components/InfoTip';
import { loadNexusB2BSubscription } from '../../modules/nexus/services/nexusB2BSubscriptionService';

const NEXUS_B2B_CUSTOMER_MENU = [
  {
    key: 'dashboard',
    path: '/nexus/dashboard',
    label: 'Resumen del Servicio',
    icon: LayoutDashboard,
    helpDesc: 'Panel principal de tu motor B2B de consulta: accede a tus 2 servicios contratados, consulta rápida y consumo mensual.',
  },
  {
    key: 'evaluator',
    path: '/nexus/evaluator',
    label: '1. Validar Usuarios',
    icon: UserCheck,
    badge: 'Consulta',
    helpDesc: 'Servicio B2B 01: valida afiliación y derechos por documento en segundos, evalúa una orden médica uno a uno o procesa un lote de la misma EPS.',
  },
  {
    key: 'gateway',
    path: '/nexus/gateway',
    label: '2. Conectar Sistema',
    icon: ArrowDownUp,
    badge: 'API / JSON',
    helpDesc: 'Servicio B2B 02: conecta Saludtools, tu HIS o ERP mediante tu API Key corporativa con Puerta de Entrada JSON, revisión opcional y Puerta de Salida JSON.',
  },
  {
    key: 'history',
    path: '/nexus/history',
    label: 'Historial y Certificados',
    icon: FileCheck2,
    helpDesc: 'Consulta y descarga en JSON todos los certificados de validación emitidos bajo tu cuenta corporativa.',
  },
  {
    key: 'subscription',
    path: '/nexus/subscription',
    label: 'Plan B2B y Consumo',
    icon: CreditCard,
    helpDesc: 'Administra tu suscripción B2B pagada, tu bolsa mensual de consultas y tus llaves API para sistemas externos.',
  },
  {
    key: 'support',
    path: '/nexus/support',
    label: 'Guías Paso a Paso',
    icon: HelpCircle,
    helpDesc: 'Instrucciones claras sobre cómo validar usuarios y cómo conectar tu software o Saludtools al motor B2B.',
  },
] as const;

export default function NexusStandaloneLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    user,
    profile,
    tenants,
    currentTenant,
    subscription: platformSubscription,
    switchTenant,
    signOut,
    ecosystemAccess,
  } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const activeTenant = currentTenant ?? tenants[0] ?? null;
  const tenantId = activeTenant?.id ?? 'standalone-nexus';
  const b2bSub = loadNexusB2BSubscription({
    tenantId,
    tenant: activeTenant,
    platformSubscription,
  });

  if (!user) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center p-6 text-center space-y-3">
        <ShieldAlert className="w-10 h-10 text-amber-500" />
        <h1 className="text-lg font-extrabold text-slate-900 dark:text-white">
          Inicia sesión con tu cuenta B2B registrada
        </h1>
        <button
          type="button"
          onClick={() => navigate('/nexus/login')}
          className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold"
        >
          Ir al acceso TopMedica Nexus
        </button>
      </div>
    );
  }

  const initials =
    `${profile?.first_name?.[0] || ''}${profile?.last_name?.[0] || ''}`.toUpperCase() ||
    (user?.email?.[0] || 'N').toUpperCase();

  async function handleSignOut() {
    await signOut();
    navigate('/nexus/login');
  }

  const activeItem = NEXUS_B2B_CUSTOMER_MENU.find(m => location.pathname.startsWith(m.path));

  return (
    <div className="flex h-screen bg-slate-50/60 dark:bg-slate-950 text-slate-900 dark:text-slate-100 overflow-hidden">
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Menú lateral limpio exclusivo para el cliente del servicio B2B */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 w-64 bg-slate-950 text-slate-200 border-r border-slate-800 flex flex-col transition-transform duration-200 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="h-14 px-4 border-b border-slate-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-sm">
              <Network className="w-4 h-4" />
            </div>
            <div>
              <p className="text-sm font-extrabold text-white leading-none">TopMedica Nexus</p>
              <p className="text-[10px] font-mono text-indigo-400 mt-0.5">Motor B2B de Consulta</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Selector de empresa / cliente registrado */}
        {tenants.length > 0 && (
          <div className="p-3 border-b border-slate-800/80">
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
              Empresa / Institución B2B
            </label>
            <select
              value={currentTenant?.id || ''}
              onChange={e => switchTenant(e.target.value)}
              className="w-full rounded-xl bg-slate-900 border border-slate-800 px-2.5 py-2 text-xs font-semibold text-slate-100 focus:outline-none focus:border-indigo-500"
            >
              {tenants.map(t => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>
        )}

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          <p className="px-2.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Servicios B2B Contratados
          </p>
          {NEXUS_B2B_CUSTOMER_MENU.map(item => {
            const Icon = item.icon;
            const active = location.pathname.startsWith(item.path);
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  navigate(item.path);
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-bold active:scale-[0.98] transition-[transform,background-color,color] ${
                  active
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-400 hover:bg-slate-900 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {'badge' in item && item.badge && (
                  <span
                    className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono ${
                      active ? 'bg-indigo-500 text-white' : 'bg-slate-900 text-slate-400'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Estado comercial B2B resumido en pie de barra lateral */}
        <div className="p-3 border-t border-slate-800 space-y-2 text-[11px]">
          <button
            type="button"
            onClick={() => navigate('/nexus/subscription')}
            className="w-full px-3 py-2.5 rounded-xl bg-slate-900/90 hover:bg-slate-900 border border-slate-800 text-left space-y-1 transition-colors"
          >
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-200 truncate">{b2bSub.planName}</span>
              <span
                className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                  b2bSub.isPaidActive
                    ? 'bg-emerald-950 text-emerald-300'
                    : 'bg-amber-950 text-amber-300'
                }`}
              >
                {b2bSub.isPaidActive ? 'ACTIVO' : 'SIN PAGO'}
              </span>
            </div>
            <p className="text-[10px] text-slate-400 font-mono tabular-nums">
              {b2bSub.remainingMonthlyQueries.toLocaleString('es-CO')} consultas disp.
            </p>
          </button>

          <button
            type="button"
            onClick={handleSignOut}
            className="w-full flex items-center justify-center gap-1.5 py-2 rounded-xl text-slate-400 hover:text-rose-400 hover:bg-slate-900 font-semibold transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" /> Cerrar sesión
          </button>
        </div>
      </aside>

      {/* Contenedor Principal */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="h-14 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Abrir menú Nexus"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                  {activeItem?.label ?? 'TopMedica Nexus B2B'}
                </p>
                {activeItem && (
                  <InfoTip
                    title={activeItem.label}
                    description={activeItem.helpDesc}
                    tips={[
                      'Todas las integraciones con EPS, ARL y operadores son administradas internamente por TopMedica.',
                    ]}
                  />
                )}
              </div>
              <p className="text-[11px] text-slate-400 truncate hidden sm:flex items-center gap-1.5">
                <ShieldCheck className="w-3 h-3 text-emerald-500 shrink-0" />
                <span>
                  {activeTenant ? `${activeTenant.name} · ` : ''}
                  {ecosystemAccess.isNexusOnly
                    ? 'Suscriptor Exclusivo Nexus B2B'
                    : 'Servicio B2B Corporativo de Consulta y Validación'}
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => navigate('/nexus/support')}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 text-xs font-bold transition-colors"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              Guías Paso a Paso
            </button>
            <TopMedicaAppsLauncher currentApp="nexus" />
            <button
              type="button"
              onClick={() => window.open('/account', '_blank', 'noopener,noreferrer')}
              title="Abrir TopMedica Account"
              className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <div className="w-7 h-7 rounded-full bg-indigo-600 text-white text-[10px] font-bold flex items-center justify-center">
                {initials}
              </div>
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 hidden md:inline">
                {profile?.first_name || 'Mi Cuenta'}
              </span>
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto">
          <div className="max-w-7xl mx-auto p-4 sm:p-6 space-y-6">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
