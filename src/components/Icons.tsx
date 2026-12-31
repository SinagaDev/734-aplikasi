import {
  BarChart3,
  Building2,
  Calculator,
  Database,
  FileSpreadsheet,
  FolderOpen,
  Globe,
  Landmark,
  LayoutDashboard,
  Mail,
  Receipt,
  Server,
  ShieldCheck,
  Users,
  type LucideIcon,
} from 'lucide-react';
import type { AppAccent } from '../types';

export const ACCENT_OPTIONS: {
  id: AppAccent;
  label: string;
  swatch: string;
  iconBg: string;
  iconText: string;
  bar: string;
  badgeBg: string;
  badgeText: string;
}[] = [
  {
    id: 'gold',
    label: 'Navy & Emas',
    swatch: '#FFCA2C',
    iconBg: 'bg-[#0A2145]',
    iconText: 'text-[#FFCA2C]',
    bar: 'bg-[#F2B705]',
    badgeBg: 'bg-[#FFF7DB]',
    badgeText: 'text-[#8A6100]',
  },
  {
    id: 'navy',
    label: 'Navy DJP',
    swatch: '#1E3A6E',
    iconBg: 'bg-[#132B54]',
    iconText: 'text-white',
    bar: 'bg-[#1E3A6E]',
    badgeBg: 'bg-[#EBF1FA]',
    badgeText: 'text-[#1E3A6E]',
  },
  {
    id: 'blue',
    label: 'Biru Langit',
    swatch: '#2563EB',
    iconBg: 'bg-[#EFF6FF]',
    iconText: 'text-[#1D4ED8]',
    bar: 'bg-[#2563EB]',
    badgeBg: 'bg-[#EFF6FF]',
    badgeText: 'text-[#1E40AF]',
  },
  {
    id: 'emerald',
    label: 'Hijau Zamrud',
    swatch: '#059669',
    iconBg: 'bg-[#ECFDF5]',
    iconText: 'text-[#047857]',
    bar: 'bg-[#059669]',
    badgeBg: 'bg-[#ECFDF5]',
    badgeText: 'text-[#065F46]',
  },
  {
    id: 'indigo',
    label: 'Indigo',
    swatch: '#4F46E5',
    iconBg: 'bg-[#EEF2FF]',
    iconText: 'text-[#4338CA]',
    bar: 'bg-[#4F46E5]',
    badgeBg: 'bg-[#EEF2FF]',
    badgeText: 'text-[#3730A3]',
  },
  {
    id: 'amber',
    label: 'Amber',
    swatch: '#D97706',
    iconBg: 'bg-[#FFFBEB]',
    iconText: 'text-[#B45309]',
    bar: 'bg-[#D97706]',
    badgeBg: 'bg-[#FFFBEB]',
    badgeText: 'text-[#92400E]',
  },
  {
    id: 'rose',
    label: 'Merah Marun',
    swatch: '#E11D48',
    iconBg: 'bg-[#FFF1F2]',
    iconText: 'text-[#BE123C]',
    bar: 'bg-[#E11D48]',
    badgeBg: 'bg-[#FFF1F2]',
    badgeText: 'text-[#9F1239]',
  },
  {
    id: 'slate',
    label: 'Abu Slate',
    swatch: '#475569',
    iconBg: 'bg-[#F1F5F9]',
    iconText: 'text-[#334155]',
    bar: 'bg-[#475569]',
    badgeBg: 'bg-[#F1F5F9]',
    badgeText: 'text-[#334155]',
  },
];

export function getAccentStyle(accent: AppAccent) {
  return ACCENT_OPTIONS.find((item) => item.id === accent) ?? ACCENT_OPTIONS[1];
}

