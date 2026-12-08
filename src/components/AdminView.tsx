import { useState, useEffect } from 'react';
import { Eye, Flame, ZoomIn } from 'lucide-react';
import { api } from '../api';
import type { HabitWithProgress, UserProfile } from '../types';
import { ImageZoomModal } from './ImageZoomModal';

interface AdminViewProps {
  token: string;
}

export function AdminView({ token }: AdminViewProps) {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);
  const [userHabits, setUserHabits] = useState<HabitWithProgress[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [loadingHabits, setLoadingHabits] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [zoomImage, setZoomImage] = useState<{ title: string; url: string } | null>(null);

  useEffect(() => {
    api
      .adminListUsers(token)
      .then((res) => {
        setUsers(res.users);
        if (res.users.length > 0) {
          inspectUser(res.users[0]);
        }
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Gagal memuat daftar user'))
      .finally(() => setLoadingUsers(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  async function inspectUser(u: UserProfile) {
    setSelectedUser(u);
    setLoadingHabits(true);
    setError(null);
    try {
      const res = await api.adminGetUserHabits(token, u.id);
      setUserHabits(res.habits);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat habit pengguna');
    } finally {
      setLoadingHabits(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Panel Admin — Daftar Pengguna & Inspeksi
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Data habit pengguna lain ditampilkan dalam mode read-only. Habit pribadi Admin tetap
          dikelola di Dasbor Habit.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="border-b border-slate-200 px-4 py-3 dark:border-slate-800">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Pengguna Terdaftar
            </h2>
          </div>

          {loadingUsers ? (
            <div className="space-y-2 p-4">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-12 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800"
                />
              ))}
            </div>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {users.map((u) => {
                const active = selectedUser?.id === u.id;
                return (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => inspectUser(u)}
                    className={`flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors ${
                      active
                        ? 'bg-emerald-50/80 dark:bg-emerald-950/50'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                        {u.name}
                      </p>
                      <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                        @{u.username} · {u.role}
                      </p>
                    </div>
                    <span className="font-mono-tabular inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 shrink-0 dark:text-emerald-400">
                      <Eye className="h-3.5 w-3.5" />
                      {u.habitCount ?? 0} habit
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
          <div className="border-b border-slate-200 px-4 py-3 dark:border-slate-800">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              {selectedUser
                ? `Habit Milik ${selectedUser.name} (Read-Only)`
                : 'Pilih pengguna untuk melihat habit'}
            </h2>
          </div>

          <div className="p-4">
            {loadingHabits ? (
              <div className="space-y-3">
                {[1, 2].map((n) => (
                  <div
                    key={n}
                    className="h-20 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800"
                  />
                ))}
              </div>
            ) : userHabits.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">
                Pengguna ini belum memiliki habit yang tercatat.
              </p>
            ) : (
              <div className="space-y-3">
                {userHabits.map(({ habit, periodCount, currentStreak, bestStreak }) => (
                  <div
                    key={habit.id}
                    className="flex items-start gap-3 rounded-lg border border-slate-200 p-3.5 transition-colors hover:border-emerald-300 dark:border-slate-800 dark:hover:border-emerald-800"
                  >
                    {habit.coverImageUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          setZoomImage({ title: habit.title, url: habit.coverImageUrl! })
                        }
                        className="group relative h-14 w-16 shrink-0 overflow-hidden rounded-md border border-slate-200 dark:border-slate-700"
                      >
                        <img
                          src={habit.coverImageUrl}
                          alt={habit.title}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                        <span className="absolute right-1 bottom-1 rounded bg-slate-950/70 p-0.5 text-white opacity-0 group-hover:opacity-100">
                          <ZoomIn className="h-3 w-3" />
                        </span>
                      </button>
                    )}

                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        {habit.title}
                      </p>
                      {habit.description && (
                        <p className="text-xs text-slate-600 dark:text-slate-300">
                          {habit.description}
                        </p>
                      )}
                      <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-medium text-emerald-700 dark:text-emerald-400">
                          {habit.category}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{habit.frequency === 'DAILY' ? 'Harian' : 'Mingguan'}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">
                          Progres {periodCount}/{habit.targetCount}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 font-mono-tabular text-amber-600 dark:text-amber-400">
                          <Flame className="h-3 w-3" />
                          Streak {currentStreak} (Terbaik {bestStreak})
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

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
