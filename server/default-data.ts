import type { AppItem, PortalSettings } from './types.js';

export const DEFAULT_ADMIN_USERNAME = 'pkd';
export const DEFAULT_ADMIN_PASSWORD = 'pkd123';

export function createDefaultSettings(): PortalSettings {
  return {
    title: 'Portal Aplikasi',
    subtitle: 'KPP Pratama Batulicin',
    unitCode: '734',
    notice: '',
    footerText: 'KPP Pratama Batulicin (734) · Seksi PKD · Akses Jaringan Internal',
    showHealthStatus: true,
    showClock: true,
    showSearch: true,
    showCategoryFilter: true,
    defaultView: 'grid',
  };
}

export function createDefaultApps(): AppItem[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'sippat',
      name: 'SIPPAT',
      url: 'http://10.29.4.101:8000/',
      description:
        'Pengelolaan laporan bulanan PPAT — validasi berkas, pantau transaksi, dan kelola arsip laporan.',
      category: 'Pengawasan',
      badge: 'Laporan PPAT',
      icon: 'brand-sippat',
      accent: 'gold',
      openInNewTab: true,
      visible: true,
      order: 0,
      updatedAt: now,
    },
    {
      id: 'mpn-info-ng',
      name: 'MPN-Info NG',
      url: 'http://10.29.4.101:8080/',
      description:
        'Monitoring penerimaan negara dan analisis data setoran pajak KPP Pratama Batulicin.',
      category: 'Penerimaan',
      badge: 'v0.9.9',
      icon: 'brand-mpn',
      accent: 'navy',
      openInNewTab: true,
      visible: true,
      order: 1,
      updatedAt: now,
    },
  ];
}