export const ICON_CHOICES: { id: string; label: string; component?: LucideIcon }[] = [
  { id: 'brand-sippat', label: 'Logo SIPPAT' },
  { id: 'brand-mpn', label: 'Logo MPN-Info' },
  { id: 'layout-dashboard', label: 'Dashboard', component: LayoutDashboard },
  { id: 'globe', label: 'Web', component: Globe },
  { id: 'landmark', label: 'Instansi', component: Landmark },
  { id: 'bar-chart-3', label: 'Analitik', component: BarChart3 },
  { id: 'file-spreadsheet', label: 'Laporan', component: FileSpreadsheet },
  { id: 'receipt', label: 'Setoran', component: Receipt },
  { id: 'calculator', label: 'Hitung', component: Calculator },
  { id: 'database', label: 'Basis Data', component: Database },
  { id: 'shield-check', label: 'Keamanan', component: ShieldCheck },
  { id: 'users', label: 'Pegawai', component: Users },
  { id: 'folder-open', label: 'Arsip', component: FolderOpen },
  { id: 'building-2', label: 'Kantor', component: Building2 },
  { id: 'mail', label: 'Persuratan', component: Mail },
  { id: 'server', label: 'Server', component: Server },
];

export function PortalBrandMark({ className = 'w-10 h-10' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="40" height="40" rx="10" fill="#132D58" stroke="rgba(255,202,44,0.35)" strokeWidth="1" />
      <path d="M20 7.5L32 14L20 20.5L8 14L20 7.5Z" fill="#FFCA2C" />
      <path
        d="M8.5 20L20 26.25L31.5 20"
        stroke="#FFFFFF"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M8.5 26L20 32.25L31.5 26"
        stroke="#7FB0F7"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function SippatMark({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <path d="M16 4L28 10.5L16 17L4 10.5L16 4Z" fill="#FFCA2C" />
      <path
        d="M4.5 16L16 22.25L27.5 16"
        stroke="#FFFFFF"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M4.5 21.5L16 27.75L27.5 21.5"
        stroke="#7FB0F7"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function MpnMark({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <path
        d="M6.5 24V10.5C6.5 9.6 7.6 9.1 8.2 9.8L13.5 15.8L18.8 9.8C19.4 9.1 20.5 9.6 20.5 10.5V24"
        stroke="#FFFFFF"
        strokeWidth="3.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect x="23.5" y="14.5" width="3" height="9.5" rx="1.5" fill="#FFFFFF" />
      <circle cx="25" cy="9.5" r="2.1" fill="#FFCA2C" />
    </svg>
  );
}

export function AppIconDisplay({
  icon,
  iconImage,
  accent,
  name,
  size = 'md',
}: {
  icon: string;
  iconImage?: string;
  accent: AppAccent;
  name: string;
  size?: 'sm' | 'md' | 'lg';
}) {
  const style = getAccentStyle(accent);
  const boxClass =
    size === 'sm' ? 'w-10 h-10 rounded-xl' : size === 'lg' ? 'w-14 h-14 rounded-2xl' : 'w-12 h-12 rounded-xl';
  const glyphClass = size === 'sm' ? 'w-5 h-5' : size === 'lg' ? 'w-8 h-8' : 'w-6 h-6';

  if (iconImage) {
    return (
      <div
        className={`${boxClass} overflow-hidden shrink-0 border border-slate-200 bg-white flex items-center justify-center`}
      >
        <img src={iconImage} alt={name} className="w-full h-full object-cover" />
      </div>
    );
  }

  if (icon === 'brand-sippat') {
    return (
      <div className={`${boxClass} shrink-0 bg-[#0A2145] flex items-center justify-center`}>
        <SippatMark className={size === 'sm' ? 'w-6 h-6' : size === 'lg' ? 'w-9 h-9' : 'w-7 h-7'} />
      </div>
    );
  }

  if (icon === 'brand-mpn') {
    return (
      <div className={`${boxClass} shrink-0 bg-[#132B54] flex items-center justify-center`}>
        <MpnMark className={size === 'sm' ? 'w-6 h-6' : size === 'lg' ? 'w-9 h-9' : 'w-7 h-7'} />
      </div>
    );
  }

  const found = ICON_CHOICES.find((item) => item.id === icon);
  const IconComp = found?.component ?? Globe;

  return (
    <div className={`${boxClass} shrink-0 ${style.iconBg} ${style.iconText} flex items-center justify-center`}>
      <IconComp className={glyphClass} strokeWidth={2} />
    </div>
  );
}
