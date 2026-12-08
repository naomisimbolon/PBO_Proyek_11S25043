import { useState, useEffect, useCallback, useMemo } from 'react';
import { motion } from 'motion/react';
import {
  Plus,
  Minus,
  Sparkles,
  Search,
  Pencil,
  Trash2,
  Flame,
  CheckCircle2,
  Circle,
  ZoomIn,
  CalendarDays,
  LayoutGrid,
  List,
  MessageSquarePlus,
  Image as ImageIcon,
} from 'lucide-react';
import { api } from '../api';
import type { Habit, HabitFrequency, HabitStatusFilter, HabitWithProgress } from '../types';
import { HabitEditorModal } from './HabitEditorModal';
import { AiGeneratorModal } from './AiGeneratorModal';
import { ImageZoomModal } from './ImageZoomModal';

interface HabitDashboardProps {
  token: string;
}

interface CategoryTheme {
  bar: string;
  ring: string;
  accentText: string;
  softBg: string;
  banner: string;
}

function getCategoryTheme(category: string): CategoryTheme {
  const key = category.trim().toLowerCase();
  if (key.includes('belajar') || key.includes('study') || key.includes('baca')) {
    return {
      bar: 'from-sky-500 to-indigo-500',
      ring: 'stroke-sky-500 dark:stroke-sky-400',
      accentText: 'text-sky-700 dark:text-sky-400',
      softBg: 'bg-sky-50 text-sky-800 dark:bg-sky-950/60 dark:text-sky-200',
      banner: 'from-sky-700 via-indigo-700 to-slate-900',
    };
  }
  if (key.includes('produkt') || key.includes('kerja') || key.includes('fokus')) {
    return {
      bar: 'from-amber-500 to-orange-500',
      ring: 'stroke-amber-500 dark:stroke-amber-400',
      accentText: 'text-amber-700 dark:text-amber-400',
      softBg: 'bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-200',
      banner: 'from-amber-600 via-orange-600 to-amber-900',
    };
  }
  if (key.includes('mindful') || key.includes('tenang') || key.includes('medit')) {
    return {
      bar: 'from-teal-500 to-cyan-500',
      ring: 'stroke-teal-500 dark:stroke-teal-400',
      accentText: 'text-teal-700 dark:text-teal-400',
      softBg: 'bg-teal-50 text-teal-800 dark:bg-teal-950/60 dark:text-teal-200',
      banner: 'from-teal-700 via-cyan-700 to-slate-900',
    };
  }
  if (key.includes('uang') || key.includes('finan')) {
    return {
      bar: 'from-violet-500 to-indigo-500',
      ring: 'stroke-violet-500 dark:stroke-violet-400',
      accentText: 'text-violet-700 dark:text-violet-400',
      softBg: 'bg-violet-50 text-violet-800 dark:bg-violet-950/60 dark:text-violet-200',
      banner: 'from-violet-700 via-indigo-700 to-slate-900',
    };
  }
  return {
    bar: 'from-emerald-500 to-teal-500',
    ring: 'stroke-emerald-500 dark:stroke-emerald-400',
    accentText: 'text-emerald-700 dark:text-emerald-400',
    softBg: 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200',
    banner: 'from-emerald-700 via-teal-700 to-emerald-950',
  };
}

function getLastNDays(anchorYyyyMmDd: string, count: number): Array<{ date: string; shortLabel: string }> {
  const [y, m, d] = anchorYyyyMmDd.split('-').map(Number);
  const anchor = Number.isFinite(y) ? new Date(y, m - 1, d) : new Date();
  const dayNames = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
  const result: Array<{ date: string; shortLabel: string }> = [];
  for (let offset = -(count - 1); offset <= 0; offset++) {
    const dt = new Date(anchor);
    dt.setDate(anchor.getDate() + offset);
    const yyyy = dt.getFullYear();
    const mm = String(dt.getMonth() + 1).padStart(2, '0');
    const dd = String(dt.getDate()).padStart(2, '0');
    result.push({
      date: `${yyyy}-${mm}-${dd}`,
      shortLabel: offset === 0 ? 'Hari ini' : dayNames[dt.getDay()],
    });
  }
  return result;
}

