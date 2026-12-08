import { useEffect, useState } from 'react';
import { CheckSquare, User as UserIcon, Shield, LogOut, Menu, X, Sun, Moon } from 'lucide-react';
import { api } from './api';
import type { UserProfile } from './types';
import { AuthGate } from './components/AuthGate';
import { HabitDashboard } from './components/HabitDashboard';
import { ProfileView } from './components/ProfileView';
import { AdminView } from './components/AdminView';

type ActiveTab = 'habits' | 'profile' | 'admin';

export default function App() {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [activeTab, setActiveTab] = useState<ActiveTab>('habits');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  async function handleLogout() {
    if (token) {
      await api.logout(token).catch(() => {});
    }
    setToken(null);
    setUser(null);
    setActiveTab('habits');
  }

  function toggleTheme() {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }

  if (!token || !user) {
    return (
      <AuthGate
        theme={theme}
        onToggleTheme={toggleTheme}
        onAuthenticated={(newToken, loggedUser) => {
          setToken(newToken);
          setUser(loggedUser);
          setActiveTab('habits');
        }}
      />
    );
  }

  const navItems: Array<{ id: ActiveTab; label: string; icon: typeof CheckSquare }> = [
    { id: 'habits', label: 'Dasbor Habit', icon: CheckSquare },
    { id: 'profile', label: 'Profil Saya', icon: UserIcon },
    ...(user.role === 'ADMIN'
      ? [{ id: 'admin' as const, label: 'Panel Admin', icon: Shield }]
      : []),
  ];

  function selectTab(tab: ActiveTab) {
    setActiveTab(tab);
    setMobileMenuOpen(false);
  }

  const initials = user.name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <div className="flex min-h-screen bg-[#f4f8f6] text-slate-900 dark:bg-[#07110e] dark:text-slate-100">
      {/* Desktop Botanical Forest Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col justify-between bg-[#07261d] text-emerald-50 lg:flex">
        <div>
          <div className="border-b border-emerald-900/70 px-5 py-4.5">
            <span className="text-base font-bold tracking-tight text-white">
              Naomi Habit Tracker
            </span>
          </div>

          <nav className="space-y-1.5 p-3">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectTab(item.id)}
                  className={`flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-all duration-150 whitespace-nowrap active:scale-[0.98] ${
                    isActive
                      ? 'bg-emerald-500 text-slate-950 shadow-sm'
                      : 'text-emerald-100/80 hover:bg-emerald-900/60 hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="border-t border-emerald-900/70 p-4">
          <div className="flex items-center justify-between gap-2.5">
            <div className="flex min-w-0 items-center gap-2.5">
              {user.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt={user.name}
                  referrerPolicy="no-referrer"
                  className="h-9 w-9 shrink-0 rounded-full border border-emerald-700 object-cover"
                />
              ) : (
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-xs font-bold text-emerald-200">
                  {initials || 'U'}
                </div>
              )}
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-white">{user.name}</p>
                <p className="truncate text-xs text-emerald-300/80">
                  @{user.username} · {user.role}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-lg border border-emerald-800 p-2 text-emerald-200 transition-colors hover:bg-emerald-900 hover:text-white active:scale-95"
              title="Keluar"
              aria-label="Keluar"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        >
          <aside
            className="flex h-full w-64 flex-col justify-between bg-[#07261d] p-4 text-emerald-50"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <div className="mb-4 flex items-center justify-between border-b border-emerald-900/70 pb-3">
                <span className="text-base font-bold text-white">Naomi Habit Tracker</span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg p-1 text-emerald-200 hover:bg-emerald-900"
                  aria-label="Tutup menu"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <nav className="space-y-1.5">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => selectTab(item.id)}
                      className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                        isActive
                          ? 'bg-emerald-500 text-slate-950'
                          : 'text-emerald-100/80 hover:bg-emerald-900/60'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      {item.label}
                    </button>
                  );
                })}
              </nav>
            </div>
            <div className="border-t border-emerald-900/70 pt-4">
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-emerald-800 px-3 py-2 text-xs font-medium text-emerald-100 hover:bg-emerald-900"
              >
                <LogOut className="h-3.5 w-3.5" />
                Keluar
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-4 border-b border-emerald-900/10 bg-white/90 px-6 py-3.5 backdrop-blur-xs dark:border-emerald-950 dark:bg-slate-900/90">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg border border-slate-200 p-2 text-slate-600 transition-colors hover:bg-slate-100 lg:hidden dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              aria-label="Buka menu navigasi"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="text-sm text-slate-500 dark:text-slate-400">
              <span>Naomi Habit Tracker</span>
              <span className="mx-2" aria-hidden="true">/</span>
              <span className="font-semibold text-emerald-800 dark:text-emerald-300">
                {navItems.find((n) => n.id === activeTab)?.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden text-xs text-slate-500 sm:inline dark:text-slate-400">
              {user.name} · {user.role}
            </span>
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-all duration-150 hover:border-emerald-300 hover:bg-emerald-50 active:scale-95 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-emerald-700 dark:hover:bg-slate-700 whitespace-nowrap"
              aria-label={theme === 'light' ? 'Aktifkan mode gelap' : 'Aktifkan mode terang'}
            >
              {theme === 'light' ? (
                <>
                  <Moon className="h-3.5 w-3.5 text-emerald-700" />
                  Mode Gelap
                </>
              ) : (
                <>
                  <Sun className="h-3.5 w-3.5 text-amber-400" />
                  Mode Terang
                </>
              )}
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 p-6">
          {activeTab === 'habits' && <HabitDashboard token={token} />}
          {activeTab === 'profile' && (
            <ProfileView token={token} user={user} onUserUpdated={setUser} />
          )}
          {activeTab === 'admin' && user.role === 'ADMIN' && <AdminView token={token} />}
        </main>
      </div>
    </div>
  );
}
