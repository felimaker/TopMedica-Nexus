import { useState, FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowDownUp,
  CheckCircle2,
  Lock,
  Mail,
  MessageCircle,
  Network,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import {
  SALES_WHATSAPP_DISPLAY,
  SALES_WHATSAPP_NUMBER,
} from '../../master/config/subscriptionPlans';

export default function NexusLoginPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (user) {
    navigate('/nexus/dashboard', { replace: true });
  }

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    const { error: authErr } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    setLoading(false);
    if (authErr) {
      setError('Credenciales inválidas o empresa sin suscripción B2B activa.');
      return;
    }
    navigate('/nexus/dashboard', { replace: true });
  }

  async function handleGoogleLogin() {
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/nexus/dashboard` },
    });
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Columna Izquierda: Propuesta comercial B2B clara */}
        <div className="lg:col-span-7 space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/15 border border-indigo-500/30 text-xs font-mono font-bold text-indigo-300">
            <Network className="w-3.5 h-3.5" /> TopMedica Nexus · Servicio Corporativo B2B
          </div>

          <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight leading-tight">
            El motor B2B completo de consulta y validación para el sector salud.
          </h1>

          <p className="text-sm text-slate-400 leading-relaxed max-w-xl">
            Diseñado exclusivamente para clínicas, IPS, consultorios y empresas de software con suscripción activa.{' '}
            <strong className="text-slate-200">
              Cero configuraciones técnicas ni conectores que mantener:
            </strong>{' '}
            TopMedica opera toda la infraestructura institucional internamente.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-2">
              <div className="w-9 h-9 rounded-xl bg-indigo-600/20 text-indigo-400 flex items-center justify-center">
                <UserCheck className="w-5 h-5" />
              </div>
              <h2 className="text-sm font-extrabold text-white">1. Validar Usuarios y Órdenes</h2>
              <p className="text-xs text-slate-400 leading-snug">
                Consulta afiliación y derechos por cédula, evalúa una orden médica uno a uno o valida lotes de la misma EPS.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-2">
              <div className="w-9 h-9 rounded-xl bg-emerald-600/20 text-emerald-400 flex items-center justify-center">
                <ArrowDownUp className="w-5 h-5" />
              </div>
              <h2 className="text-sm font-extrabold text-white">2. Conectar Tu Sistema (API)</h2>
              <p className="text-xs text-slate-400 leading-snug">
                Conecta Saludtools, tu HIS o ERP con Puerta de Entrada y Puerta de Salida JSON mediante una sola llave B2B.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-2 text-xs text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Exclusivo para clientes registrados pagados
            </span>
            <a
              href={`https://wa.me/${SALES_WHATSAPP_NUMBER}?text=${encodeURIComponent(
                'Hola TopMedica, deseo contratar una cuenta B2B del motor de consulta TopMedica Nexus.',
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-indigo-400 hover:text-indigo-300 font-bold"
            >
              <MessageCircle className="w-4 h-4" /> Contratar Plan B2B ({SALES_WHATSAPP_DISPLAY})
            </a>
          </div>
        </div>

        {/* Columna Derecha: Inicio de sesión para clientes B2B registrados */}
        <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-3xl p-7 shadow-2xl space-y-6">
          <div className="space-y-1">
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-indigo-400">
              Acceso Clientes Suscritos
            </span>
            <h2 className="text-xl font-extrabold text-white">Ingresar a TopMedica Nexus</h2>
            <p className="text-xs text-slate-400">
              Usa tu cuenta corporativa registrada para consumir tu plan B2B.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Correo empresarial registrado
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="operaciones@tuclinica.co"
                  className="w-full rounded-xl bg-slate-950 border border-slate-800 focus:border-indigo-500 pl-10 pr-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">Contraseña</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl bg-slate-950 border border-slate-800 focus:border-indigo-500 pl-10 pr-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none"
                />
              </div>
            </div>

            {error && (
              <p className="text-xs text-rose-400 bg-rose-950/50 border border-rose-900 rounded-xl px-3 py-2">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-sm font-bold shadow-md shadow-indigo-600/20 active:scale-[0.98] transition-[transform,background-color]"
            >
              {loading ? 'Verificando suscripción B2B...' : 'Entrar al Motor de Consulta'}
            </button>
          </form>

          <div className="pt-3 border-t border-slate-800 space-y-3">
            <button
              type="button"
              onClick={handleGoogleLogin}
              className="w-full py-2.5 rounded-xl border border-slate-700 bg-slate-950 hover:bg-slate-800 text-xs font-bold text-slate-200 transition-colors"
            >
              Continuar con Google corporativo
            </button>

            <p className="text-[11px] text-slate-500 text-center flex items-center justify-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              Servicio B2B auditado · Integraciones operadas por TopMedica
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
