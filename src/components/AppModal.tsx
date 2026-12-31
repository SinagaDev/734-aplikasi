import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ImagePlus, Trash2, X } from 'lucide-react';
import { uploadImage } from '../api';
import type { AppAccent, AppFormPayload, AppItem } from '../types';
import { ACCENT_OPTIONS, AppIconDisplay, ICON_CHOICES } from './Icons';

interface AppModalProps {
  open: boolean;
  app: AppItem | null;
  categories: string[];
  onClose: () => void;
  onSave: (payload: AppFormPayload, existingId?: string) => Promise<void>;
}

const DEFAULT_FORM: AppFormPayload = {
  name: '',
  url: 'http://10.29.4.101:',
  description: '',
  category: 'Pengawasan',
  badge: '',
  icon: 'layout-dashboard',
  iconImage: '',
  coverImage: '',
  accent: 'navy',
  openInNewTab: true,
  visible: true,
};

const MAX_UPLOAD_BYTES = 2 * 1024 * 1024;

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Gagal membaca file.'));
    reader.readAsDataURL(file);
  });
}

export function AppModal({ open, app, categories, onClose, onSave }: AppModalProps) {
  const [form, setForm] = useState<AppFormPayload>(DEFAULT_FORM);
  const [saving, setSaving] = useState(false);
  const [uploadingField, setUploadingField] = useState<'icon' | 'cover' | null>(null);
  const [error, setError] = useState('');
  const iconInputRef = useRef<HTMLInputElement | null>(null);
  const coverInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setError('');
    if (app) {
      setForm({
        name: app.name,
        url: app.url,
        description: app.description,
        category: app.category,
        badge: app.badge ?? '',
        icon: app.icon,
        iconImage: app.iconImage ?? '',
        coverImage: app.coverImage ?? '',
        accent: app.accent,
        openInNewTab: app.openInNewTab,
        visible: app.visible,
      });
    } else {
      setForm({
        ...DEFAULT_FORM,
        category: categories[0] ?? 'Umum',
      });
    }
  }, [open, app, categories]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleImageUpload = async (field: 'icon' | 'cover', file: File | undefined) => {
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setError('Gambar harus berupa file PNG, JPG, atau WebP.');
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setError('Ukuran gambar maksimal 2 MB.');
      return;
    }
    setError('');
    setUploadingField(field);
    try {
      const dataUrl = await readFileAsDataUrl(file);
      const res = await uploadImage(dataUrl);
      if (field === 'icon') {
        setForm((prev) => ({ ...prev, iconImage: res.url }));
      } else {
        setForm((prev) => ({ ...prev, coverImage: res.url }));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengunggah gambar.');
    } finally {
      setUploadingField(null);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const trimmedName = form.name.trim();
    const trimmedUrl = form.url.trim();
    if (!trimmedName) {
      setError('Nama aplikasi wajib diisi.');
      return;
    }
    try {
      const parsed = new URL(trimmedUrl);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        setError('URL harus diawali http:// atau https://.');
        return;
      }
    } catch {
      setError('Format URL tidak valid (contoh: http://10.29.4.101:8000/).');
      return;
    }

    setSaving(true);
    try {
      await onSave(
        {
          ...form,
          name: trimmedName,
          url: trimmedUrl,
          category: form.category.trim() || 'Umum',
          badge: form.badge?.trim() || undefined,
          description: form.description.trim(),
          iconImage: form.iconImage?.trim() || undefined,
          coverImage: form.coverImage?.trim() || undefined,
        },
        app?.id,
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan aplikasi.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-[2px] p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="app-modal-title"
        className="w-full max-w-xl bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
      >
        <div className="shrink-0 flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50/70">
          <div className="flex items-center gap-3">
            <AppIconDisplay
              icon={form.icon}
              iconImage={form.iconImage || undefined}
              accent={form.accent}
              name={form.name || 'Aplikasi'}
              size="sm"
            />
            <div>
              <h2 id="app-modal-title" className="text-base font-bold text-slate-900">
                {app ? `Edit ${app.name}` : 'Tambah Menu Aplikasi'}
              </h2>
              <p className="text-xs text-slate-500">
                Perubahan langsung tampil di seluruh komputer kantor.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
          <div className="flex-1 min-h-0 overflow-y-auto px-6 py-5 space-y-4">
            {error && (
              <div className="px-3.5 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Nama Aplikasi *
                </label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="Contoh: SIPPAT"
                  maxLength={80}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#0A2145]/20 focus:border-[#0A2145]"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Label Singkat (Opsional)
                </label>
                <input
                  type="text"
                  value={form.badge ?? ''}
                  onChange={(e) => setForm((p) => ({ ...p, badge: e.target.value }))}
                  placeholder="Contoh: v0.9.9 / Internal"
                  maxLength={32}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#0A2145]/20 focus:border-[#0A2145]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Alamat URL / IP & Port *
              </label>
              <input
                type="url"
                value={form.url}
                onChange={(e) => setForm((p) => ({ ...p, url: e.target.value }))}
                placeholder="http://10.29.4.101:8000/"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 font-mono-num text-sm focus:outline-none focus:ring-2 focus:ring-[#0A2145]/20 focus:border-[#0A2145]"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Kategori Menu
              </label>
              <input
                type="text"
                list="portal-category-suggestions"
                value={form.category}
                onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                placeholder="Pengawasan, Penerimaan, Layanan..."
                maxLength={40}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#0A2145]/20 focus:border-[#0A2145]"
              />
              <datalist id="portal-category-suggestions">
                {Array.from(
                  new Set(['Pengawasan', 'Penerimaan', 'Pelaporan', 'Layanan', 'Umum', ...categories]),
                ).map((cat) => (
                  <option key={cat} value={cat} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Deskripsi Singkat
              </label>
              <textarea
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                placeholder="Penjelasan singkat fungsi aplikasi..."
                rows={2}
                maxLength={260}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#0A2145]/20 focus:border-[#0A2145] resize-none"
              />
            </div>

            {/* Card Cover Banner Upload */}
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <label className="text-xs font-semibold text-slate-700 block">
                    Gambar Banner Kartu (Opsional)
                  </label>
                  <p className="text-[11px] text-slate-500">
                    Muncul di bagian atas kartu tampilan Grid (PNG/JPG/WebP, maks. 2 MB).
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {form.coverImage && (
                    <button
                      type="button"
                      onClick={() => setForm((p) => ({ ...p, coverImage: '' }))}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="w-3 h-3" />
                      Hapus
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => coverInputRef.current?.click()}
                    disabled={uploadingField !== null}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-[11px] font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                  >
                    <ImagePlus className="w-3.5 h-3.5" />
                    {uploadingField === 'cover' ? 'Mengunggah...' : 'Upload Banner'}
                  </button>
                  <input
                    ref={coverInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      void handleImageUpload('cover', e.target.files?.[0]);
                      e.target.value = '';
                    }}
                  />
                </div>
              </div>
              {form.coverImage && (
                <div className="h-24 w-full rounded-lg overflow-hidden border border-slate-200 bg-white">
                  <img
                    src={form.coverImage}
                    alt="Preview banner kartu"
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-slate-700">Warna Aksen</label>
              </div>
              <div className="flex flex-wrap gap-2">
                {ACCENT_OPTIONS.map((opt) => {
                  const selected = form.accent === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setForm((p) => ({ ...p, accent: opt.id as AppAccent }))}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-all ${
                        selected
                          ? 'border-[#0A2145] bg-[#0A2145]/5 text-[#0A2145] ring-1 ring-[#0A2145]/20'
                          : 'border-slate-200 text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      <span
                        className="w-3 h-3 rounded-full border border-black/10"
                        style={{ backgroundColor: opt.swatch }}
                      />
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-slate-700">Ikon / Logo</label>
                <div className="flex items-center gap-2">
                  {form.iconImage && (
                    <button
                      type="button"
                      onClick={() => setForm((p) => ({ ...p, iconImage: '' }))}
                      className="text-[11px] font-medium text-rose-600 hover:underline"
                    >
                      Hapus Logo Kustom
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => iconInputRef.current?.click()}
                    disabled={uploadingField !== null}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0A2145] hover:underline disabled:opacity-50"
                  >
                    <ImagePlus className="w-3.5 h-3.5" />
                    {uploadingField === 'icon' ? 'Mengunggah...' : 'Upload Logo (PNG/JPG)'}
                  </button>
                  <input
                    ref={iconInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      void handleImageUpload('icon', e.target.files?.[0]);
                      e.target.value = '';
                    }}
                  />
                </div>
              </div>
              <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                {ICON_CHOICES.map((item) => {
                  const active = !form.iconImage && form.icon === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setForm((p) => ({ ...p, icon: item.id, iconImage: '' }))}
                      title={item.label}
                      className={`p-1.5 rounded-xl border flex flex-col items-center justify-center transition-all ${
                        active
                          ? 'border-[#0A2145] bg-[#0A2145]/5 ring-2 ring-[#FFCA2C]'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <AppIconDisplay
                        icon={item.id}
                        accent={form.accent}
                        name={item.label}
                        size="sm"
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-5 pt-1">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.openInNewTab}
                  onChange={(e) => setForm((p) => ({ ...p, openInNewTab: e.target.checked }))}
                  className="w-4 h-4 rounded border-slate-300 accent-[#0A2145]"
                />
                Buka di tab baru
              </label>
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.visible}
                  onChange={(e) => setForm((p) => ({ ...p, visible: e.target.checked }))}
                  className="w-4 h-4 rounded border-slate-300 accent-[#0A2145]"
                />
                Tampilkan di dashboard
              </label>
            </div>
          </div>

          <div className="shrink-0 flex items-center justify-end gap-2.5 px-6 py-3.5 border-t border-slate-200 bg-slate-50/70">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-200/70 transition-colors"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving || uploadingField !== null}
              className="px-5 py-2 rounded-xl text-sm font-semibold bg-[#FFCA2C] text-[#0A2145] hover:bg-[#f2be22] disabled:opacity-60 transition-colors"
            >
              {saving ? 'Menyimpan...' : app ? 'Simpan Perubahan' : 'Tambah Aplikasi'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
