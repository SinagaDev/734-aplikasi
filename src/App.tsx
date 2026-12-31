import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  LayoutGrid,
  List,
  LogIn,
  LogOut,
  Megaphone,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  ApiError,
  createApp,
  deleteApp,
  fetchAuthState,
  fetchHealthCheck,
  fetchPortal,
  logout,
  reorderApps,
  updateApp,
} from './api';
import { AppCard } from './components/AppCard';
import { AppModal } from './components/AppModal';
import { PortalBrandMark } from './components/Icons';
import { LoginModal } from './components/LoginModal';
import { SettingsModal } from './components/SettingsModal';
import type {
  AppFormPayload,
  AppHealthResult,
  AppItem,
  AuthState,
  PublicPortalConfig,
} from './types';

function formatWitaClock(date: Date): { dateText: string; timeText: string } {
  const dateText = new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Makassar',
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
  const timeText = new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Makassar',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
    .format(date)
    .replace('.', ':');
  return { dateText, timeText };
}

export default function App() {
  const [config, setConfig] = useState<PublicPortalConfig | null>(null);
  const [auth, setAuth] = useState<AuthState>({ authenticated: false, username: null });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [healthMap, setHealthMap] = useState<Record<string, AppHealthResult>>({});
  const [checkingHealth, setCheckingHealth] = useState(false);

  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('Semua');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  const [editMode, setEditMode] = useState(false);
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [appModalOpen, setAppModalOpen] = useState(false);
  const [editingApp, setEditingApp] = useState<AppItem | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ kind: 'success' | 'error'; message: string } | null>(null);
  const [clock, setClock] = useState(() => formatWitaClock(new Date()));

  const searchRef = useRef<HTMLInputElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((kind: 'success' | 'error', message: string) => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast({ kind, message });
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  const runHealthCheck = useCallback(async (showSpinner = false) => {
    if (showSpinner) setCheckingHealth(true);
    try {
      const res = await fetchHealthCheck();
      const next: Record<string, AppHealthResult> = {};
      for (const item of res.results) next[item.id] = item;
      setHealthMap(next);
    } catch {
      // Keep previous health state silently if transient network error
    } finally {
      if (showSpinner) setCheckingHealth(false);
    }
  }, []);

  const refreshPortal = useCallback(async () => {
    const data = await fetchPortal();
    setConfig(data);
    document.title = `${data.settings.title} — ${data.settings.subtitle}`;
    return data;
  }, []);

  const loadInitial = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [authState, data] = await Promise.all([fetchAuthState(), fetchPortal()]);
      setAuth(authState);
      setConfig(data);
      setViewMode(data.settings.defaultView);
      document.title = `${data.settings.title} — ${data.settings.subtitle}`;
      if (data.settings.showHealthStatus) {
        void runHealthCheck(true);
      }
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : 'Tidak dapat terhubung ke server portal.',
      );
    } finally {
      setLoading(false);
    }
  }, [runHealthCheck]);

  useEffect(() => {
    void loadInitial();
  }, [loadInitial]);

  useEffect(() => {
    const id = window.setInterval(() => setClock(formatWitaClock(new Date())), 15000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!config?.settings.showHealthStatus) return;
    const id = window.setInterval(() => {
      void runHealthCheck(false);
    }, 30000);
    return () => window.clearInterval(id);
  }, [config?.settings.showHealthStatus, runHealthCheck]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      const inInput = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
      if (e.key === '/' && !inInput && !appModalOpen && !settingsOpen && !loginModalOpen) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [appModalOpen, settingsOpen, loginModalOpen]);

  const visibleOrAllApps = useMemo(() => {
    if (!config) return [];
    const sorted = [...config.apps].sort((a, b) => a.order - b.order);
    return auth.authenticated && editMode ? sorted : sorted.filter((item) => item.visible);
  }, [config, auth.authenticated, editMode]);

  const categories = useMemo(
    () => Array.from(new Set(visibleOrAllApps.map((item) => item.category))),
    [visibleOrAllApps],
  );

  useEffect(() => {
    if (activeCategory !== 'Semua' && !categories.includes(activeCategory)) {
      setActiveCategory('Semua');
    }
  }, [categories, activeCategory]);

  const filteredApps = useMemo(() => {
    const q = config?.settings.showSearch ? query.trim().toLowerCase() : '';
    return visibleOrAllApps.filter((item) => {
      const matchCat =
        !config?.settings.showCategoryFilter ||
        activeCategory === 'Semua' ||
        item.category === activeCategory;
      if (!matchCat) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.url.toLowerCase().includes(q) ||
        (item.badge ?? '').toLowerCase().includes(q)
      );
    });
  }, [visibleOrAllApps, activeCategory, query, config?.settings]);

  const stats = useMemo(() => {
    const activeApps = (config?.apps ?? []).filter((item) => item.visible);
    const onlineCount = activeApps.filter((item) => healthMap[item.id]?.status === 'online').length;
    const checkedCount = activeApps.filter((item) => Boolean(healthMap[item.id])).length;
    return {
      activeCount: activeApps.length,
      onlineCount,
      checkedCount,
    };
  }, [config, healthMap]);

  const handleAuthError = (err: unknown): boolean => {
    if (err instanceof ApiError && err.status === 401) {
      setAuth({ authenticated: false, username: null });
      setEditMode(false);
      setSettingsOpen(false);
      setAppModalOpen(false);
      setLoginModalOpen(true);
      showToast('error', 'Sesi login berakhir. Silakan login kembali.');
      return true;
    }
    return false;
  };

  const handleLoggedIn = async (username: string) => {
    setAuth({ authenticated: true, username });
    setEditMode(true);
    try {
      const data = await refreshPortal();
      if (data.settings.showHealthStatus) void runHealthCheck(false);
    } catch {
      // Ignore refresh error silently
    }
    showToast('success', `Berhasil masuk sebagai ${username}.`);
  };

  const handleLogout = async () => {
    try {
      await logout();
    } catch {
      // Ignore network error on logout
    }
    setAuth({ authenticated: false, username: null });
    setEditMode(false);
    setSettingsOpen(false);
    setAppModalOpen(false);
    try {
      await refreshPortal();
    } catch {
      // Ignore
    }
    showToast('success', 'Anda telah keluar dari mode pengelola.');
  };

  const handleSaveApp = async (payload: AppFormPayload, existingId?: string) => {
    try {
      if (existingId) {
        const res = await updateApp(existingId, payload);
        setConfig(res.config);
        showToast('success', `${payload.name} berhasil diperbarui.`);
      } else {
        const res = await createApp(payload);
        setConfig(res.config);
        showToast('success', `${payload.name} ditambahkan ke dashboard.`);
      }
      if (config?.settings.showHealthStatus) {
        void runHealthCheck(false);
      }
    } catch (err) {
      if (handleAuthError(err)) return;
      throw err;
    }
  };

  const handleDuplicate = async (app: AppItem) => {
    try {
      const res = await createApp({
        name: `${app.name} (Salinan)`,
        url: app.url,
        description: app.description,
        category: app.category,
        badge: app.badge,
        icon: app.icon,
        iconImage: app.iconImage,
        coverImage: app.coverImage,
        accent: app.accent,
        openInNewTab: app.openInNewTab,
        visible: app.visible,
      });
      setConfig(res.config);
      showToast('success', `${app.name} berhasil diduplikasi.`);
    } catch (err) {
      if (!handleAuthError(err)) {
        showToast('error', err instanceof Error ? err.message : 'Gagal menduplikasi aplikasi.');
      }
    }
  };

  const handleToggleVisible = async (app: AppItem) => {
    try {
      const res = await updateApp(app.id, { visible: !app.visible });
      setConfig(res.config);
      showToast(
        'success',
        res.app.visible ? `${app.name} ditampilkan.` : `${app.name} disembunyikan.`,
      );
    } catch (err) {
      if (!handleAuthError(err)) {
        showToast('error', err instanceof Error ? err.message : 'Gagal mengubah visibilitas.');
      }
    }
  };

  const handleDelete = async (app: AppItem) => {
    try {
      const updated = await deleteApp(app.id);
      setConfig(updated);
      showToast('success', `${app.name} telah dihapus.`);
    } catch (err) {
      if (!handleAuthError(err)) {
        showToast('error', err instanceof Error ? err.message : 'Gagal menghapus aplikasi.');
      }
    }
  };

  const persistOrder = async (orderedIds: string[]) => {
    if (!config) return;
    const prev = config;
    const byId = new Map(config.apps.map((item) => [item.id, item]));
    const optimisticApps = orderedIds
      .map((id, idx) => {
        const found = byId.get(id);
        return found ? { ...found, order: idx } : null;
      })
      .filter((item): item is AppItem => Boolean(item));
    setConfig({ ...config, apps: optimisticApps });

    try {
      const updated = await reorderApps(orderedIds);
      setConfig(updated);
    } catch (err) {
      setConfig(prev);
      if (!handleAuthError(err)) {
        showToast('error', err instanceof Error ? err.message : 'Gagal mengubah urutan menu.');
      }
    }
  };

  const handleMove = (id: string, direction: -1 | 1) => {
    if (!config) return;
    const ids = [...config.apps].sort((a, b) => a.order - b.order).map((item) => item.id);
    const idx = ids.indexOf(id);
    const target = idx + direction;
    if (idx === -1 || target < 0 || target >= ids.length) return;
    [ids[idx], ids[target]] = [ids[target], ids[idx]];
    void persistOrder(ids);
  };

  const handleDragOver = (targetId: string) => {
    if (!config || !draggingId || draggingId === targetId) return;
    const ordered = [...config.apps].sort((a, b) => a.order - b.order);
    const fromIdx = ordered.findIndex((item) => item.id === draggingId);
    const toIdx = ordered.findIndex((item) => item.id === targetId);
    if (fromIdx === -1 || toIdx === -1) return;
    const [moved] = ordered.splice(fromIdx, 1);
    ordered.splice(toIdx, 0, moved);
    setConfig({
      ...config,
      apps: ordered.map((item, idx) => ({ ...item, order: idx })),
    });
  };

  const handleDragEnd = () => {
    if (!config || !draggingId) return;
    const orderedIds = [...config.apps].sort((a, b) => a.order - b.order).map((item) => item.id);
    setDraggingId(null);
    void persistOrder(orderedIds);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F3F5F9] flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-3 text-slate-600">
          <PortalBrandMark className="w-12 h-12 animate-pulse" />
          <p className="text-sm font-medium">Memuat Portal Aplikasi 734...</p>
        </div>
      </div>
    );
  }

  if (loadError || !config) {
    return (
      <div className="min-h-screen bg-[#F3F5F9] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 p-6 text-center space-y-4">
          <div className="w-11 h-11 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
            <AlertCircle className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base font-bold text-slate-900">Portal Belum Terhubung</h1>
            <p className="text-sm text-slate-500 mt-1">{loadError || 'Server tidak merespons.'}</p>
          </div>
          <button
            type="button"
            onClick={() => void loadInitial()}
            className="px-4 py-2 rounded-xl bg-[#0A2145] text-white text-sm font-semibold hover:bg-[#163361]"
          >
            Coba Lagi
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F3F5F9] text-slate-900">
      {/* Header Navy — unified brand sibling of SIPPAT 734 & MPN-Info NG */}
      <header className="portal-hero-bg relative overflow-hidden text-white border-b border-white/10">
        {/* Optional custom hero banner image with navy overlay for crisp text contrast */}
        {config.settings.heroImage && (
          <>
            <img
              src={config.settings.heroImage}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-35"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#061630]/90 via-[#0A2145]/80 to-[#0A2145]/70" />
          </>
        )}

        {/* Subtle geometric coordinate motif inspired by MPN-Info NG map */}
        {!config.settings.heroImage && (
          <svg
            className="pointer-events-none absolute inset-0 w-full h-full opacity-[0.09]"
            viewBox="0 0 1200 220"
            preserveAspectRatio="xMaxYMid slice"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M720 190 Q860 110 1010 130 T1220 60"
              stroke="#FFCA2C"
              strokeWidth="1.2"
              strokeDasharray="4 6"
            />
            <path d="M640 210 Q820 150 980 60 T1180 20" stroke="#93C5FD" strokeWidth="1" />
            <circle cx="945" cy="118" r="4.5" fill="#FFCA2C" />
            <circle cx="945" cy="118" r="14" stroke="#FFCA2C" strokeWidth="1" opacity="0.6" />
            <circle cx="945" cy="118" r="28" stroke="#93C5FD" strokeWidth="0.8" opacity="0.4" />
            <circle cx="812" cy="148" r="2.5" fill="#10B981" />
            <circle cx="1055" cy="84" r="2.5" fill="#10B981" />
            <circle cx="1120" cy="145" r="2.5" fill="#93C5FD" />
          </svg>
        )}

        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 py-5 sm:py-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              {config.settings.logoImage ? (
                <div className="w-11 h-11 rounded-xl overflow-hidden border border-white/20 bg-white/10 shrink-0">
                  <img
                    src={config.settings.logoImage}
                    alt={config.settings.title}
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : (
                <PortalBrandMark className="w-11 h-11 shrink-0" />
              )}
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white truncate">
                    {config.settings.title}
                  </h1>
                  <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-[#FFCA2C]/15 border border-[#FFCA2C]/35 font-mono-num text-[11px] font-semibold text-[#FFCA2C] shrink-0">
                    {config.settings.unitCode}
                  </span>
                </div>
                <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-2.5 gap-y-0.5 text-xs text-slate-300 mt-0.5">
                  <span>{config.settings.subtitle}</span>
                  {config.settings.showClock && (
                    <>
                      <span className="hidden sm:inline text-slate-500">·</span>
                      <span className="font-mono-num text-slate-300/90">
                        {clock.dateText} · {clock.timeText} WITA
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
              {config.settings.showSearch && (
                <div className="relative flex-1 sm:w-52 sm:flex-initial">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    ref={searchRef}
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Cari aplikasi... (/)"
                    className="w-full pl-8 pr-8 py-2 rounded-xl bg-white/10 border border-white/15 text-xs text-white placeholder:text-slate-300/80 focus:outline-none focus:bg-white/15 focus:border-[#FFCA2C]/60 transition-colors"
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={() => setQuery('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-300 hover:text-white"
                      aria-label="Hapus pencarian"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              )}

              {auth.authenticated ? (
                <>
                  <button
                    type="button"
                    onClick={() => setEditMode((prev) => !prev)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
                      editMode
                        ? 'bg-[#FFCA2C] text-[#0A2145] hover:bg-[#f2be22]'
                        : 'bg-white/10 text-white border border-white/15 hover:bg-white/20'
                    }`}
                  >
                    {editMode ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        Selesai Edit
                      </>
                    ) : (
                      <>
                        <Pencil className="w-3.5 h-3.5" />
                        Mode Edit
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setSettingsOpen(true)}
                    title="Pengaturan Dashboard"
                    className="p-2 rounded-xl bg-white/10 text-slate-100 border border-white/15 hover:bg-white/20 transition-colors"
                  >
                    <Settings className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleLogout()}
                    title={`Keluar (${auth.username})`}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 text-slate-100 border border-white/15 hover:bg-rose-500/25 hover:border-rose-300/40 text-xs font-medium transition-colors whitespace-nowrap"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">{auth.username}</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setLoginModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 text-white border border-white/20 hover:bg-[#FFCA2C] hover:text-[#0A2145] hover:border-[#FFCA2C] text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  Login Admin
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-5">
        {/* Optional editable announcement banner */}
        {config.settings.notice && (
          <div className="flex items-start gap-2.5 px-4 py-3 rounded-xl bg-[#FFF7DB] border border-[#F2B705]/40 text-xs sm:text-[13px] text-[#6B4B00]">
            <Megaphone className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5" />
            <p className="leading-relaxed">{config.settings.notice}</p>
          </div>
        )}

        {/* Active Edit Mode Toolbar */}
        {auth.authenticated && editMode && (
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl bg-[#0A2145] text-white border border-[#0A2145]">
            <div className="flex items-center gap-2 text-xs sm:text-[13px]">
              <span className="w-2 h-2 rounded-full bg-[#FFCA2C] shrink-0" />
              <span>
                <strong>Mode Edit Aktif ({auth.username})</strong> — seret kartu untuk mengubah
                urutan. Perubahan langsung tersimpan di server.
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setEditingApp(null);
                  setAppModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#FFCA2C] text-[#0A2145] text-xs font-bold hover:bg-[#f2be22] transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                Tambah Aplikasi
              </button>
              <button
                type="button"
                onClick={() => setEditMode(false)}
                className="px-3 py-1.5 rounded-lg bg-white/10 text-white text-xs font-medium hover:bg-white/20 transition-colors"
              >
                Selesai
              </button>
            </div>
          </div>
        )}

        {/* Filter & Status Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {config.settings.showCategoryFilter ? (
            <div className="flex flex-wrap items-center gap-1.5">
              {['Semua', ...categories].map((cat) => {
                const count =
                  cat === 'Semua'
                    ? visibleOrAllApps.length
                    : visibleOrAllApps.filter((item) => item.category === cat).length;
                const active = activeCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setActiveCategory(cat)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-[#0A2145] text-white'
                        : 'bg-white text-slate-600 border border-slate-200 hover:border-slate-300 hover:text-slate-900'
                    }`}
                  >
                    <span>{cat}</span>
                    <span
                      className={`font-mono-num text-[10.5px] ${
                        active ? 'text-[#FFCA2C]' : 'text-slate-400'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div />
          )}

          <div className="flex items-center justify-between sm:justify-end gap-3">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span>
                <strong className="font-mono-num text-slate-800">{stats.activeCount}</strong>{' '}
                aplikasi aktif
              </span>
              {config.settings.showHealthStatus && stats.checkedCount > 0 && (
                <>
                  <span className="text-slate-300">·</span>
                  <span className="inline-flex items-center gap-1">
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        stats.onlineCount === stats.activeCount
                          ? 'bg-emerald-500'
                          : 'bg-amber-500'
                      }`}
                    />
                    <strong className="font-mono-num text-slate-800">{stats.onlineCount}</strong>{' '}
                    online
                  </span>
                </>
              )}
              {config.settings.showHealthStatus && (
                <button
                  type="button"
                  onClick={() => void runHealthCheck(true)}
                  disabled={checkingHealth}
                  title="Periksa ulang status aplikasi"
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-white hover:text-[#0A2145] border border-transparent hover:border-slate-200 transition-colors disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${checkingHealth ? 'animate-spin' : ''}`} />
                </button>
              )}
            </div>

            <div className="inline-flex items-center p-0.5 rounded-lg bg-white border border-slate-200">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                title="Tampilan Grid"
                className={`p-1.5 rounded-md transition-colors ${
                  viewMode === 'grid'
                    ? 'bg-[#0A2145] text-white'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                title="Tampilan List"
                className={`p-1.5 rounded-md transition-colors ${
                  viewMode === 'list'
                    ? 'bg-[#0A2145] text-white'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <List className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Apps Grid / List */}
        {filteredApps.length === 0 && !(auth.authenticated && editMode) ? (
          <div className="bg-white rounded-2xl border border-slate-200 px-6 py-14 text-center space-y-2">
            <p className="text-sm font-semibold text-slate-800">Tidak ada aplikasi yang cocok</p>
            <p className="text-xs text-slate-500">
              {query
                ? `Pencarian "${query}" tidak ditemukan.`
                : 'Belum ada menu aplikasi yang ditampilkan.'}
            </p>
            {(query || activeCategory !== 'Semua') && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setActiveCategory('Semua');
                }}
                className="mt-2 inline-flex items-center px-3.5 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Reset Filter
              </button>
            )}
          </div>
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredApps.map((app, index) => (
              <AppCard
                key={app.id}
                app={app}
                health={healthMap[app.id]}
                showHealth={config.settings.showHealthStatus}
                viewMode="grid"
                editMode={auth.authenticated && editMode}
                isFirst={index === 0}
                isLast={index === filteredApps.length - 1}
                isDragging={draggingId === app.id}
                onEdit={(item) => {
                  setEditingApp(item);
                  setAppModalOpen(true);
                }}
                onDuplicate={(item) => void handleDuplicate(item)}
                onDelete={(item) => void handleDelete(item)}
                onToggleVisible={(item) => void handleToggleVisible(item)}
                onMove={handleMove}
                onDragStart={setDraggingId}
                onDragOver={handleDragOver}
                onDragEnd={handleDragEnd}
              />
            ))}

            {auth.authenticated && editMode && (
              <button
                type="button"
                onClick={() => {
                  setEditingApp(null);
                  setAppModalOpen(true);
                }}
                className="min-h-[208px] flex flex-col items-center justify-center gap-2.5 rounded-2xl border-2 border-dashed border-slate-300 bg-white/60 text-slate-500 hover:border-[#0A2145] hover:text-[#0A2145] hover:bg-white transition-all p-6"
              >
                <span className="w-11 h-11 rounded-xl bg-slate-100 flex items-center justify-center">
                  <Plus className="w-5 h-5" />
                </span>
                <span className="text-sm font-semibold">Tambah Menu Aplikasi</span>
                <span className="text-xs text-slate-400">
                  Masukkan URL, port, ikon, gambar, dan deskripsi
                </span>
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-2.5">
            {filteredApps.map((app, index) => (
              <AppCard
                key={app.id}
                app={app}
                health={healthMap[app.id]}
                showHealth={config.settings.showHealthStatus}
                viewMode="list"
                editMode={auth.authenticated && editMode}
                isFirst={index === 0}
                isLast={index === filteredApps.length - 1}
                isDragging={draggingId === app.id}
                onEdit={(item) => {
                  setEditingApp(item);
                  setAppModalOpen(true);
                }}
                onDuplicate={(item) => void handleDuplicate(item)}
                onDelete={(item) => void handleDelete(item)}
                onToggleVisible={(item) => void handleToggleVisible(item)}
                onMove={handleMove}
                onDragStart={setDraggingId}
                onDragOver={handleDragOver}
                onDragEnd={handleDragEnd}
              />
            ))}
            {auth.authenticated && editMode && (
              <button
                type="button"
                onClick={() => {
                  setEditingApp(null);
                  setAppModalOpen(true);
                }}
                className="w-full py-3.5 rounded-xl border-2 border-dashed border-slate-300 bg-white/60 text-slate-500 hover:border-[#0A2145] hover:text-[#0A2145] hover:bg-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <Plus className="w-4 h-4" />
                Tambah Menu Aplikasi
              </button>
            )}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200/90 bg-white/70 mt-auto">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#0A2145]/70 shrink-0" />
            <span>{config.settings.footerText}</span>
          </div>
          <div className="font-mono-num text-[11px] text-slate-400">
            Host: {window.location.host}
          </div>
        </div>
      </footer>

      {/* Modals */}
      <LoginModal
        open={loginModalOpen}
        onClose={() => setLoginModalOpen(false)}
        onLoggedIn={(username) => void handleLoggedIn(username)}
      />

      <AppModal
        open={appModalOpen}
        app={editingApp}
        categories={categories}
        onClose={() => setAppModalOpen(false)}
        onSave={handleSaveApp}
      />

      <SettingsModal
        open={settingsOpen}
        config={config}
        onClose={() => setSettingsOpen(false)}
        onUpdated={(next) => {
          setConfig(next);
          setAuth((prev) => (prev.authenticated ? { ...prev, username: next.adminUsername } : prev));
          document.title = `${next.settings.title} — ${next.settings.subtitle}`;
          showToast('success', 'Pengaturan dashboard disimpan.');
          if (next.settings.showHealthStatus) void runHealthCheck(true);
        }}
      />

      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold shadow-lg border ${
            toast.kind === 'success'
              ? 'bg-[#0A2145] text-white border-[#0A2145]'
              : 'bg-rose-600 text-white border-rose-700'
          }`}
        >
          {toast.kind === 'success' ? (
            <Check className="w-3.5 h-3.5 text-[#FFCA2C]" />
          ) : (
            <AlertCircle className="w-3.5 h-3.5" />
          )}
          {toast.message}
        </div>
      )}
    </div>
  );
}
