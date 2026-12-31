import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Download, ImagePlus, Lock, Trash2, Upload, X } from 'lucide-react';
import { importPortalConfig, updatePortalSettings, uploadImage } from '../api';
import type { PortalSettings, PublicPortalConfig } from '../types';

interface SettingsModalProps {
  open: boolean;
  config: PublicPortalConfig;
  onClose: () => void;
  onUpdated: (next: PublicPortalConfig) => void;
}

const MAX_UPLOAD_BYTES = 2 * 1024 * 1024;

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Gagal membaca file.'));
    reader.readAsDataURL(file);
  });
}

export function SettingsModal({ open, config, onClose, onUpdated }: SettingsModalProps) {
  const [settings, setSettings] = useState<PortalSettings>(config.settings);
  const [newUsername, setNewUsername] = useState(config.adminUsername);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [uploadingField, setUploadingField] = useState<'logo' | 'hero' | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const heroInputRef = useRef<HTMLInputElement | null>(null);
  const importRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setSettings(config.settings);
    setNewUsername(config.adminUsername);
    setCurrentPassword('');
    setNewPassword('');
    setError('');
    setInfo('');
  }, [open, config]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleImageUpload = async (field: 'logo' | 'hero', file: File | undefined) => {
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
      if (field === 'logo') {
        setSettings((prev) => ({ ...prev, logoImage: res.url }));
      } else {
        setSettings((prev) => ({ ...prev, heroImage: res.url }));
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
    setInfo('');

    const hasPasswordChange = newPassword.trim().length > 0;
    if (hasPasswordChange && !currentPassword) {
      setError('Masukkan password saat ini untuk mengganti password.');
      return;
    }
    if (hasPasswordChange && newPassword.trim().length < 4) {
      setError('Password baru minimal 4 karakter.');
      return;
    }

    const authUpdate =
      hasPasswordChange || newUsername.trim() !== config.adminUsername
        ? {
            newUsername: newUsername.trim() || config.adminUsername,
            currentPassword: hasPasswordChange ? currentPassword : undefined,
            newPassword: hasPasswordChange ? newPassword.trim() : undefined,
          }
        : undefined;

    setSaving(true);
    try {
      const updated = await updatePortalSettings(
        {
          ...settings,
          logoImage: settings.logoImage || undefined,
          heroImage: settings.heroImage || undefined,
        },
        authUpdate,
      );
      onUpdated(updated);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan.');
    } finally {
      setSaving(false);
    }
  };

  const handleImport = async (file: File | undefined) => {
    if (!file) return;
    setError('');
    setInfo('');
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as unknown;
      const updated = await importPortalConfig(parsed);
      onUpdated(updated);
      setInfo('Backup berhasil dipulihkan.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'File backup tidak valid.');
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
        aria-labelledby="settings-modal-title"
        className="w-full max-w-lg bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
      >
        <div className="shrink-0 flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50/70">
          <div>
            <h2 id="settings-modal-title" className="text-base font-bold text-slate-900">
              Pengaturan Dashboard
            </h2>
            <p className="text-xs text-slate-500">
              Atur identitas, gambar, elemen tampilan, akun login, dan backup JSON.
            </p>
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
            {info && (
              <div className="px-3.5 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-700">
                {info}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Judul Portal
                </label>
                <input
                  type="text"
                  value={settings.title}
                  onChange={(e) => setSettings((p) => ({ ...p, title: e.target.value }))}
                  maxLength={80}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#0A2145]/20 focus:border-[#0A2145]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Kode Unit
                </label>
                <input
                  type="text"
                  value={settings.unitCode}
                  onChange={(e) => setSettings((p) => ({ ...p, unitCode: e.target.value }))}
                  maxLength={16}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 font-mono-num text-sm focus:outline-none focus:ring-2 focus:ring-[#0A2145]/20 focus:border-[#0A2145]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Subjudul / Nama Kantor
              </label>
              <input
                type="text"
                value={settings.subtitle}
                onChange={(e) => setSettings((p) => ({ ...p, subtitle: e.target.value }))}
                maxLength={120}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#0A2145]/20 focus:border-[#0A2145]"
              />
            </div>

            {/* Gambar Dashboard */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
              <p className="text-xs font-semibold text-slate-800">Gambar & Logo Dashboard</p>

              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  {settings.logoImage ? (
                    <img
                      src={settings.logoImage}
                      alt="Logo Portal"
                      className="w-9 h-9 rounded-lg object-cover border border-slate-200 bg-white shrink-0"
                    />
                  ) : (
                    <div className="w-9 h-9 rounded-lg bg-slate-200/70 text-slate-500 text-[10px] font-semibold flex items-center justify-center shrink-0">
                      Default
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-slate-700">Logo Portal Header</p>
                    <p className="text-[11px] text-slate-500">PNG/JPG/WebP, maks. 2 MB</p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {settings.logoImage && (
                    <button
                      type="button"
                      onClick={() => setSettings((p) => ({ ...p, logoImage: '' }))}
                      className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                      title="Reset ke logo default"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => logoInputRef.current?.click()}
                    disabled={uploadingField !== null}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    <ImagePlus className="w-3.5 h-3.5" />
                    {uploadingField === 'logo' ? 'Upload...' : 'Ganti'}
                  </button>
                  <input
                    ref={logoInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      void handleImageUpload('logo', e.target.files?.[0]);
                      e.target.value = '';
                    }}
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200 space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-slate-700">Background Header (Banner)</p>
                    <p className="text-[11px] text-slate-500">Gambar latar di bagian atas portal</p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {settings.heroImage && (
                      <button
                        type="button"
                        onClick={() => setSettings((p) => ({ ...p, heroImage: '' }))}
                        className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                        title="Hapus gambar latar"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => heroInputRef.current?.click()}
                      disabled={uploadingField !== null}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      <ImagePlus className="w-3.5 h-3.5" />
                      {uploadingField === 'hero' ? 'Upload...' : 'Upload'}
                    </button>
                    <input
                      ref={heroInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        void handleImageUpload('hero', e.target.files?.[0]);
                        e.target.value = '';
                      }}
                    />
                  </div>
                </div>
                {settings.heroImage && (
                  <div className="h-16 w-full rounded-lg overflow-hidden border border-slate-200 bg-[#0A2145]">
                    <img
                      src={settings.heroImage}
                      alt="Preview background header"
                      className="w-full h-full object-cover opacity-80"
                    />
                  </div>
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Pengumuman / Catatan (Opsional)
              </label>
              <textarea
                value={settings.notice}
                onChange={(e) => setSettings((p) => ({ ...p, notice: e.target.value }))}
                placeholder="Contoh: Pemeliharaan server SIPPAT pukul 17.00 WITA."
                rows={2}
                maxLength={300}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#0A2145]/20 focus:border-[#0A2145] resize-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Teks Footer
              </label>
              <input
                type="text"
                value={settings.footerText}
                onChange={(e) => setSettings((p) => ({ ...p, footerText: e.target.value }))}
                maxLength={180}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#0A2145]/20 focus:border-[#0A2145]"
              />
            </div>

            {/* Elemen yang ditampilkan */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
              <p className="text-xs font-semibold text-slate-800">Elemen yang Ditampilkan</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.showHealthStatus}
                    onChange={(e) =>
                      setSettings((p) => ({ ...p, showHealthStatus: e.target.checked }))
                    }
                    className="w-4 h-4 rounded border-slate-300 accent-[#0A2145]"
                  />
                  Status Online/Offline
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.showClock}
                    onChange={(e) =>
                      setSettings((p) => ({ ...p, showClock: e.target.checked }))
                    }
                    className="w-4 h-4 rounded border-slate-300 accent-[#0A2145]"
                  />
                  Jam WITA di header
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.showSearch}
                    onChange={(e) =>
                      setSettings((p) => ({ ...p, showSearch: e.target.checked }))
                    }
                    className="w-4 h-4 rounded border-slate-300 accent-[#0A2145]"
                  />
                  Kolom pencarian
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.showCategoryFilter}
                    onChange={(e) =>
                      setSettings((p) => ({ ...p, showCategoryFilter: e.target.checked }))
                    }
                    className="w-4 h-4 rounded border-slate-300 accent-[#0A2145]"
                  />
                  Filter kategori menu
                </label>
              </div>
              <div className="pt-1 inline-flex items-center gap-2 text-xs font-medium text-slate-700">
                <span>Tampilan default:</span>
                <select
                  value={settings.defaultView}
                  onChange={(e) =>
                    setSettings((p) => ({
                      ...p,
                      defaultView: e.target.value === 'list' ? 'list' : 'grid',
                    }))
                  }
                  className="px-2 py-1 rounded-lg border border-slate-300 text-xs bg-white"
                >
                  <option value="grid">Grid</option>
                  <option value="list">List</option>
                </select>
              </div>
            </div>

            {/* Akun Login Admin */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
                <Lock className="w-3.5 h-3.5 text-[#0A2145]" />
                Akun Login Pengelola
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <input
                  type="text"
                  value={newUsername}
                  onChange={(e) => setNewUsername(e.target.value)}
                  placeholder="Username"
                  className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-[#0A2145]/20 focus:border-[#0A2145]"
                />
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Password lama"
                  className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-[#0A2145]/20 focus:border-[#0A2145]"
                />
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Password baru"
                  className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-[#0A2145]/20 focus:border-[#0A2145]"
                />
              </div>
              <p className="text-[11px] text-slate-500">
                Kosongkan password baru jika tidak ingin mengganti password.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-slate-800">Backup & Restore Data</p>
                <p className="text-[11.5px] text-slate-500">
                  Simpan atau pulihkan daftar menu sebagai file JSON.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href="/api/export"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  Ekspor
                </a>
                <button
                  type="button"
                  onClick={() => importRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Impor
                </button>
                <input
                  ref={importRef}
                  type="file"
                  accept="application/json,.json"
                  className="hidden"
                  onChange={(e) => {
                    void handleImport(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
              </div>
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
              className="px-5 py-2 rounded-xl text-sm font-semibold bg-[#0A2145] text-white hover:bg-[#163361] disabled:opacity-60 transition-colors"
            >
              {saving ? 'Menyimpan...' : 'Simpan Pengaturan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