function HeroCircularGauge({ pct }: { pct: number }) {
  const radius = 30;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (Math.min(100, Math.max(0, pct)) / 100) * circumference;
  return (
    <div className="relative flex h-20 w-20 shrink-0 items-center justify-center">
      <svg className="h-20 w-20 -rotate-90" viewBox="0 0 72 72" aria-hidden="true">
        <circle
          cx="36"
          cy="36"
          r={radius}
          fill="none"
          strokeWidth="6"
          className="stroke-emerald-900/80"
        />
        <circle
          cx="36"
          cy="36"
          r={radius}
          fill="none"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          className="stroke-emerald-400 transition-all duration-300"
        />
      </svg>
      <span className="font-mono-tabular absolute text-sm font-bold text-white">{pct}%</span>
    </div>
  );
}

export function HabitDashboard({ token }: HabitDashboardProps) {
  const [habits, setHabits] = useState<HabitWithProgress[]>([]);
  const [todayDate, setTodayDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<HabitStatusFilter>('ALL');
  const [frequencyFilter, setFrequencyFilter] = useState<'ALL' | HabitFrequency>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  const [editingHabit, setEditingHabit] = useState<Habit | null | undefined>(undefined);
  const [showAiModal, setShowAiModal] = useState(false);
  const [zoomImage, setZoomImage] = useState<{ title: string; url: string } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [noteOpenId, setNoteOpenId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  const loadHabits = useCallback(async () => {
    setError(null);
    try {
      const res = await api.listHabits(token, {
        status: statusFilter,
        frequency: frequencyFilter,
        q: searchQuery,
      });
      setHabits(res.habits);
      if (res.today) setTodayDate(res.today);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat daftar habit');
    } finally {
      setLoading(false);
    }
  }, [token, statusFilter, frequencyFilter, searchQuery]);

  useEffect(() => {
    loadHabits();
  }, [loadHabits]);

  async function handleIncrement(habitId: string, customNote?: string) {
    setBusyId(habitId);
    try {
      await api.incrementLog(token, habitId, customNote?.trim() || undefined);
      setNoteDraft('');
      setNoteOpenId(null);
      await loadHabits();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mencatat progres');
    } finally {
      setBusyId(null);
    }
  }

  async function handleDecrement(habitId: string) {
    setBusyId(habitId);
    try {
      await api.decrementLog(token, habitId);
      await loadHabits();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengurangi progres');
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(habitId: string) {
    setBusyId(habitId);
    try {
      await api.deleteHabit(token, habitId);
      await loadHabits();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus habit');
    } finally {
      setBusyId(null);
    }
  }

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const item of habits) {
      if (item.habit.category) set.add(item.habit.category);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [habits]);

  const visibleHabits = useMemo(() => {
    if (categoryFilter === 'ALL') return habits;
    return habits.filter((h) => h.habit.category === categoryFilter);
  }, [habits, categoryFilter]);

  const last7Days = useMemo(() => getLastNDays(todayDate, 7), [todayDate]);
  const last14Days = useMemo(() => getLastNDays(todayDate, 14), [todayDate]);

  const weeklyBarData = useMemo(() => {
    const dayCounts = new Map<string, number>();
    for (const item of habits) {
      for (const log of item.recentLogs) {
        dayCounts.set(log.logDate, (dayCounts.get(log.logDate) ?? 0) + log.completedCount);
      }
    }
    const maxCount = Math.max(1, ...last7Days.map((d) => dayCounts.get(d.date) ?? 0));
    return last7Days.map((d) => {
      const count = dayCounts.get(d.date) ?? 0;
      return {
        ...d,
        count,
        heightPct: count === 0 ? 10 : Math.max(20, Math.round((count / maxCount) * 100)),
      };
    });
  }, [habits, last7Days]);

  const totalHabits = visibleHabits.length;
  const doneTodayCount = visibleHabits.filter((h) => h.completedToday).length;
  const completionRate = totalHabits > 0 ? Math.round((doneTodayCount / totalHabits) * 100) : 0;
  const topStreak = visibleHabits.reduce((max, h) => Math.max(max, h.currentStreak), 0);

  const milestoneText =
    totalHabits === 0
      ? 'Tambahkan habit pertama Anda untuk mulai melacak.'
      : doneTodayCount === totalHabits
        ? 'Luar biasa! Semua target habit hari ini sudah tuntas.'
        : doneTodayCount > 0
          ? `${totalHabits - doneTodayCount} habit lagi untuk menuntaskan target hari ini.`
          : 'Mulai catat satu habit hari ini untuk menjaga momentum.';

  return (
    <div className="space-y-6">
      {/* Page Title & Action Row */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Dasbor Habit Saya
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Urutan terbaru di atas. Pantau progres harian, heatmap 14 hari, dan rekor streak Anda.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setShowAiModal(true)}
            className="inline-flex items-center gap-2 rounded-lg border border-teal-200 bg-teal-50 px-4 py-2 text-sm font-semibold text-teal-800 transition-all duration-150 hover:bg-teal-100 active:scale-95 dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-200 dark:hover:bg-teal-900/70 whitespace-nowrap shrink-0"
          >
            <Sparkles className="h-4 w-4 text-teal-600 dark:text-teal-400" />
            Generate AI
          </button>
          <button
            type="button"
            onClick={() => setEditingHabit(null)}
            className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-emerald-600 to-teal-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition-all duration-150 hover:from-emerald-700 hover:to-teal-700 active:scale-95 whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            Habit Baru
          </button>
        </div>
      </div>

      {/* Forest Emerald Focal Overview Hero Banner */}
      <section className="overflow-hidden rounded-2xl bg-gradient-to-br from-[#06291f] via-[#09382b] to-[#0e4a3a] p-6 text-white shadow-md">
        <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
          <div className="flex items-center gap-5 lg:col-span-7">
            <HeroCircularGauge pct={completionRate} />
            <div className="min-w-0 space-y-1.5">
              <p className="font-mono-tabular text-xs font-medium text-emerald-300">
                Ringkasan Progres · {todayDate}
              </p>
              <h2 className="text-lg font-bold text-white sm:text-xl">
                {doneTodayCount} dari {totalHabits} habit selesai hari ini
              </h2>
              <p className="text-sm text-emerald-100/85">{milestoneText}</p>
              <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-emerald-200">
                <span className="inline-flex items-center gap-1.5 font-mono-tabular font-semibold text-amber-300">
                  <Flame className="h-4 w-4" />
                  Streak Tertinggi: {topStreak} periode
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-tabular">{categories.length} Kategori Aktif</span>
              </div>
            </div>
          </div>

          {/* Interactive 7-Day Bar Chart inside Hero */}
          <div className="rounded-xl bg-black/20 p-4 lg:col-span-5">
            <div className="mb-2.5 flex items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-100">
                <CalendarDays className="h-3.5 w-3.5 text-emerald-300" />
                Aktivitas 7 Hari
              </span>
              <span className="font-mono-tabular text-emerald-200">
                {selectedDay
                  ? `${selectedDay}: ${weeklyBarData.find((b) => b.date === selectedDay)?.count ?? 0} log`
                  : 'Klik batang hari'}
              </span>
            </div>
            <div className="grid grid-cols-7 items-end gap-2">
              {weeklyBarData.map((bar) => {
                const isSelected = selectedDay === bar.date;
                return (
                  <button
                    key={bar.date}
                    type="button"
                    onClick={() => setSelectedDay(isSelected ? null : bar.date)}
                    className="group flex flex-col items-center gap-1 focus:outline-none"
                    title={`${bar.date}: ${bar.count} log tercatat`}
                  >
                    <div className="flex h-14 w-full items-end overflow-hidden rounded-md bg-emerald-950/70 p-0.5 transition-colors group-hover:bg-emerald-900/80">
                      <div
                        className={`w-full rounded-xs transition-all duration-200 ${
                          bar.count === 0
                            ? 'bg-emerald-800/40'
                            : isSelected
                              ? 'bg-amber-400'
                              : 'bg-gradient-to-t from-emerald-500 to-teal-300 group-hover:from-emerald-400 group-hover:to-teal-200'
                        }`}
                        style={{ height: `${bar.heightPct}%` }}
                      />
                    </div>
                    <span
                      className={`font-mono-tabular text-[10px] ${
                        isSelected ? 'font-bold text-amber-300' : 'text-emerald-200/80'
                      }`}
                    >
                      {bar.shortLabel}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Filter, Category, View Mode & Search Toolbar */}
      <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
            {(
              [
                { id: 'ALL', label: 'Semua' },
                { id: 'NOT_DONE_TODAY', label: 'Belum Selesai' },
                { id: 'DONE_TODAY', label: 'Sudah Selesai' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-all duration-150 whitespace-nowrap shrink-0 ${
                  statusFilter === tab.id
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-1 flex-wrap items-center gap-2.5 lg:justify-end">
            <select
              value={frequencyFilter}
              onChange={(e) => setFrequencyFilter(e.target.value as 'ALL' | HabitFrequency)}
              aria-label="Filter frekuensi"
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="ALL">Semua Frekuensi</option>
              <option value="DAILY">Harian</option>
              <option value="WEEKLY">Mingguan</option>
            </select>

            <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari judul atau kategori..."
                className="w-full rounded-lg border border-slate-200 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 transition-colors focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            {/* Grid / List View Switcher */}
            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  viewMode === 'grid'
                    ? 'bg-white text-emerald-700 shadow-xs dark:bg-emerald-600 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
                }`}
                aria-label="Tampilan grid kartu"
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                Kartu
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  viewMode === 'list'
                    ? 'bg-white text-emerald-700 shadow-xs dark:bg-emerald-600 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
                }`}
                aria-label="Tampilan daftar ringkas"
              >
                <List className="h-3.5 w-3.5" />
                Daftar
              </button>
            </div>
          </div>
        </div>

        {/* Category Filter Buttons */}
        {categories.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-3 dark:border-slate-800">
            <span className="mr-1 text-xs font-medium text-slate-500 dark:text-slate-400">
              Kategori:
            </span>
            <button
              type="button"
              onClick={() => setCategoryFilter('ALL')}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                categoryFilter === 'ALL'
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              Semua
            </button>
            {categories.map((cat) => {
              const ct = getCategoryTheme(cat);
              const active = categoryFilter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(active ? 'ALL' : cat)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                    active
                      ? ct.softBg
                      : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300">
          {error}
        </div>
      )}

      {/* Habit Cards / List */}
      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {[1, 2, 3, 4].map((idx) => (
            <div
              key={idx}
              className="h-56 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
            />
          ))}
        </div>
      ) : visibleHabits.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900">
          <p className="text-base font-semibold text-slate-900 dark:text-white">
            Belum ada habit yang sesuai filter saat ini
          </p>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-500 dark:text-slate-400">
            Buat habit baru secara manual atau gunakan fitur Generate AI untuk menyusun daftar
            kebiasaan otomatis dari tujuan Anda.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setShowAiModal(true)}
              className="inline-flex items-center gap-2 rounded-lg border border-teal-200 bg-teal-50 px-4 py-2 text-sm font-medium text-teal-800 hover:bg-teal-100 dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-200"
            >
              <Sparkles className="h-4 w-4" />
              Generate AI
            </button>
            <button
              type="button"
              onClick={() => setEditingHabit(null)}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700"
            >
              <Plus className="h-4 w-4" />
              Buat Habit Pertama
            </button>
          </div>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {visibleHabits.map((item, idx) => {
            const { habit, periodCount, completedToday, currentStreak, bestStreak, recentLogs } =
              item;
            const pct = Math.min(100, Math.round((periodCount / habit.targetCount) * 100));
            const periodLabel = habit.frequency === 'DAILY' ? 'hari ini' : 'minggu ini';
            const isBusy = busyId === habit.id;
            const imgFailed = brokenImages[habit.id];
            const theme = getCategoryTheme(habit.category);
            const showNoteBox = noteOpenId === habit.id;

            return (
              <motion.article
                key={habit.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.18, delay: Math.min(idx * 0.03, 0.15) }}
                className={`flex flex-col justify-between overflow-hidden rounded-2xl border bg-white transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md dark:bg-slate-900 ${
                  completedToday
                    ? 'border-emerald-300 dark:border-emerald-700'
                    : 'border-slate-200 hover:border-emerald-300 dark:border-slate-800 dark:hover:border-emerald-800'
                }`}
              >
                <div>
                  {/* Cover Media or Rich Category Gradient Header */}
                  {habit.coverImageUrl ? (
                    <div className="group relative h-36 w-full overflow-hidden bg-slate-100 dark:bg-slate-800">
                      {imgFailed ? (
                        <div
                          className={`flex h-full w-full items-center justify-center bg-gradient-to-br ${theme.banner} text-white`}
                        >
                          <ImageIcon className="h-8 w-8 opacity-75" />
                        </div>
                      ) : (
                        <img
                          src={habit.coverImageUrl}
                          alt={habit.title}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setBrokenImages((prev) => ({ ...prev, [habit.id]: true }))
                          }
                          onClick={() =>
                            setZoomImage({ title: habit.title, url: habit.coverImageUrl! })
                          }
                          className="h-full w-full cursor-pointer object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      )}
                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
                      <button
                        type="button"
                        onClick={() =>
                          setZoomImage({ title: habit.title, url: habit.coverImageUrl! })
                        }
                        className="absolute top-3 right-3 rounded-lg bg-black/50 p-1.5 text-white opacity-0 backdrop-blur-xs transition-opacity group-hover:opacity-100 hover:bg-black/75"
                        title="Perbesar gambar sampul"
                        aria-label="Perbesar gambar sampul"
                      >
                        <ZoomIn className="h-4 w-4" />
                      </button>
                      <div className="pointer-events-none absolute inset-x-4 bottom-3 flex items-end justify-between gap-3 text-white">
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-emerald-200">
                            {habit.category} · {habit.frequency === 'DAILY' ? 'Harian' : 'Mingguan'}
                          </p>
                          <h3 className="truncate text-base font-bold text-white">{habit.title}</h3>
                        </div>
                        <span className="font-mono-tabular inline-flex items-center gap-1 text-xs font-bold text-amber-300 shrink-0">
                          <Flame className="h-4 w-4" />
                          {currentStreak}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div
                      className={`relative flex items-end justify-between gap-3 bg-gradient-to-r ${theme.banner} px-5 py-4 text-white`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-white/80">
                          {habit.category} · {habit.frequency === 'DAILY' ? 'Harian' : 'Mingguan'}
                        </p>
                        <h3 className="mt-0.5 truncate text-base font-bold text-white">
                          {habit.title}
                        </h3>
                      </div>
                      <span className="font-mono-tabular inline-flex items-center gap-1 text-xs font-bold text-amber-300 shrink-0">
                        <Flame className="h-4 w-4" />
                        {currentStreak}
                      </span>
                    </div>
                  )}

                  {/* Body: Description + Progress + 14-Day Heatmap */}
                  <div className="space-y-3.5 p-4">
                    {habit.description && (
                      <p className="line-clamp-2 text-sm text-slate-600 dark:text-slate-300">
                        {habit.description}
                      </p>
                    )}

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-200">
                          {completedToday ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                          ) : (
                            <Circle className="h-4 w-4 text-slate-300 dark:text-slate-600" />
                          )}
                          {completedToday ? 'Target Tercapai' : 'Sedang Berjalan'}
                        </span>
                        <span className="font-mono-tabular font-semibold text-slate-700 dark:text-slate-200">
                          {periodCount}/{habit.targetCount} {periodLabel} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div
                          className={`h-full rounded-full bg-gradient-to-r ${theme.bar} transition-all duration-300`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>

                    {/* 14-Day Heatmap Strip */}
                    <div>
                      <div className="mb-1.5 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                        <span>Konsistensi 14 Hari</span>
                        <span className="font-mono-tabular">Rekor terbaik: {bestStreak}</span>
                      </div>
                      <div className="grid grid-cols-14 gap-1">
                        {last14Days.map((d) => {
                          const log = recentLogs.find((l) => l.logDate === d.date);
                          const cnt = log?.completedCount ?? 0;
                          const met = cnt >= habit.targetCount;
                          return (
                            <div
                              key={d.date}
                              title={`${d.date}: ${cnt}/${habit.targetCount}${log?.note ? ` — ${log.note}` : ''}`}
                              className={`h-4 rounded-xs transition-transform duration-150 hover:scale-125 ${
                                met
                                  ? 'bg-emerald-500 dark:bg-emerald-400'
                                  : cnt > 0
                                    ? 'bg-teal-300 dark:bg-teal-600'
                                    : 'bg-slate-100 dark:bg-slate-800'
                              }`}
                            />
                          );
                        })}
                      </div>
                    </div>

                    {showNoteBox && (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          handleIncrement(habit.id, noteDraft);
                        }}
                        className="flex items-center gap-2 border-t border-slate-100 pt-3 dark:border-slate-800"
                      >
                        <input
                          type="text"
                          value={noteDraft}
                          onChange={(e) => setNoteDraft(e.target.value)}
                          placeholder="Catatan singkat hari ini (opsional)..."
                          className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                        />
                        <button
                          type="submit"
                          disabled={isBusy}
                          className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 whitespace-nowrap"
                        >
                          Simpan Log
                        </button>
                      </form>
                    )}
                  </div>
                </div>

                {/* Card Footer Actions */}
                <div className="flex items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/70 px-4 py-3 dark:border-slate-800 dark:bg-slate-900/60">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={isBusy || item.todayCount === 0}
                      onClick={() => handleDecrement(habit.id)}
                      className="rounded-lg border border-slate-200 bg-white p-2 text-slate-700 transition-colors hover:bg-slate-100 active:scale-95 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                      title="Kurangi 1 log hari ini"
                      aria-label="Kurangi 1 log hari ini"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleIncrement(habit.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-emerald-600 to-teal-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition-all duration-150 hover:from-emerald-700 hover:to-teal-700 active:scale-95 disabled:opacity-50 whitespace-nowrap"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Catat Log
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setNoteOpenId(showNoteBox ? null : habit.id);
                        setNoteDraft('');
                      }}
                      className={`rounded-lg border p-2 transition-colors ${
                        showNoteBox
                          ? 'border-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                      title="Catat log dengan catatan"
                      aria-label="Catat log dengan catatan"
                    >
                      <MessageSquarePlus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => setEditingHabit(habit)}
                      className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:text-white"
                      title="Edit habit"
                      aria-label="Edit habit"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleDelete(habit.id)}
                      className="rounded-lg border border-red-200 bg-white p-2 text-red-600 transition-colors hover:bg-red-50 dark:border-red-900/60 dark:bg-slate-800 dark:text-red-400 dark:hover:bg-red-950/50"
                      title="Hapus habit"
                      aria-label="Hapus habit"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      ) : (
        <div className="space-y-3">
          {visibleHabits.map((item) => {
            const { habit, periodCount, completedToday, currentStreak, bestStreak } = item;
            const pct = Math.min(100, Math.round((periodCount / habit.targetCount) * 100));
            const periodLabel = habit.frequency === 'DAILY' ? 'hari ini' : 'minggu ini';
            const isBusy = busyId === habit.id;
            const theme = getCategoryTheme(habit.category);
            const imgFailed = brokenImages[habit.id];

            return (
              <article
                key={habit.id}
                className={`flex flex-col gap-4 rounded-xl border p-4 transition-all duration-150 lg:flex-row lg:items-center lg:justify-between ${
                  completedToday
                    ? 'border-emerald-300 bg-emerald-50/40 dark:border-emerald-800 dark:bg-emerald-950/25'
                    : 'border-slate-200 bg-white hover:border-emerald-300 dark:border-slate-800 dark:bg-slate-900'
                }`}
              >
                <div className="flex min-w-0 flex-1 items-start gap-4">
                  {habit.coverImageUrl ? (
                    <button
                      type="button"
                      onClick={() =>
                        setZoomImage({ title: habit.title, url: habit.coverImageUrl! })
                      }
                      className="group relative h-16 w-20 shrink-0 overflow-hidden rounded-lg border border-slate-200 dark:border-slate-700"
                    >
                      {imgFailed ? (
                        <div
                          className={`flex h-full w-full items-center justify-center bg-gradient-to-br ${theme.banner} text-white`}
                        >
                          <ImageIcon className="h-5 w-5" />
                        </div>
                      ) : (
                        <img
                          src={habit.coverImageUrl}
                          alt={habit.title}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setBrokenImages((prev) => ({ ...prev, [habit.id]: true }))
                          }
                          className="h-full w-full object-cover"
                        />
                      )}
                    </button>
                  ) : null}

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-2">
                      {completedToday ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <Circle className="h-4 w-4 shrink-0 text-slate-300 dark:text-slate-600" />
                      )}
                      <h3 className="truncate text-base font-semibold text-slate-900 dark:text-white">
                        {habit.title}
                      </h3>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className={`font-semibold ${theme.accentText}`}>{habit.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{habit.frequency === 'DAILY' ? 'Harian' : 'Mingguan'}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">
                        {periodCount}/{habit.targetCount} {periodLabel} ({pct}%)
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 font-mono-tabular text-amber-600 dark:text-amber-400">
                        <Flame className="h-3.5 w-3.5" />
                        Streak {currentStreak} (Terbaik {bestStreak})
                      </span>
                    </div>
                    <div className="h-1.5 w-full max-w-sm overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className={`h-full rounded-full bg-gradient-to-r ${theme.bar}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleIncrement(habit.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 active:scale-95 disabled:opacity-50 whitespace-nowrap"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Catat Log
                  </button>
                  <button
                    type="button"
                    disabled={isBusy || item.todayCount === 0}
                    onClick={() => handleDecrement(habit.id)}
                    className="rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200"
                    aria-label="Kurangi 1 log hari ini"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => setEditingHabit(habit)}
                    className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleDelete(habit.id)}
                    className="rounded-lg border border-red-200 px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 dark:border-red-900/60 dark:text-red-400"
                  >
                    Hapus
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {editingHabit !== undefined && (
        <HabitEditorModal
          token={token}
          existingHabit={editingHabit}
          onClose={() => setEditingHabit(undefined)}
          onSaved={() => {
            setEditingHabit(undefined);
            loadHabits();
          }}
        />
      )}

      {showAiModal && (
        <AiGeneratorModal
          token={token}
          onClose={() => setShowAiModal(false)}
          onSaved={() => {
            setShowAiModal(false);
            loadHabits();
          }}
        />
      )}

      {zoomImage && (
        <ImageZoomModal
          title={zoomImage.title}
          imageUrl={zoomImage.url}
          onClose={() => setZoomImage(null)}
        />
      )}
    </div>
  );
}
