import { useState } from 'react';
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Copy,
  Eye,
  EyeOff,
  GripVertical,
  Pencil,
  Trash2,
} from 'lucide-react';
import type { AppHealthResult, AppItem } from '../types';
import { AppIconDisplay, getAccentStyle } from './Icons';

interface AppCardProps {
  app: AppItem;
  health?: AppHealthResult;
  showHealth: boolean;
  viewMode: 'grid' | 'list';
  editMode: boolean;
  isFirst: boolean;
  isLast: boolean;
  isDragging?: boolean;
  onEdit: (app: AppItem) => void;
  onDuplicate: (app: AppItem) => void;
  onDelete: (app: AppItem) => void;
  onToggleVisible: (app: AppItem) => void;
  onMove: (id: string, direction: -1 | 1) => void;
  onDragStart: (id: string) => void;
  onDragOver: (id: string) => void;
  onDragEnd: () => void;
}

function formatHost(url: string): string {
  try {
    const parsed = new URL(url);
    return parsed.host + (parsed.pathname !== '/' ? parsed.pathname.replace(/\/$/, '') : '');
  } catch {
    return url;
  }
}

function HealthBadge({ health }: { health?: AppHealthResult }) {
  if (!health) {
    return (
      <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-400 whitespace-nowrap">
        <span className="w-2 h-2 rounded-full bg-slate-300" />
        Mengecek
      </span>
    );
  }
  if (health.status === 'online') {
    return (
      <span
        className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-700 whitespace-nowrap"
        title={`HTTP ${health.httpStatus ?? '-'} · ${health.latencyMs ?? 0} ms`}
      >
        <span className="w-2 h-2 rounded-full bg-emerald-500" />
        Online
        {health.latencyMs !== null && (
          <span className="font-mono-num text-[10px] text-emerald-600/80">
            {health.latencyMs}ms
          </span>
        )}
      </span>
    );
  }
  return (
    <span
      className="inline-flex items-center gap-1.5 text-[11px] font-medium text-rose-600 whitespace-nowrap"
      title="Server tidak merespons"
    >
      <span className="w-2 h-2 rounded-full bg-rose-500" />
      Offline
    </span>
  );
}

