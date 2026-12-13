import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Globe2, QrCode, ShieldCheck, Sprout, Flame } from 'lucide-react';
import { authAdapter } from '../services/granumService';
import { SEED_USERS } from '../services/seedData';
import { internalCopy } from '../i18n/translations';
import type { GranumUser, InternalLang, UserRole } from '../types/granum';

interface AuthScreenProps {
  lang: InternalLang;
  onChangeLang: (lang: InternalLang) => void;
  onAuthenticated: (user: GranumUser) => void;
  onOpenPublicDemo: (publicId: string) => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({
  lang,
  onChangeLang,
  onAuthenticated,
  onOpenPublicDemo,
}) => {
  const copy = internalCopy[lang];
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('ana@fincalaesperanza.co');
  const [password, setPassword] = useState('demo');
  const [name, setName] = useState('');
  const [organization, setOrganization] = useState('');
  const [city, setCity] = useState('');
  const [role, setRole] = useState<Exclude<UserRole, 'admin'>>('productor');
  const [error, setError] = useState<string | null>(null);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const user = authAdapter.loginWithEmail(email, password);
      onAuthenticated(user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al iniciar sesión');
    }
  };

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim() || !email.trim() || !password.trim() || !organization.trim()) {
      setError(
        lang === 'pt'
          ? 'Preencha nome, e-mail, senha e finca/torrefação.'
          : 'Completa nombre, correo, contraseña y finca/tostadora.'
      );
      return;
    }
    try {
      const user = authAdapter.registerAccount({
        name,
        email,
        password,
        role,
        organization,
        city,
      });
      onAuthenticated(user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al registrar');
    }
  };

  const handleDemoClick = (userId: string) => {
    const user = authAdapter.loginDemo(userId);
    onAuthenticated(user);
  };

  const roleBadgeIcon = (r: UserRole) => {
    if (r === 'productor') return <Sprout className="w-4 h-4 text-[#1B5E4A] shrink-0" />;
    if (r === 'tostador') return <Flame className="w-4 h-4 text-[#B8892D] shrink-0" />;
    return <ShieldCheck className="w-4 h-4 text-[#2E86AB] shrink-0" />;
  };

  return (
    <div className="min-h-screen flex flex-col">
      <header className="w-full border-b border-[rgba(20,38,31,0.09)] bg-white">
        <div className="max-w-[1200px] mx-auto px-6 py-4 flex items-center justify-between gap-8">
          <div className="flex items-baseline gap-2.5 whitespace-nowrap shrink-0">
            <span className="font-display text-xl font-bold tracking-tight text-[#14261F]">
              GRANUM
            </span>
            <span className="text-xs font-medium text-[#5C6B66]">{copy.brandTag}</span>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <button
              type="button"
              onClick={() => onOpenPublicDemo('esp-caturra-altura-01')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2E86AB] hover:underline whitespace-nowrap shrink-0"
            >
              <QrCode className="w-3.5 h-3.5 shrink-0" />
              <span>{lang === 'pt' ? 'Ver página pública QR' : 'Ver página pública QR'}</span>
            </button>

            <div className="inline-flex items-center rounded-lg border border-[rgba(20,38,31,0.12)] bg-[#F4F5F3] p-0.5">
              {(['es', 'pt'] as const).map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => onChangeLang(l)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors uppercase ${
                    lang === l
                      ? 'bg-white text-[#14261F] shadow-xs'
                      : 'text-[#5C6B66] hover:text-[#14261F]'
                  }`}
                >
                  {l}
                </button>
              ))}
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-[1200px] w-full mx-auto px-6 py-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left column: Value context & instant demo personas */}
        <section className="lg:col-span-7 space-y-8">
          <div className="space-y-4">
            <p className="text-xs font-medium text-[#1B5E4A] flex items-center gap-2">
              <Globe2 className="w-3.5 h-3.5 shrink-0" />
              <span>
                {lang === 'pt'
                  ? 'Produto independente · Contas e publicação separadas do Certivo'
                  : 'Producto independiente · Cuentas y publicación separadas de Certivo'}
              </span>
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#14261F] leading-tight max-w-xl [text-wrap:balance]">
              {lang === 'pt'
                ? 'Da finca até a bolsa, com história real e dupla aprovação.'
                : 'De la finca a la bolsa, con historia real y doble aprobación.'}
            </h1>
            <p className="text-base text-[#5C6B66] max-w-xl leading-relaxed">
              {copy.auth.subtitle}
            </p>
          </div>

          {/* Flow strip */}
          <div className="rounded-xl border border-[rgba(20,38,31,0.09)] bg-white p-5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {copy.flowSteps.map((step, idx) => (
                <div key={step} className="space-y-1">
                  <div className="text-xs font-mono font-semibold text-[#1B5E4A] tabular-nums">
                    0{idx + 1}
                  </div>
                  <div className="text-sm font-medium text-[#14261F]">
                    {step.replace(/^0\d\.\s*/, '')}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Demo Accounts */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-bold text-[#14261F]">
                {copy.auth.demoAccounts}
              </h2>
              <span className="text-xs text-[#5C6B66] font-mono">pass: demo</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {SEED_USERS.map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => handleDemoClick(u.id)}
                  className="text-left rounded-xl border border-[rgba(20,38,31,0.09)] bg-white p-4 hover:border-[#1B5E4A] transition-colors flex items-start justify-between gap-3 group"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2">
                      {roleBadgeIcon(u.role)}
                      <span className="text-sm font-semibold text-[#14261F] truncate">
                        {u.name}
                      </span>
                    </div>
                    <p className="text-xs text-[#5C6B66] truncate">
                      {u.role.toUpperCase()} · {u.organization}
                    </p>
                    <p className="text-xs font-mono text-[#5C6B66] truncate">{u.email}</p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#5C6B66] group-hover:text-[#164F3E] shrink-0 mt-1" />
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Right column: Login / Self-Registration */}
        <section className="lg:col-span-5">
          <div className="rounded-xl border border-[rgba(20,38,31,0.09)] bg-white p-6 space-y-6">
            <div className="flex items-center gap-1 p-1 bg-[#F4F5F3] rounded-lg">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className={`flex-1 py-2 px-3 text-xs font-semibold rounded-md transition-colors ${
                  mode === 'login'
                    ? 'bg-white text-[#14261F] shadow-xs'
                    : 'text-[#5C6B66] hover:text-[#14261F]'
                }`}
              >
                {copy.auth.loginTab}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError(null);
                }}
                className={`flex-1 py-2 px-3 text-xs font-semibold rounded-md transition-colors ${
                  mode === 'register'
                    ? 'bg-white text-[#14261F] shadow-xs'
                    : 'text-[#5C6B66] hover:text-[#14261F]'
                }`}
              >
                {copy.auth.registerTab}
              </button>
            </div>

            {error && (
              <div className="rounded-lg border border-[#B43F3B]/30 bg-[#FCEEEE] px-3.5 py-2.5 text-xs text-[#B43F3B]">
                {error}
              </div>
            )}

            {mode === 'login' ? (
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-[#14261F] mb-1.5">
                    {copy.auth.email}
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-lg border border-[rgba(20,38,31,0.16)] bg-white px-3.5 py-2.5 text-sm text-[#14261F]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#14261F] mb-1.5">
                    {copy.auth.password}
                  </label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-lg border border-[rgba(20,38,31,0.16)] bg-white px-3.5 py-2.5 text-sm text-[#14261F]"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full rounded-lg bg-[#164F3E] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1B5E4A] transition-colors"
                >
                  {copy.auth.submitLogin}
                </button>
              </form>
            ) : (
              <form onSubmit={handleRegister} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-[#14261F] mb-1.5">
                    {copy.auth.role}
                  </label>
                  <div className="grid grid-cols-1 gap-2">
                    <button
                      type="button"
                      onClick={() => setRole('productor')}
                      className={`text-left rounded-lg border px-3.5 py-2.5 text-xs font-medium flex items-center justify-between ${
                        role === 'productor'
                          ? 'border-[#1B5E4A] bg-[#E7F3EE] text-[#14261F]'
                          : 'border-[rgba(20,38,31,0.14)] text-[#5C6B66]'
                      }`}
                    >
                      <span>{copy.auth.roleProducer}</span>
                      {role === 'productor' && <CheckCircle2 className="w-4 h-4 text-[#1B5E4A]" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => setRole('tostador')}
                      className={`text-left rounded-lg border px-3.5 py-2.5 text-xs font-medium flex items-center justify-between ${
                        role === 'tostador'
                          ? 'border-[#1B5E4A] bg-[#E7F3EE] text-[#14261F]'
                          : 'border-[rgba(20,38,31,0.14)] text-[#5C6B66]'
                      }`}
                    >
                      <span>{copy.auth.roleRoaster}</span>
                      {role === 'tostador' && <CheckCircle2 className="w-4 h-4 text-[#1B5E4A]" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#14261F] mb-1.5">
                    {copy.auth.name}
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ej. Carlos Méndez"
                    className="w-full rounded-lg border border-[rgba(20,38,31,0.16)] bg-white px-3.5 py-2 text-sm text-[#14261F]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#14261F] mb-1.5">
                      {copy.auth.organization}
                    </label>
                    <input
                      type="text"
                      required
                      value={organization}
                      onChange={(e) => setOrganization(e.target.value)}
                      placeholder={role === 'productor' ? 'Finca El Roble' : 'Tostadora Norte'}
                      className="w-full rounded-lg border border-[rgba(20,38,31,0.16)] bg-white px-3.5 py-2 text-sm text-[#14261F]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#14261F] mb-1.5">
                      {copy.auth.city}
                    </label>
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Huila / Medellín"
                      className="w-full rounded-lg border border-[rgba(20,38,31,0.16)] bg-white px-3.5 py-2 text-sm text-[#14261F]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#14261F] mb-1.5">
                    {copy.auth.email}
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-lg border border-[rgba(20,38,31,0.16)] bg-white px-3.5 py-2 text-sm text-[#14261F]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#14261F] mb-1.5">
                    {copy.auth.password}
                  </label>
                  <input
                    type="password"
                    required
                    minLength={4}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-lg border border-[rgba(20,38,31,0.16)] bg-white px-3.5 py-2 text-sm text-[#14261F]"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full rounded-lg bg-[#164F3E] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1B5E4A] transition-colors"
                >
                  {copy.auth.submitRegister}
                </button>

                <p className="text-xs text-[#5C6B66] leading-relaxed">{copy.auth.adminNote}</p>
              </form>
            )}
          </div>
        </section>
      </main>
    </div>
  );
};
