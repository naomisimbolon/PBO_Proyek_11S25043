import { useState, type FormEvent } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowRight,
  Eye,
  EyeOff,
  Flame,
  CheckCircle2,
  Plus,
  Minus,
  Sparkles,
  Sun,
  Moon,
} from 'lucide-react';
import { api } from '../api';
import type { UserProfile } from '../types';

interface AuthGateProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onAuthenticated: (token: string, user: UserProfile) => void;
}

type ShowcaseTab = 'target' | 'streak' | 'ai';

export function AuthGate({ theme, onToggleTheme, onAuthenticated }: AuthGateProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [showcase, setShowcase] = useState<ShowcaseTab>('target');
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [demoWater, setDemoWater] = useState(1);
  const [demoFocus, setDemoFocus] = useState(1);
  const [activeBarDay, setActiveBarDay] = useState('Min');
  const [selectedAiPrompt, setSelectedAiPrompt] = useState(0);

  const aiSamples = [
    {
      prompt: 'Belajar fokus & coding',
      title: 'Deep Coding Clean Architecture 45 Menit',
      meta: 'Belajar · Harian · Target 1/hari',
      accent: 'from-sky-500 to-indigo-500',
    },
    {
      prompt: 'Kesehatan & energi pagi',
      title: 'Lari Pagi 30 Menit & Hidrasi 8 Gelas',
      meta: 'Kesehatan · Mingguan · Target 3/minggu',
      accent: 'from-emerald-500 to-teal-500',
    },
    {
      prompt: 'Tenang & minim screen time',
      title: 'Mindfulness & Jurnal Malam Tanpa Layar',
      meta: 'Mindfulness · Harian · Target 1/hari',
      accent: 'from-amber-500 to-orange-500',
    },
  ];

  const streakBars = [
    { day: 'Sen', val: 65, logs: 3 },
    { day: 'Sel', val: 100, logs: 5 },
    { day: 'Rab', val: 50, logs: 2 },
    { day: 'Kam', val: 85, logs: 4 },
    { day: 'Jum', val: 100, logs: 5 },
    { day: 'Sab', val: 80, logs: 4 },
    { day: 'Min', val: 100, logs: 6 },
  ];

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mode === 'register') {
        const res = await api.register({ name, username, password });
        onAuthenticated(res.token, res.user);
      } else {
        const res = await api.login({ username, password });
        onAuthenticated(res.token, res.user);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Autentikasi gagal');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative min-h-screen overflow-x-clip bg-[#f3f8f5] text-slate-900 dark:bg-[#07110e] dark:text-slate-100">
      {/* Ambient emerald + warm sun glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[520px] bg-[radial-gradient(ellipse_75%_60%_at_20%_0%,rgba(16,185,129,0.20),transparent_70%),radial-gradient(ellipse_55%_50%_at_85%_10%,rgba(245,158,11,0.12),transparent_70%)] dark:bg-[radial-gradient(ellipse_75%_60%_at_20%_0%,rgba(16,185,129,0.16),transparent_70%),radial-gradient(ellipse_55%_50%_at_85%_10%,rgba(245,158,11,0.09),transparent_70%)]"
      />

      <header className="relative border-b border-emerald-950/10 bg-white/85 backdrop-blur-sm dark:border-emerald-900/40 dark:bg-slate-900/85">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-6 py-4">
          <span className="text-lg font-bold tracking-tight text-emerald-950 whitespace-nowrap shrink-0 dark:text-white">
            Naomi Habit Tracker
          </span>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
            <button
              type="button"
              onClick={() => setShowcase('target')}
              className={`border-b-2 pb-0.5 transition-colors whitespace-nowrap shrink-0 ${
                showcase === 'target'
                  ? 'border-emerald-600 text-emerald-700 dark:border-emerald-400 dark:text-emerald-300'
                  : 'border-transparent hover:text-emerald-700 dark:hover:text-emerald-300'
              }`}
            >
              Target Harian
            </button>
            <button
              type="button"
              onClick={() => setShowcase('streak')}
              className={`border-b-2 pb-0.5 transition-colors whitespace-nowrap shrink-0 ${
                showcase === 'streak'
                  ? 'border-emerald-600 text-emerald-700 dark:border-emerald-400 dark:text-emerald-300'
                  : 'border-transparent hover:text-emerald-700 dark:hover:text-emerald-300'
              }`}
            >
              Pelacakan Streak
            </button>
            <button
              type="button"
              onClick={() => setShowcase('ai')}
              className={`border-b-2 pb-0.5 transition-colors whitespace-nowrap shrink-0 ${
                showcase === 'ai'
                  ? 'border-emerald-600 text-emerald-700 dark:border-emerald-400 dark:text-emerald-300'
                  : 'border-transparent hover:text-emerald-700 dark:hover:text-emerald-300'
              }`}
            >
              Generator AI
            </button>
          </nav>

          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError(null);
            }}
            className="rounded-lg bg-gradient-to-r from-emerald-600 to-teal-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition-all duration-150 hover:from-emerald-700 hover:to-teal-700 active:scale-95 whitespace-nowrap shrink-0"
          >
            Buat Akun
          </button>
        </div>
      </header>

      <main className="relative mx-auto grid max-w-6xl grid-cols-1 items-start gap-10 px-6 py-10 lg:grid-cols-12 lg:py-12">
        {/* Left Editorial Hero + Interactive Playground */}
        <div className="space-y-6 lg:col-span-7">
          <div className="relative overflow-hidden rounded-2xl border border-emerald-950/10 bg-[#07261d] shadow-md dark:border-emerald-900/50">
            {!heroImgFailed ? (
              <img
                src="/src/assets/images/hero_botanical_routine_1796392857789.jpg"
                alt="Rutinitas pagi produktif dengan jurnal kebiasaan"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="h-60 w-full object-cover sm:h-68"
              />
            ) : (
              <div className="h-60 w-full bg-gradient-to-br from-emerald-900 via-teal-800 to-emerald-950 sm:h-68" />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-[#041d15]/95 via-[#041d15]/55 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-6 text-white">
              <p className="text-xs font-semibold tracking-wide text-emerald-300">
                Pelacakan Kebiasaan Harian & Mingguan
              </p>
              <h1 className="mt-1.5 text-2xl font-bold tracking-tight sm:text-3xl lg:text-4xl">
                Bangun rutinitas terbaik Anda dengan target terukur & streak visual.
              </h1>
            </div>
          </div>

          {/* Interactive Playground */}
          <div className="rounded-2xl border border-emerald-950/10 bg-white/95 p-5 shadow-xs dark:border-emerald-900/50 dark:bg-slate-900/90">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3 dark:border-slate-800">
              <div className="flex items-center gap-1 rounded-lg bg-emerald-50 p-1 dark:bg-emerald-950/60">
                {(
                  [
                    { id: 'target', label: 'Simulasi Progres' },
                    { id: 'streak', label: 'Grafik Streak' },
                    { id: 'ai', label: 'Pratinjau AI' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setShowcase(tab.id)}
                    className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-all duration-150 whitespace-nowrap ${
                      showcase === tab.id
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'text-emerald-900 hover:bg-emerald-100/70 dark:text-emerald-200 dark:hover:bg-emerald-900/50'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Coba interaksi langsung
              </span>
            </div>

            <AnimatePresence mode="wait">
              {showcase === 'target' && (
                <motion.div
                  key="target"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.16 }}
                  className="grid grid-cols-1 gap-3 sm:grid-cols-2"
                >
                  {/* Sample Card 1 */}
                  <div className="rounded-xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50/70 to-white p-4 dark:border-emerald-900/60 dark:from-emerald-950/40 dark:to-slate-900">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                          Kesehatan · Harian
                        </p>
                        <p className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-white">
                          Hidrasi Air 8 Gelas
                        </p>
                      </div>
                      <CheckCircle2
                        className={`h-5 w-5 shrink-0 transition-colors ${
                          demoWater >= 2
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-slate-300 dark:text-slate-600'
                        }`}
                      />
                    </div>
                    <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-emerald-100 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all duration-200"
                        style={{ width: `${Math.min(100, Math.round((demoWater / 2) * 100))}%` }}
                      />
                    </div>
                    <div className="mt-3 flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 font-mono-tabular text-xs font-semibold text-amber-600 dark:text-amber-400">
                        <Flame className="h-3.5 w-3.5" />
                        Streak {demoWater >= 2 ? 6 : 5}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setDemoWater((c) => Math.max(0, c - 1))}
                          disabled={demoWater === 0}
                          className="rounded-md border border-slate-200 bg-white p-1.5 text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                          aria-label="Kurangi hidrasi"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="font-mono-tabular w-9 text-center text-xs font-semibold">
                          {demoWater}/2
                        </span>
                        <button
                          type="button"
                          onClick={() => setDemoWater((c) => Math.min(4, c + 1))}
                          className="rounded-md bg-emerald-600 p-1.5 text-white transition-transform hover:bg-emerald-700 active:scale-90"
                          aria-label="Tambah hidrasi"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Sample Card 2 */}
                  <div className="rounded-xl border border-sky-200/80 bg-gradient-to-br from-sky-50/70 to-white p-4 dark:border-sky-900/60 dark:from-sky-950/30 dark:to-slate-900">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold text-sky-700 dark:text-sky-400">
                          Belajar · Harian
                        </p>
                        <p className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-white">
                          Deep Coding 45 Menit
                        </p>
                      </div>
                      <CheckCircle2
                        className={`h-5 w-5 shrink-0 transition-colors ${
                          demoFocus >= 1
                            ? 'text-sky-600 dark:text-sky-400'
                            : 'text-slate-300 dark:text-slate-600'
                        }`}
                      />
                    </div>
                    <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-sky-100 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-sky-500 to-indigo-500 transition-all duration-200"
                        style={{ width: `${Math.min(100, demoFocus * 100)}%` }}
                      />
                    </div>
                    <div className="mt-3 flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 font-mono-tabular text-xs font-semibold text-amber-600 dark:text-amber-400">
                        <Flame className="h-3.5 w-3.5" />
                        Streak {demoFocus >= 1 ? 4 : 3}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setDemoFocus((c) => Math.max(0, c - 1))}
                          disabled={demoFocus === 0}
                          className="rounded-md border border-slate-200 bg-white p-1.5 text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                          aria-label="Kurangi sesi fokus"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="font-mono-tabular w-9 text-center text-xs font-semibold">
                          {demoFocus}/1
                        </span>
                        <button
                          type="button"
                          onClick={() => setDemoFocus((c) => Math.min(3, c + 1))}
                          className="rounded-md bg-sky-600 p-1.5 text-white transition-transform hover:bg-sky-700 active:scale-90"
                          aria-label="Tambah sesi fokus"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {showcase === 'streak' && (
                <motion.div
                  key="streak"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.16 }}
                  className="space-y-3"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                      Grafik Aktivitas Mingguan
                    </span>
                    <span className="font-mono-tabular font-semibold text-emerald-700 dark:text-emerald-400">
                      {activeBarDay}:{' '}
                      {streakBars.find((b) => b.day === activeBarDay)?.logs ?? 0} habit selesai
                    </span>
                  </div>
                  <div className="grid grid-cols-7 gap-2">
                    {streakBars.map((bar) => {
                      const active = activeBarDay === bar.day;
                      return (
                        <button
                          key={bar.day}
                          type="button"
                          onClick={() => setActiveBarDay(bar.day)}
                          className="group flex flex-col items-center gap-1.5 focus:outline-none"
                        >
                          <div className="flex h-16 w-full items-end overflow-hidden rounded-lg bg-emerald-50 p-1 dark:bg-slate-800">
                            <div
                              className={`w-full rounded-sm transition-all duration-200 ${
                                active
                                  ? 'bg-gradient-to-t from-amber-500 to-amber-300'
                                  : 'bg-gradient-to-t from-emerald-600 to-teal-400 group-hover:from-emerald-500'
                              }`}
                              style={{ height: `${bar.val}%` }}
                            />
                          </div>
                          <span
                            className={`font-mono-tabular text-[11px] ${
                              active
                                ? 'font-bold text-amber-600 dark:text-amber-400'
                                : 'text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            {bar.day}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </motion.div>
              )}

              {showcase === 'ai' && (
                <motion.div
                  key="ai"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.16 }}
                  className="space-y-3"
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    {aiSamples.map((sample, idx) => (
                      <button
                        key={sample.prompt}
                        type="button"
                        onClick={() => setSelectedAiPrompt(idx)}
                        className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                          selectedAiPrompt === idx
                            ? 'bg-teal-600 text-white'
                            : 'bg-teal-50 text-teal-800 hover:bg-teal-100 dark:bg-teal-950/60 dark:text-teal-200'
                        }`}
                      >
                        {sample.prompt}
                      </button>
                    ))}
                  </div>
                  <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/60">
                    <div
                      className={`mb-2.5 h-1.5 w-20 rounded-full bg-gradient-to-r ${aiSamples[selectedAiPrompt].accent}`}
                    />
                    <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 dark:text-teal-300">
                      <Sparkles className="h-3.5 w-3.5" />
                      Pratinjau Hasil AI
                    </p>
                    <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">
                      {aiSamples[selectedAiPrompt].title}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {aiSamples[selectedAiPrompt].meta}
                    </p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Right Elevated Auth Card */}
        <div className="lg:col-span-5">
          <div className="overflow-hidden rounded-2xl border border-emerald-950/10 bg-white shadow-md dark:border-emerald-900/50 dark:bg-slate-900">
            <div className="h-1.5 w-full bg-gradient-to-r from-emerald-500 via-teal-500 to-amber-400" />
            <div className="p-6">
              <div className="mb-5 flex items-center justify-between gap-3">
                <div className="flex flex-1 items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
                  <button
                    type="button"
                    onClick={() => {
                      setMode('login');
                      setError(null);
                    }}
                    className={`flex-1 rounded-md px-3 py-1.5 text-xs font-semibold transition-all duration-150 whitespace-nowrap ${
                      mode === 'login'
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                    }`}
                  >
                    Masuk
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('register');
                      setError(null);
                    }}
                    className={`flex-1 rounded-md px-3 py-1.5 text-xs font-semibold transition-all duration-150 whitespace-nowrap ${
                      mode === 'register'
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                    }`}
                  >
                    Daftar User
                  </button>
                </div>

                <button
                  type="button"
                  onClick={onToggleTheme}
                  className="rounded-lg border border-slate-200 p-2 text-slate-600 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  title={theme === 'light' ? 'Mode Gelap' : 'Mode Terang'}
                  aria-label={theme === 'light' ? 'Aktifkan mode gelap' : 'Aktifkan mode terang'}
                >
                  {theme === 'light' ? (
                    <Moon className="h-4 w-4 text-emerald-700" />
                  ) : (
                    <Sun className="h-4 w-4 text-amber-400" />
                  )}
                </button>
              </div>

              <div className="mb-4">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  {mode === 'login' ? 'Masuk ke Ruang Kebiasaan' : 'Buat Akun Baru'}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {mode === 'login'
                    ? 'Masukkan username dan kata sandi untuk melacak progres Anda.'
                    : 'Mulai catat habit harian & mingguan Anda secara gratis.'}
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                {error && (
                  <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300">
                    {error}
                  </div>
                )}

                {mode === 'register' && (
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200">
                      Nama Lengkap
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Naomi Simbolon"
                      className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 transition-colors focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </div>
                )}

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200">
                    Username
                  </label>
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="admin"
                    autoComplete="username"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 transition-colors focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200">
                    Kata Sandi
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Masukkan kata sandi"
                      autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                      className="w-full rounded-lg border border-slate-200 bg-white py-2 pr-10 pl-3.5 text-sm text-slate-900 transition-colors focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-slate-400 transition-colors hover:text-slate-700 dark:hover:text-slate-200"
                      aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-emerald-600 to-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-all duration-150 hover:from-emerald-700 hover:to-teal-700 active:scale-[0.98] disabled:opacity-50"
                >
                  {loading
                    ? 'Memproses...'
                    : mode === 'register'
                      ? 'Daftar & Mulai Melacak'
                      : 'Masuk ke Dasbor'}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
