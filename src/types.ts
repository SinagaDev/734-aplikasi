export type AppAccent =
  | 'navy'
  | 'gold'
  | 'blue'
  | 'emerald'
  | 'slate'
  | 'rose'
  | 'indigo'
  | 'amber';

export interface AppItem {
  id: string;
  name: string;
  url: string;
  description: string;
  category: string;
  badge?: string;
  icon: string;
  iconImage?: string;
  coverImage?: string;
  accent: AppAccent;
  openInNewTab: boolean;
  visible: boolean;
  order: number;
  updatedAt: string;
}

export interface PortalSettings {
  title: string;
  subtitle: string;
  unitCode: string;
  notice: string;
  footerText: string;
  logoImage?: string;
  heroImage?: string;
  showHealthStatus: boolean;
  showClock: boolean;
  showSearch: boolean;
  showCategoryFilter: boolean;
  defaultView: 'grid' | 'list';
}

export interface PublicPortalConfig {
  version: number;
  settings: PortalSettings;
  apps: AppItem[];
  adminUsername: string;
  updatedAt: string;
}

export interface AuthState {
  authenticated: boolean;
  username: string | null;
}

export interface AppHealthResult {
  id: string;
  status: 'online' | 'offline';
  httpStatus: number | null;
  latencyMs: number | null;
  checkedAt: string;
}

export interface AppFormPayload {
  name: string;
  url: string;
  description: string;
  category: string;
  badge?: string;
  icon: string;
  iconImage?: string;
  coverImage?: string;
  accent: AppAccent;
  openInNewTab: boolean;
  visible: boolean;
}
