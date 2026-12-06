import { useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  FlaskConical,
  Monitor,
  Network,
  ShieldCheck,
  Stethoscope,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import type { EcosystemUnitKey } from '../../lib/ecosystemAccess';

interface AppLauncherItem {
  key: EcosystemUnitKey;
  name: string;
  shortLabel: string;
  subtitle: string;
  href: string;
  icon: typeof Stethoscope;
  iconBgCls: string;
  enabled: boolean;
}

/**
 * Icono de cuadrícula 3x3 inspirado en Google Workspace Apps Launcher
 */
function NineDotsIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <circle cx="5" cy="5" r="2" />
      <circle cx="12" cy="5" r="2" />
      <circle cx="19" cy="5" r="2" />
      <circle cx="5" cy="12" r="2" />
      <circle cx="12" cy="12" r="2" />
      <circle cx="19" cy="12" r="2" />
      <circle cx="5" cy="19" r="2" />
      <circle cx="12" cy="19" r="2" />
      <circle cx="19" cy="19" r="2" />
    </svg>
  );
}

export default function TopMedicaAppsLauncher({
  currentApp = 'app',
}: {
  currentApp?: EcosystemUnitKey;
}) {
  const { currentTenant, ecosystemAccess } = useAuth();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onOutsideClick(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function onEsc(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', onOutsideClick);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onOutsideClick);
      document.removeEventListener('keydown', onEsc);
    };
  }, []);

  const appHref = currentTenant?.id ? `/t/${currentTenant.id}/app/dashboard` : '/select';

  const apps: AppLauncherItem[] = [
    {
      key: 'app',
      name: 'TopMedica App',
      shortLabel: 'App',
      subtitle: 'Clínica & Hospital',
      href: '/select',
      icon: Stethoscope,
      iconBgCls: 'bg-blue-600 text-white shadow-blue-600/25',
      enabled: ecosystemAccess.canAccessApp,
    },
    {
      key: 'remote',
      name: 'TopMedica Remote',
      shortLabel: 'Remote',
      subtitle: 'Escritorio Remoto',
      href: '/remote/console',
      icon: Monitor,
      iconBgCls: 'bg-sky-600 text-white shadow-sky-600/25',
      enabled: ecosystemAccess.canAccessRemote,
    },
    {
      key: 'nexus',
      name: 'TopMedica Nexus',
      shortLabel: 'Nexus',
      subtitle: 'Interoperabilidad',
      href: '/nexus',
      icon: Network,
      iconBgCls: 'bg-indigo-600 text-white shadow-indigo-600/25',
      enabled: ecosystemAccess.canAccessNexus,
    },
    {
      key: 'lab',
      name: 'TopMedica Lab',
      shortLabel: 'Lab',
      subtitle: 'Investigación I+D',
      href: '/lab',
      icon: FlaskConical,
      iconBgCls: 'bg-emerald-600 text-white shadow-emerald-600/25',
      enabled: ecosystemAccess.canAccessLab,
    },
    {
      key: 'account',
      name: 'TopMedica Account',
      shortLabel: 'Cuenta',
      subtitle: 'Perfil y Seguridad',
      href: '/account',
      icon: ShieldCheck,
      iconBgCls: 'bg-slate-900 dark:bg-slate-700 text-white shadow-slate-900/20',
      enabled: true,
    },
  ];

  function handleSelectApp(item: AppLauncherItem) {
    if (!item.enabled) return;
    setOpen(false);
    if (item.key === currentApp) {
      return;
    }
    const targetUrl = item.key === 'app' && currentApp !== 'app' ? appHref : item.href;
    window.open(targetUrl, '_blank', 'noopener,noreferrer');
  }

  return (
    <div ref={containerRef} className="relative flex items-center">
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        title="Aplicaciones de TopMedica"
        aria-label="Aplicaciones de TopMedica"
        aria-expanded={open}
        className={`w-9 h-9 rounded-full flex items-center justify-center active:scale-[0.97] transition-[transform,background-color,color] ${
          open
            ? 'bg-blue-50 dark:bg-slate-800 text-blue-600 dark:text-blue-400 ring-2 ring-blue-500/20'
            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
        }`}
      >
        <NineDotsIcon className="w-5 h-5" />
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-2.5 w-80 sm:w-[340px] rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl shadow-slate-900/15 p-4 z-50 space-y-3">
          <div className="px-2 pt-1 flex items-center justify-between">
            <div>
              <p className="text-xs font-extrabold text-slate-900 dark:text-white tracking-tight">
                Ecosistema TopMedica
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Se abrirá en una nueva pestaña
              </p>
            </div>
            <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-[10px] font-mono font-bold text-slate-600 dark:text-slate-300">
              Suite
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2 bg-slate-50/80 dark:bg-slate-950/60 border border-slate-100 dark:border-slate-800 rounded-2xl p-2.5">
            {apps.map(item => {
              const Icon = item.icon;
              const isCurrent = item.key === currentApp;
              return (
                <button
                  key={item.key}
                  type="button"
                  disabled={!item.enabled}
                  onClick={() => handleSelectApp(item)}
                  className={`group relative flex flex-col items-center text-center p-3 rounded-2xl active:scale-[0.97] transition-[transform,background-color,border-color] ${
                    !item.enabled
                      ? 'opacity-40 cursor-not-allowed'
                      : isCurrent
                      ? 'bg-white dark:bg-slate-900 border border-blue-200 dark:border-blue-800 shadow-sm'
                      : 'hover:bg-white dark:hover:bg-slate-900 border border-transparent hover:border-slate-200 dark:hover:border-slate-800'
                  }`}
                >
                  {isCurrent ? (
                    <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-emerald-500" title="Aplicación actual" />
                  ) : (
                    item.enabled && (
                      <ArrowUpRight className="w-3 h-3 text-slate-300 group-hover:text-blue-500 absolute top-1.5 right-1.5 transition-colors" />
                    )
                  )}

                  <div
                    className={`w-11 h-11 rounded-2xl flex items-center justify-center shadow-md mb-2 ${item.iconBgCls}`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-bold text-slate-900 dark:text-white leading-tight">
                    {item.shortLabel}
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 leading-tight mt-0.5 line-clamp-1">
                    {item.subtitle}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="pt-1 px-2 flex items-center justify-between text-[11px]">
            <a
              href="/select"
              onClick={() => setOpen(false)}
              className="font-semibold text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400"
            >
              Ir al Lobby Principal
            </a>
            <a
              href="/topmedica"
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setOpen(false)}
              className="inline-flex items-center gap-1 font-semibold text-blue-600 dark:text-blue-400 hover:underline"
            >
              Arquitectura /topmedica
              <ArrowUpRight className="w-3 h-3" />
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
