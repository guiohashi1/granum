import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  CloudOff,
  Flame,
  LayoutDashboard,
  Link2,
  LogOut,
  Map as MapIcon,
  Menu,
  QrCode,
  ShieldCheck,
  Sprout,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import {
  authAdapter,
  getSimulatedOffline,
  isEffectiveOnline,
  setSimulatedOffline,
  subscribeStore,
} from './services/granumService';
import { internalCopy } from './i18n/translations';
import type { GranumUser, InternalLang } from './types/granum';
import { AuthScreen } from './components/AuthScreen';
import { ProducerWorkspace, type ProducerTab } from './components/ProducerWorkspace';
import { RoasterWorkspace, type RoasterTab } from './components/RoasterWorkspace';
import { AdminWorkspace, type AdminTab } from './components/AdminWorkspace';
import { PublicLotPage } from './components/PublicLotPage';
import { PWAInstallButton } from './components/PWAInstallButton';

function parsePublicRoute(pathname: string): string | null {
  const match = pathname.match(/^\/q\/([^/]+)\/?$/);
  return match ? decodeURIComponent(match[1]) : null;
}

export default function App() {
  const [user, setUser] = useState<GranumUser | null>(() => authAdapter.getCurrentUser());
  const [lang, setLang] = useState<InternalLang>('es');
  const [publicId, setPublicId] = useState<string | null>(() =>
    parsePublicRoute(window.location.pathname)
  );
  const [online, setOnline] = useState<boolean>(() => isEffectiveOnline());
  const [simOffline, setSimOfflineState] = useState<boolean>(() => getSimulatedOffline());
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [producerTab, setProducerTab] = useState<ProducerTab>('overview');
  const [roasterTab, setRoasterTab] = useState<RoasterTab>('overview');
  const [adminTab, setAdminTab] = useState<AdminTab>('overview');

  useEffect(() => {
    const syncNetwork = () => {
      setSimOfflineState(getSimulatedOffline());
      setOnline(isEffectiveOnline());
    };
    const handlePopState = () => {
      setPublicId(parsePublicRoute(window.location.pathname));
    };

    window.addEventListener('online', syncNetwork);
    window.addEventListener('offline', syncNetwork);
    window.addEventListener('popstate', handlePopState);
    const unsub = subscribeStore(() => {
      setUser(authAdapter.getCurrentUser());
      syncNetwork();
    });

    return () => {
      window.removeEventListener('online', syncNetwork);
      window.removeEventListener('offline', syncNetwork);
      window.removeEventListener('popstate', handlePopState);
      unsub();
    };
  }, []);

  const navigatePublic = (id: string) => {
    window.history.pushState({}, '', `/q/${encodeURIComponent(id)}`);
    setPublicId(id);
  };

  const navigateHome = () => {
    window.history.pushState({}, '', '/');
    setPublicId(null);
  };

  if (publicId) {
    return <PublicLotPage publicId={publicId} onBackToApp={navigateHome} />;
  }

  if (!user) {
    return (
      <AuthScreen
        lang={lang}
        onChangeLang={setLang}
        onAuthenticated={(authenticated) => {
          setUser(authenticated);
          setProducerTab('overview');
          setRoasterTab('overview');
          setAdminTab('overview');
        }}
        onOpenPublicDemo={navigatePublic}
      />
    );
  }

  const copy = internalCopy[lang];

  const handleToggleSimOffline = () => {
    const next = !simOffline;
    setSimulatedOffline(next);
    setSimOfflineState(next);
    setOnline(isEffectiveOnline());
  };

  const navItems =
    user.role === 'productor'
      ? [
          { id: 'overview', label: copy.nav.overview, icon: LayoutDashboard },
          { id: 'fincas', label: copy.nav.fincas, icon: MapIcon },
          { id: 'originLots', label: copy.nav.originLots, icon: Sprout },
          { id: 'offlineQueue', label: copy.nav.offlineQueue, icon: CloudOff },
        ]
      : user.role === 'tostador'
        ? [
            { id: 'overview', label: copy.nav.overview, icon: LayoutDashboard },
            { id: 'linkOrigin', label: copy.nav.linkOrigin, icon: Link2 },
            { id: 'roastLots', label: copy.nav.roastLots, icon: Flame },
            { id: 'stickers', label: copy.nav.stickers, icon: QrCode },
          ]
        : [
            { id: 'overview', label: copy.nav.overview, icon: LayoutDashboard },
            { id: 'approvalsOrigin', label: copy.nav.approvalsOrigin, icon: Sprout },
            { id: 'approvalsRoast', label: copy.nav.approvalsRoast, icon: ClipboardCheck },
          ];

  const activeNavId =
    user.role === 'productor'
      ? producerTab
      : user.role === 'tostador'
        ? roasterTab
        : adminTab;

  const handleSelectNav = (id: string) => {
    if (user.role === 'productor') setProducerTab(id as ProducerTab);
    else if (user.role === 'tostador') setRoasterTab(id as RoasterTab);
    else setAdminTab(id as AdminTab);
    setMobileMenuOpen(false);
  };

  const activeStepIndex =
    user.role === 'productor' ? 0 : user.role === 'tostador' ? 1 : 2;

  const sidebarContent = (
    <div className="flex flex-col h-full justify-between p-5 bg-white">
      <div className="space-y-6">
        {/* Brand */}
        <div className="flex items-center justify-between">
          <div className="flex items-baseline gap-2">
            <span className="font-display text-lg font-bold tracking-tight text-[#14261F]">
              GRANUM
            </span>
            <span className="text-xs font-medium text-[#5C6B66]">{copy.brandTag}</span>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden rounded-md p-1 text-[#5C6B66]"
            aria-label="Cerrar menú"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Role Identity */}
        <div className="rounded-lg border border-[rgba(20,38,31,0.09)] bg-[#F7F8F6] px-3.5 py-2.5 space-y-0.5">
          <div className="text-xs font-semibold text-[#14261F] truncate">{user.name}</div>
          <div className="text-[11px] text-[#5C6B66] truncate">
            {user.role.toUpperCase()} · {user.organization}
          </div>
        </div>

        {/* Navigation */}
        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeNavId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectNav(item.id)}
                className={`w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                  isActive
                    ? 'bg-[#E7F3EE] text-[#164F3E] font-semibold'
                    : 'text-[#5C6B66] hover:bg-[#F4F5F3] hover:text-[#14261F]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom controls */}
      <div className="space-y-3 pt-4 border-t border-[rgba(20,38,31,0.08)]">
        {/* Field test offline toggle (especially useful for Productor T01) */}
        <button
          type="button"
          onClick={handleToggleSimOffline}
          className={`w-full flex items-center justify-between rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
            !online
              ? 'border-[#B8892D]/40 bg-[#FBF5E8] text-[#B8892D]'
              : 'border-[rgba(20,38,31,0.12)] bg-white text-[#5C6B66] hover:text-[#14261F]'
          }`}
        >
          <span className="flex items-center gap-2 truncate">
            {online ? <Wifi className="w-3.5 h-3.5 text-[#2F9B6D]" /> : <WifiOff className="w-3.5 h-3.5" />}
            <span>{simOffline ? copy.simulateOnline : copy.simulateOffline}</span>
          </span>
        </button>

        <PWAInstallButton lang={lang} />

        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex items-center rounded-lg border border-[rgba(20,38,31,0.12)] bg-[#F4F5F3] p-0.5">
            {(['es', 'pt'] as const).map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => setLang(l)}
                className={`px-2 py-1 text-[11px] font-semibold rounded-md uppercase ${
                  lang === l ? 'bg-white text-[#14261F] shadow-xs' : 'text-[#5C6B66]'
                }`}
              >
                {l}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              authAdapter.logout();
              setUser(null);
            }}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5C6B66] hover:text-[#B43F3B]"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{copy.logout}</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex">
      {/* Desktop White Sidebar */}
      <aside className="hidden lg:block w-[256px] shrink-0 border-r border-[rgba(20,38,31,0.09)] bg-white no-print">
        <div className="sticky top-0 h-screen overflow-y-auto">{sidebarContent}</div>
      </aside>

      {/* Mobile/Tablet Sidebar Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div className="w-[264px] h-full border-r border-[rgba(20,38,31,0.09)] bg-white shadow-xl">
            {sidebarContent}
          </div>
          <div
            className="flex-1 bg-black/35"
            onClick={() => setMobileMenuOpen(false)}
          />
        </div>
      )}

      {/* Main Content Viewport */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="bg-white border-b border-[rgba(20,38,31,0.09)] px-6 py-3.5 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden rounded-lg border border-[rgba(20,38,31,0.12)] p-2 text-[#14261F]"
              aria-label="Abrir menú"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="text-xs text-[#5C6B66] truncate">
              <span>GRANUM</span>
              <span className="mx-2">/</span>
              <span className="capitalize">{user.role}</span>
              <span className="mx-2">/</span>
              <span className="font-semibold text-[#14261F]">
                {navItems.find((i) => i.id === activeNavId)?.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium text-[#5C6B66]">
              {online ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#2F9B6D]" />
                  <span>{copy.onlineBadge}</span>
                </>
              ) : (
                <>
                  <CloudOff className="w-3.5 h-3.5 text-[#B8892D]" />
                  <span className="text-[#B8892D]">{copy.offlineBadge}</span>
                </>
              )}
            </span>

            {user.role === 'admin' && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2E86AB]">
                <ShieldCheck className="w-4 h-4" />
                <span>Admin</span>
              </span>
            )}
          </div>
        </header>

        {/* Flow Status Strip + Active Workspace */}
        <main className="flex-1 max-w-[1200px] w-full mx-auto px-6 py-6 space-y-6">
          <section className="rounded-xl border border-[rgba(20,38,31,0.09)] bg-white px-5 py-3.5 no-print">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {copy.flowSteps.map((label, idx) => {
                const isCurrent = idx === activeStepIndex;
                return (
                  <div
                    key={label}
                    className={`flex items-center gap-2 text-xs ${
                      isCurrent ? 'font-semibold text-[#164F3E]' : 'text-[#5C6B66]'
                    }`}
                  >
                    <span
                      className={`w-5 h-5 rounded-md flex items-center justify-center font-mono text-[11px] tabular-nums shrink-0 ${
                        isCurrent
                          ? 'bg-[#164F3E] text-white'
                          : 'bg-[#F4F5F3] text-[#5C6B66]'
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <span className="truncate">{label.replace(/^0\d\.\s*/, '')}</span>
                  </div>
                );
              })}
            </div>
          </section>

          {user.role === 'productor' && (
            <ProducerWorkspace
              user={user}
              lang={lang}
              activeTab={producerTab}
              onSelectTab={setProducerTab}
              online={online}
            />
          )}

          {user.role === 'tostador' && (
            <RoasterWorkspace
              user={user}
              lang={lang}
              activeTab={roasterTab}
              onSelectTab={setRoasterTab}
              online={online}
              onOpenPublicPage={navigatePublic}
            />
          )}

          {user.role === 'admin' && (
            <AdminWorkspace
              user={user}
              lang={lang}
              activeTab={adminTab}
              onSelectTab={setAdminTab}
              onOpenPublicPage={navigatePublic}
            />
          )}
        </main>
      </div>
    </div>
  );
}
