import React, { useEffect } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { QrCode, Scan, History, LayoutDashboard, Wrench, Settings, Download } from 'lucide-react';
import { Toast } from '../components/Toast';
import { OfflineBadge } from '../components/OfflineBadge';
import { useUIStore } from '../stores/useUIStore';
import { useSettingsStore } from '../stores/useSettingsStore';

const navItems = [
  { path: '/scanner', label: 'Scanner', icon: Scan },
  { path: '/generator', label: 'Generator', icon: QrCode },
  { path: '/logs', label: 'History', icon: History },
  { path: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { path: '/tools', label: 'Tools', icon: Wrench },
  { path: '/settings', label: 'Settings', icon: Settings },
];

const pageDetails: Record<string, { title: string; description: string }> = {
  '/scanner': { title: 'Scan a code', description: 'Point your camera at a QR code or choose an image to scan.' },
  '/generator': { title: 'Create a code', description: 'Turn links, contact details, and other information into a QR code.' },
  '/logs': { title: 'Scan history', description: 'Find, organize, and export your saved scans.' },
  '/dashboard': { title: 'Your activity', description: 'A quick overview of your scans and generated codes.' },
  '/tools': { title: 'Helpful tools', description: 'Encode, decode, compare, or work with text locally.' },
  '/settings': { title: 'Settings', description: 'Adjust scanning preferences and manage your local data.' },
};

export const Layout: React.FC = () => {
  const { isPwaInstallable, deferredPrompt, setPwaInstallable } = useUIStore();
  const { loadSettings } = useSettingsStore();
  const location = useLocation();
  const page = pageDetails[location.pathname] || pageDetails['/scanner'];

  useEffect(() => {
    loadSettings();

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setPwaInstallable(true, e);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
  }, [loadSettings, setPwaInstallable]);

  const handleInstallPWA = async () => {
    if (deferredPrompt && typeof (deferredPrompt as { prompt?: () => Promise<void> }).prompt === 'function') {
      await (deferredPrompt as { prompt: () => Promise<void> }).prompt();
    }
  };

  const navClass = (isActive: boolean, mobile = false) =>
    `flex items-center rounded-xl font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
      mobile ? 'min-w-0 flex-1 flex-col gap-1 px-1 py-2 text-[10px]' : 'gap-2 px-3 py-2 text-sm'
    } ${
      isActive
        ? 'bg-cyan-400/10 text-cyan-300'
        : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-100'
    }`;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 selection:bg-cyan-300 selection:text-slate-950">
      <OfflineBadge />

      <header className="sticky top-0 z-40 border-b border-slate-800 bg-slate-950/95 px-4 backdrop-blur">
        <div className="mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-4">
          <div className="flex shrink-0 items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-300 text-slate-950">
              <QrCode className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm font-bold tracking-tight text-white">QR Desk</p>
              <p className="hidden text-xs text-slate-400 sm:block">Private by design · works offline</p>
            </div>
          </div>

          <nav aria-label="Main navigation" className="hidden items-center gap-1 md:flex">
            {navItems.map(({ path, label, icon: Icon }) => (
              <NavLink
                key={path}
                to={path}
                end
                className={({ isActive }) => navClass(isActive)}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>

          {isPwaInstallable && (
            <button
              onClick={handleInstallPWA}
              className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-cyan-300 px-3 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-cyan-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Install app</span>
              <span className="sm:hidden">Install</span>
            </button>
          )}
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl px-4 pb-24 pt-7 sm:px-6 md:pb-10">
        <div className="mb-6">
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">{page.title}</h1>
          <p className="mt-1.5 max-w-2xl text-sm leading-6 text-slate-400">{page.description}</p>
        </div>
        <Outlet />
      </main>

      <nav aria-label="Mobile navigation" className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-800 bg-slate-950/95 px-2 pb-[env(safe-area-inset-bottom)] pt-1.5 backdrop-blur md:hidden">
        <div className="mx-auto flex max-w-lg items-stretch">
          {navItems.map(({ path, label, icon: Icon }) => (
            <NavLink
              key={path}
              to={path}
              end
              className={({ isActive }) => navClass(isActive, true)}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span className="truncate">{label}</span>
            </NavLink>
          ))}
        </div>
      </nav>

      <Toast />
    </div>
  );
};
