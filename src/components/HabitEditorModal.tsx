import { useState, type FormEvent, type ChangeEvent } from 'react';
import { Upload, X, Trash2 } from 'lucide-react';
import { api } from '../api';
import type { Habit, HabitFrequency } from '../types';

const PRESET_COVERS = [
  {
    label: 'Lari Pagi',
    url: '/src/assets/images/habit_morning_run_1796390008134.jpg',
  },
  {
    label: 'Membaca',
    url: '/src/assets/images/habit_deep_reading_1796390008342.jpg',
  },
  {
    label: 'Fokus Kerja',
    url: '/src/assets/images/habit_coding_focus_1796390007621.jpg',
  },
  {
    label: 'Hidrasi',
    url: '/src/assets/images/habit_mindful_hydration_1796390009416.jpg',
  },
  {
    label: 'Mindfulness',
    url: '/src/assets/images/habit_mindfulness_calm_1796392857721.jpg',
  },
];

const CATEGORY_PRESETS = ['Kesehatan', 'Belajar', 'Produktivitas', 'Mindfulness', 'Keuangan'];

interface HabitEditorModalProps {
  token: string;
  existingHabit: Habit | null;
  onClose: () => void;
  onSaved: () => void;
}

export function HabitEditorModal({
  token,
  existingHabit,
  onClose,
  onSaved,
}: HabitEditorModalProps) {
  const [title, setTitle] = useState(existingHabit?.title ?? '');
  const [description, setDescription] = useState(existingHabit?.description ?? '');
  const [category, setCategory] = useState(existingHabit?.category ?? 'Produktivitas');
  const [frequency, setFrequency] = useState<HabitFrequency>(
    existingHabit?.frequency ?? 'DAILY'
  );
  const [targetCount, setTargetCount] = useState(existingHabit?.targetCount ?? 1);
  const [coverImageUrl, setCoverImageUrl] = useState<string | null>(
    existingHabit?.coverImageUrl ?? null
  );
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploading(true);
    try {
      const res = await api.uploadCover(token, file);
      setCoverImageUrl(res.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengunggah gambar');
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const payload = {
        title,
        description,
        category,
        frequency,
        targetCount: Math.max(1, targetCount),
        coverImageUrl,
      };
      if (existingHabit) {
        await api.updateHabit(token, existingHabit.id, payload);
      } else {
        await api.createHabit(token, payload);
      }
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan habit');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-emerald-950/15 bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-center justify-between gap-4 border-b border-slate-200 pb-3 dark:border-slate-800">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
            {existingHabit ? 'Edit Habit' : 'Buat Habit Baru'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
            aria-label="Tutup dialog"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300">
              {error}
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200">
              Judul Habit
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Membaca buku teknis 20 halaman"
              className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200">
              Deskripsi
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Langkah singkat pelaksanaan atau catatan target"
              className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200">
                Kategori
              </label>
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Kesehatan"
                className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200">
                Frekuensi
              </label>
              <select
                value={frequency}
                onChange={(e) => setFrequency(e.target.value as HabitFrequency)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="DAILY">Harian</option>
                <option value="WEEKLY">Mingguan</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200">
                Target / Periode
              </label>
              <input
                type="number"
                min={1}
                max={99}
                value={targetCount}
                onChange={(e) => setTargetCount(Math.max(1, Number(e.target.value) || 1))}
                className="font-mono-tabular w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {CATEGORY_PRESETS.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  category === cat
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="space-y-3 border-t border-slate-200 pt-4 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
                Gambar Sampul (Opsional)
              </span>
              {coverImageUrl && (
                <button
                  type="button"
                  onClick={() => setCoverImageUrl(null)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:text-red-700 dark:text-red-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Hapus Gambar
                </button>
              )}
            </div>

            {coverImageUrl && (
              <img
                src={coverImageUrl}
                alt="Pratinjau sampul"
                referrerPolicy="no-referrer"
                className="h-32 w-full rounded-lg border border-slate-200 object-cover dark:border-slate-700"
              />
            )}

            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
              <label className="flex h-14 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-slate-300 bg-slate-50 text-[11px] font-medium text-slate-600 transition-colors hover:border-emerald-500 hover:bg-emerald-50/50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                <Upload className="h-3.5 w-3.5" />
                {uploading ? '...' : 'Unggah'}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  className="hidden"
                  onChange={handleFileChange}
                  disabled={uploading}
                />
              </label>

              {PRESET_COVERS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setCoverImageUrl(preset.url)}
                  className={`group relative h-14 overflow-hidden rounded-lg border transition-all ${
                    coverImageUrl === preset.url
                      ? 'border-2 border-emerald-600 ring-2 ring-emerald-500/30'
                      : 'border-slate-200 opacity-85 hover:opacity-100 dark:border-slate-700'
                  }`}
                  title={preset.label}
                >
                  <img
                    src={preset.url}
                    alt={preset.label}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-150 group-hover:scale-105"
                  />
                  <span className="absolute inset-x-0 bottom-0 bg-slate-950/65 px-1 py-0.5 text-[10px] font-medium text-white truncate">
                    {preset.label}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving || uploading}
              className="rounded-lg bg-gradient-to-r from-emerald-600 to-teal-600 px-4 py-2 text-sm font-semibold text-white transition-all duration-150 hover:from-emerald-700 hover:to-teal-700 active:scale-95 disabled:opacity-50 whitespace-nowrap"
            >
              {saving ? 'Menyimpan...' : 'Simpan Habit'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
