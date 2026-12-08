import { useState, type FormEvent } from 'react';
import { Sparkles, X, Check } from 'lucide-react';
import { api } from '../api';
import type { HabitFrequency, HabitSuggestion } from '../types';

interface AiGeneratorModalProps {
  token: string;
  onClose: () => void;
  onSaved: () => void;
}

const QUICK_PROMPTS = [
  'Konsisten belajar coding 1 jam tiap hari dan olahraga 3x seminggu',
  'Bangun pagi, hidrasi cukup, dan kurangi screen time sebelum tidur',
  'Produktivitas kerja fokus tanpa distraksi dan review catatan mingguan',
];

export function AiGeneratorModal({ token, onClose, onSaved }: AiGeneratorModalProps) {
  const [prompt, setPrompt] = useState('');
  const [suggestions, setSuggestions] = useState<HabitSuggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleGenerate(e: FormEvent) {
    e.preventDefault();
    if (!prompt.trim()) return;
    setError(null);
    setLoading(true);
    try {
      const res = await api.generateAiHabits(token, prompt);
      setSuggestions(res.suggestions.map((item) => ({ ...item, selected: true })));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghasilkan rekomendasi habit');
    } finally {
      setLoading(false);
    }
  }

  function updateItem(index: number, patch: Partial<HabitSuggestion>) {
    setSuggestions((prev) => prev.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  }

  async function handleSaveSelected() {
    const selected = suggestions.filter((s) => s.selected && s.title.trim().length > 0);
    if (selected.length === 0) {
      setError('Pilih minimal satu rekomendasi habit untuk disimpan.');
      return;
    }
    setError(null);
    setSaving(true);
    try {
      await api.batchCreateHabits(
        token,
        selected.map(({ title, description, category, frequency, targetCount }) => ({
          title,
          description,
          category,
          frequency,
          targetCount,
        }))
      );
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan rekomendasi habit');
    } finally {
      setSaving(false);
    }
  }

  const selectedCount = suggestions.filter((s) => s.selected).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-xl border border-emerald-950/15 bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between gap-4 border-b border-slate-200 pb-3 dark:border-slate-800">
          <div>
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
              Generate Habit dengan AI
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Tuliskan tujuan Anda, tinjau pratinjau hasil AI, lalu simpan yang dipilih ke daftar
              habit.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
            aria-label="Tutup dialog"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleGenerate} className="space-y-3">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200">
              Tujuan atau Fokus Kebiasaan
            </label>
            <textarea
              rows={3}
              required
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Contoh: Saya ingin lebih konsisten belajar Clean Architecture, olahraga ringan 3 kali seminggu, dan mengurangi screen time malam hari."
              className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Contoh cepat:
            </span>
            {QUICK_PROMPTS.map((example, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setPrompt(example)}
                className="rounded-md border border-teal-200 bg-teal-50/70 px-2.5 py-1 text-xs text-teal-800 transition-colors hover:bg-teal-100 dark:border-teal-800 dark:bg-teal-950/50 dark:text-teal-200 dark:hover:bg-teal-900/70"
              >
                Inspirasi {idx + 1}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Hasil akan ditampilkan sebagai pratinjau yang dapat Anda ubah sebelum disimpan.
            </span>
            <button
              type="submit"
              disabled={loading || !prompt.trim()}
              className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-emerald-600 to-teal-600 px-4 py-2 text-sm font-semibold text-white transition-all duration-150 hover:from-emerald-700 hover:to-teal-700 active:scale-95 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <Sparkles className="h-4 w-4" />
              {loading ? 'Menyusun Rekomendasi...' : 'Generate Preview'}
            </button>
          </div>
        </form>

        {error && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300">
            {error}
          </div>
        )}

        {loading && (
          <div className="mt-6 space-y-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-24 animate-pulse rounded-lg border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-800"
              />
            ))}
          </div>
        )}

        {!loading && suggestions.length > 0 && (
          <div className="mt-6 space-y-3 border-t border-slate-200 pt-5 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
                Pratinjau Rekomendasi ({selectedCount} dari {suggestions.length} dipilih)
              </h4>
            </div>

            <div className="space-y-3">
              {suggestions.map((item, index) => (
                <div
                  key={index}
                  className={`rounded-lg border p-4 transition-all duration-150 ${
                    item.selected
                      ? 'border-emerald-300 bg-emerald-50/40 dark:border-emerald-800 dark:bg-emerald-950/30'
                      : 'border-slate-200 bg-white opacity-70 dark:border-slate-800 dark:bg-slate-900'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <button
                      type="button"
                      onClick={() => updateItem(index, { selected: !item.selected })}
                      className={`mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors ${
                        item.selected
                          ? 'border-emerald-600 bg-emerald-600 text-white'
                          : 'border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-800'
                      }`}
                      aria-label={item.selected ? 'Batalkan pilihan' : 'Pilih habit'}
                    >
                      {item.selected && <Check className="h-3.5 w-3.5" />}
                    </button>

                    <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-12">
                      <div className="sm:col-span-6">
                        <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-slate-400">
                          Judul
                        </label>
                        <input
                          type="text"
                          value={item.title}
                          onChange={(e) => updateItem(index, { title: e.target.value })}
                          className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-slate-400">
                          Kategori
                        </label>
                        <input
                          type="text"
                          value={item.category}
                          onChange={(e) => updateItem(index, { category: e.target.value })}
                          className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-slate-400">
                          Frekuensi
                        </label>
                        <select
                          value={item.frequency}
                          onChange={(e) =>
                            updateItem(index, { frequency: e.target.value as HabitFrequency })
                          }
                          className="w-full rounded-md border border-slate-200 bg-white px-2 py-1.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                        >
                          <option value="DAILY">Harian</option>
                          <option value="WEEKLY">Mingguan</option>
                        </select>
                      </div>
                      <div className="sm:col-span-1">
                        <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-slate-400">
                          Target
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={item.targetCount}
                          onChange={(e) =>
                            updateItem(index, {
                              targetCount: Math.max(1, Number(e.target.value) || 1),
                            })
                          }
                          className="font-mono-tabular w-full rounded-md border border-slate-200 bg-white px-2 py-1.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                        />
                      </div>
                      <div className="sm:col-span-12">
                        <input
                          type="text"
                          value={item.description}
                          onChange={(e) => updateItem(index, { description: e.target.value })}
                          placeholder="Deskripsi habit"
                          className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={saving || selectedCount === 0}
                onClick={handleSaveSelected}
                className="rounded-lg bg-gradient-to-r from-emerald-600 to-teal-600 px-4 py-2 text-sm font-semibold text-white transition-all duration-150 hover:from-emerald-700 hover:to-teal-700 active:scale-95 disabled:opacity-50 whitespace-nowrap"
              >
                {saving ? 'Menyimpan...' : `Simpan ${selectedCount} Habit ke Database`}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