export function AppCard({
  app,
  health,
  showHealth,
  viewMode,
  editMode,
  isFirst,
  isLast,
  isDragging,
  onEdit,
  onDuplicate,
  onDelete,
  onToggleVisible,
  onMove,
  onDragStart,
  onDragOver,
  onDragEnd,
}: AppCardProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const accent = getAccentStyle(app.accent);
  const hostLabel = formatHost(app.url);

  const linkProps = app.openInNewTab
    ? { target: '_blank', rel: 'noopener noreferrer' }
    : {};

  const editControls = editMode && (
    <div
      className={`flex items-center gap-1 ${
        viewMode === 'list' ? '' : 'pt-3 mt-3 border-t border-dashed border-slate-200'
      }`}
    >
      <span
        className="hidden sm:inline-flex items-center justify-center w-7 h-7 text-slate-400 cursor-grab active:cursor-grabbing"
        title="Seret untuk mengubah urutan"
      >
        <GripVertical className="w-4 h-4" />
      </span>
      <button
        type="button"
        onClick={() => onMove(app.id, -1)}
        disabled={isFirst}
        title="Geser sebelumnya"
        className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 disabled:opacity-30 disabled:pointer-events-none transition-colors"
      >
        <ChevronLeft className="w-4 h-4" />
      </button>
      <button
        type="button"
        onClick={() => onMove(app.id, 1)}
        disabled={isLast}
        title="Geser berikutnya"
        className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 disabled:opacity-30 disabled:pointer-events-none transition-colors"
      >
        <ChevronRight className="w-4 h-4" />
      </button>
      <div className="flex-1" />
      <button
        type="button"
        onClick={() => onToggleVisible(app)}
        title={app.visible ? 'Sembunyikan menu' : 'Tampilkan menu'}
        className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors"
      >
        {app.visible ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
      </button>
      <button
        type="button"
        onClick={() => onDuplicate(app)}
        title="Duplikat"
        className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors"
      >
        <Copy className="w-4 h-4" />
      </button>
      <button
        type="button"
        onClick={() => onEdit(app)}
        title="Edit aplikasi"
        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-[#0A2145] text-white hover:bg-[#163361] transition-colors"
      >
        <Pencil className="w-3.5 h-3.5" />
        Edit
      </button>
      {confirmDelete ? (
        <div className="inline-flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              setConfirmDelete(false);
              onDelete(app);
            }}
            className="px-2 py-1.5 rounded-lg text-xs font-semibold bg-rose-600 text-white hover:bg-rose-700 transition-colors"
          >
            Hapus
          </button>
          <button
            type="button"
            onClick={() => setConfirmDelete(false)}
            className="px-2 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-100 transition-colors"
          >
            Batal
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setConfirmDelete(true)}
          title="Hapus aplikasi"
          className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 hover:text-rose-700 transition-colors"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      )}
    </div>
  );

  if (viewMode === 'list') {
    return (
      <article
        draggable={editMode}
        onDragStart={() => editMode && onDragStart(app.id)}
        onDragOver={(e) => {
          if (!editMode) return;
          e.preventDefault();
          onDragOver(app.id);
        }}
        onDragEnd={onDragEnd}
        className={`group relative flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 px-4 py-3.5 bg-white rounded-xl border transition-all ${
          editMode
            ? 'border-dashed border-slate-300 hover:border-[#0A2145]/50'
            : 'border-slate-200 hover:border-[#0A2145]/40'
        } ${!app.visible ? 'opacity-60' : ''} ${isDragging ? 'opacity-40 ring-2 ring-[#FFCA2C]' : ''}`}
      >
        <div className="flex items-center gap-3.5 min-w-0 flex-1">
          <AppIconDisplay
            icon={app.icon}
            iconImage={app.iconImage}
            accent={app.accent}
            name={app.name}
            size="sm"
          />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-[15px] font-semibold text-slate-900 truncate">{app.name}</h3>
              {app.badge && (
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium ${accent.badgeBg} ${accent.badgeText}`}
                >
                  {app.badge}
                </span>
              )}
              {!app.visible && (
                <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-100 text-slate-600">
                  Tersembunyi
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 truncate mt-0.5">
              {app.description || hostLabel}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <span className="hidden md:inline-flex px-2 py-0.5 rounded-md bg-slate-100 text-[11px] font-medium text-slate-600">
              {app.category}
            </span>
            <span className="font-mono-num text-xs text-slate-500">{hostLabel}</span>
            {showHealth && <HealthBadge health={health} />}
          </div>
          {!editMode ? (
            <a
              href={app.url}
              {...linkProps}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#0A2145] text-white hover:bg-[#163361] transition-colors whitespace-nowrap"
            >
              Buka
              <ArrowUpRight className="w-3.5 h-3.5" />
            </a>
          ) : (
            editControls
          )}
        </div>
      </article>
    );
  }

  return (
    <article
      draggable={editMode}
      onDragStart={() => editMode && onDragStart(app.id)}
      onDragOver={(e) => {
        if (!editMode) return;
        e.preventDefault();
        onDragOver(app.id);
      }}
      onDragEnd={onDragEnd}
      className={`group relative flex flex-col bg-white rounded-2xl border overflow-hidden transition-all ${
        editMode
          ? 'border-dashed border-slate-300 hover:border-[#0A2145]/60'
          : 'border-slate-200 hover:border-[#0A2145]/45 hover:-translate-y-0.5'
      } ${!app.visible ? 'opacity-65' : ''} ${isDragging ? 'opacity-40 ring-2 ring-[#FFCA2C]' : ''}`}
    >
      {app.coverImage ? (
        <div className="relative h-28 w-full bg-slate-100 overflow-hidden border-b border-slate-100">
          <img
            src={app.coverImage}
            alt={`Banner ${app.name}`}
            className="w-full h-full object-cover"
          />
          <div className={`absolute top-0 inset-x-0 h-1 ${accent.bar}`} />
        </div>
      ) : (
        <div className={`h-1 w-full ${accent.bar}`} />
      )}

      <div className="flex flex-col flex-1 p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <AppIconDisplay
              icon={app.icon}
              iconImage={app.iconImage}
              accent={app.accent}
              name={app.name}
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <h3 className="text-[17px] font-bold tracking-tight text-slate-900 truncate">
                  {app.name}
                </h3>
                {!app.visible && (
                  <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-600">
                    Tersembunyi
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-1.5 mt-1">
                <span className="inline-flex items-center text-[11px] font-medium text-slate-500">
                  {app.category}
                </span>
                {app.badge && (
                  <>
                    <span className="text-slate-300">·</span>
                    <span
                      className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold ${accent.badgeBg} ${accent.badgeText}`}
                    >
                      {app.badge}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>
          {showHealth && <HealthBadge health={health} />}
        </div>

        <p className="mt-4 text-[13.5px] leading-relaxed text-slate-600 line-clamp-2 flex-1">
          {app.description || `Akses cepat ke layanan ${app.name} di jaringan internal kantor.`}
        </p>

        <div className="mt-5 pt-3.5 border-t border-slate-100 flex items-center justify-between gap-3">
          <span
            className="font-mono-num text-[12px] text-slate-500 truncate"
            title={app.url}
          >
            {hostLabel}
          </span>
          <a
            href={app.url}
            {...linkProps}
            onClick={(e) => editMode && e.preventDefault()}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[12.5px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
              editMode
                ? 'bg-slate-100 text-slate-400 cursor-default'
                : 'bg-[#0A2145] text-white hover:bg-[#163361] group-hover:bg-[#163361]'
            }`}
          >
            Buka Aplikasi
            <ArrowUpRight className="w-3.5 h-3.5" />
          </a>
        </div>

        {editControls}
      </div>
    </article>
  );
}
