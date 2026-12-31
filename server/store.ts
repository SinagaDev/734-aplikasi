import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  createDefaultApps,
  createDefaultSettings,
  DEFAULT_ADMIN_PASSWORD,
  DEFAULT_ADMIN_USERNAME,
} from './default-data.js';
import type {
  AdminAuthConfig,
  AppAccent,
  AppItem,
  PortalSettings,
  PublicPortalConfig,
  StoredPortalConfig,
} from './types.js';

const ALLOWED_ACCENTS = new Set<AppAccent>([
  'navy',
  'gold',
  'blue',
  'emerald',
  'slate',
  'rose',
  'indigo',
  'amber',
]);

export const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.resolve(process.cwd(), 'data');
export const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
const CONFIG_FILE = path.join(DATA_DIR, 'portal-config.json');

export function ensureDataDirs(): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

export function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function sanitizeImageRef(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith('/uploads/') || isValidHttpUrl(trimmed)) {
    return trimmed;
  }
  return undefined;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPasswordHash(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function safeEqualText(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf-8');
  const bufB = Buffer.from(b, 'utf-8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function createDefaultAuth(): AdminAuthConfig {
  return {
    username: DEFAULT_ADMIN_USERNAME,
    passwordHash: hashPassword(DEFAULT_ADMIN_PASSWORD),
  };
}

function slugify(value: string): string {
  const cleaned = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  return cleaned || 'app';
}

function normalizeApp(raw: unknown, fallbackOrder: number): AppItem {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Data aplikasi tidak valid.');
  }
  const obj = raw as Record<string, unknown>;
  const name = typeof obj.name === 'string' ? obj.name.trim() : '';
  const url = typeof obj.url === 'string' ? obj.url.trim() : '';
  if (!name) throw new Error('Nama aplikasi wajib diisi.');
  if (name.length > 80) throw new Error('Nama aplikasi maksimal 80 karakter.');
  if (!url || !isValidHttpUrl(url)) {
    throw new Error('URL aplikasi harus diawali http:// atau https://.');
  }

  const rawId = typeof obj.id === 'string' ? obj.id.trim() : '';
  const id =
    rawId && /^[a-zA-Z0-9_-]{1,64}$/.test(rawId)
      ? rawId
      : `${slugify(name)}-${crypto.randomBytes(3).toString('hex')}`;

  const accent =
    typeof obj.accent === 'string' && ALLOWED_ACCENTS.has(obj.accent as AppAccent)
      ? (obj.accent as AppAccent)
      : 'navy';

  const badge = typeof obj.badge === 'string' ? obj.badge.trim().slice(0, 32) : '';
  const category =
    typeof obj.category === 'string' && obj.category.trim()
      ? obj.category.trim().slice(0, 40)
      : 'Umum';
  const description =
    typeof obj.description === 'string' ? obj.description.trim().slice(0, 260) : '';
  const icon =
    typeof obj.icon === 'string' && obj.icon.trim()
      ? obj.icon.trim().slice(0, 40)
      : 'globe';

  return {
    id,
    name,
    url,
    description,
    category,
    badge: badge || undefined,
    icon,
    iconImage: sanitizeImageRef(obj.iconImage),
    coverImage: sanitizeImageRef(obj.coverImage),
    accent,
    openInNewTab: obj.openInNewTab !== false,
    visible: obj.visible !== false,
    order: typeof obj.order === 'number' && Number.isFinite(obj.order) ? obj.order : fallbackOrder,
    updatedAt: new Date().toISOString(),
  };
}

function normalizeSettings(raw: unknown, current: PortalSettings): PortalSettings {
  if (!raw || typeof raw !== 'object') return current;
  const obj = raw as Record<string, unknown>;
  const title =
    typeof obj.title === 'string' && obj.title.trim()
      ? obj.title.trim().slice(0, 80)
      : current.title;
  const subtitle =
    typeof obj.subtitle === 'string' ? obj.subtitle.trim().slice(0, 120) : current.subtitle;
  const unitCode =
    typeof obj.unitCode === 'string' && obj.unitCode.trim()
      ? obj.unitCode.trim().slice(0, 16)
      : current.unitCode;
  const notice =
    typeof obj.notice === 'string' ? obj.notice.trim().slice(0, 300) : current.notice;
  const footerText =
    typeof obj.footerText === 'string' ? obj.footerText.trim().slice(0, 180) : current.footerText;

  return {
    title,
    subtitle,
    unitCode,
    notice,
    footerText,
    logoImage: 'logoImage' in obj ? sanitizeImageRef(obj.logoImage) : current.logoImage,
    heroImage: 'heroImage' in obj ? sanitizeImageRef(obj.heroImage) : current.heroImage,
    showHealthStatus:
      typeof obj.showHealthStatus === 'boolean' ? obj.showHealthStatus : current.showHealthStatus,
    showClock: typeof obj.showClock === 'boolean' ? obj.showClock : current.showClock,
    showSearch: typeof obj.showSearch === 'boolean' ? obj.showSearch : current.showSearch,
    showCategoryFilter:
      typeof obj.showCategoryFilter === 'boolean'
        ? obj.showCategoryFilter
        : current.showCategoryFilter,
    defaultView:
      obj.defaultView === 'list' || obj.defaultView === 'grid'
        ? obj.defaultView
        : current.defaultView,
  };
}

function createDefaultStoredConfig(): StoredPortalConfig {
  return {
    version: 2,
    settings: createDefaultSettings(),
    apps: createDefaultApps(),
    auth: createDefaultAuth(),
    updatedAt: new Date().toISOString(),
  };
}

export class PortalStore {
  private config: StoredPortalConfig;

  constructor() {
    ensureDataDirs();
    this.config = this.loadFromDisk();
  }

  private loadFromDisk(): StoredPortalConfig {
    if (!fs.existsSync(CONFIG_FILE)) {
      const defaults = createDefaultStoredConfig();
      this.writeAtomic(defaults);
      return defaults;
    }
    try {
      const raw = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf-8')) as Partial<StoredPortalConfig>;
      const defaultSettings = createDefaultSettings();
      const apps = Array.isArray(raw.apps)
        ? raw.apps
            .map((item, idx) => normalizeApp(item, idx))
            .sort((a, b) => a.order - b.order)
            .map((item, idx) => ({ ...item, order: idx }))
        : createDefaultApps();

      const hasValidAuth =
        raw.auth &&
        typeof raw.auth.username === 'string' &&
        raw.auth.username.trim().length > 0 &&
        typeof raw.auth.passwordHash === 'string' &&
        raw.auth.passwordHash.includes(':');

      const loaded: StoredPortalConfig = {
        version: 2,
        settings: normalizeSettings(raw.settings, defaultSettings),
        apps,
        auth: hasValidAuth ? (raw.auth as AdminAuthConfig) : createDefaultAuth(),
        updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : new Date().toISOString(),
      };

      // Persist migration once if auth block was missing from older config
      if (!hasValidAuth) {
        this.writeAtomic(loaded);
      }
      return loaded;
    } catch (err) {
      console.error('Gagal membaca portal-config.json, menggunakan config default:', err);
      return createDefaultStoredConfig();
    }
  }

  private writeAtomic(next: StoredPortalConfig): void {
    ensureDataDirs();
    const tmpFile = `${CONFIG_FILE}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(next, null, 2), 'utf-8');
    fs.renameSync(tmpFile, CONFIG_FILE);
  }

  private save(next: StoredPortalConfig): PublicPortalConfig {
    next.updatedAt = new Date().toISOString();
    next.apps = [...next.apps]
      .sort((a, b) => a.order - b.order)
      .map((item, idx) => ({ ...item, order: idx }));
    this.writeAtomic(next);
    this.config = next;
    return this.getPublicConfig(true);
  }

  getRawConfig(): StoredPortalConfig {
    return this.config;
  }

  getPublicConfig(includeHidden: boolean): PublicPortalConfig {
    return {
      version: this.config.version,
      settings: this.config.settings,
      apps: includeHidden ? this.config.apps : this.config.apps.filter((item) => item.visible),
      adminUsername: this.config.auth.username,
      updatedAt: this.config.updatedAt,
    };
  }

  verifyCredentials(username: string, password: string): boolean {
    const userOk = safeEqualText(username.trim(), this.config.auth.username);
    const passOk = verifyPasswordHash(password, this.config.auth.passwordHash);
    return userOk && passOk;
  }

  updateSettings(
    rawSettings: unknown,
    authUpdate?: { newUsername?: string; currentPassword?: string; newPassword?: string },
  ): PublicPortalConfig {
    let nextAuth = this.config.auth;
    if (authUpdate?.newPassword) {
      if (!authUpdate.currentPassword || !verifyPasswordHash(authUpdate.currentPassword, nextAuth.passwordHash)) {
        throw new Error('Password saat ini tidak sesuai.');
      }
      const nextPass = authUpdate.newPassword.trim();
      if (nextPass.length < 4 || nextPass.length > 64) {
        throw new Error('Password baru harus 4–64 karakter.');
      }
      nextAuth = {
        username:
          authUpdate.newUsername?.trim() && authUpdate.newUsername.trim().length <= 40
            ? authUpdate.newUsername.trim()
            : nextAuth.username,
        passwordHash: hashPassword(nextPass),
      };
    } else if (authUpdate?.newUsername && authUpdate.newUsername.trim() !== nextAuth.username) {
      const candidate = authUpdate.newUsername.trim();
      if (candidate.length < 2 || candidate.length > 40) {
        throw new Error('Username harus 2–40 karakter.');
      }
      nextAuth = { ...nextAuth, username: candidate };
    }

    return this.save({
      ...this.config,
      settings: normalizeSettings(rawSettings, this.config.settings),
      auth: nextAuth,
    });
  }

  createApp(raw: unknown): { config: PublicPortalConfig; app: AppItem } {
    const app = normalizeApp(
      { ...(raw && typeof raw === 'object' ? raw : {}), id: '' },
      this.config.apps.length,
    );
    const config = this.save({
      ...this.config,
      apps: [...this.config.apps, app],
    });
    return { config, app };
  }

  updateApp(id: string, raw: unknown): { config: PublicPortalConfig; app: AppItem } {
    const idx = this.config.apps.findIndex((item) => item.id === id);
    if (idx === -1) {
      throw new Error('NOT_FOUND');
    }
    const existing = this.config.apps[idx];
    const patch = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
    const merged = {
      ...existing,
      ...patch,
      id: existing.id,
      order: typeof patch.order === 'number' ? patch.order : existing.order,
    };
    const updated = normalizeApp(merged, existing.order);
    const nextApps = [...this.config.apps];
    nextApps[idx] = updated;
    const config = this.save({ ...this.config, apps: nextApps });
    return { config, app: updated };
  }

  deleteApp(id: string): PublicPortalConfig {
    const target = this.config.apps.find((item) => item.id === id);
    if (!target) {
      throw new Error('NOT_FOUND');
    }
    const nextApps = this.config.apps.filter((item) => item.id !== id);
    return this.save({ ...this.config, apps: nextApps });
  }

  reorderApps(orderedIds: string[]): PublicPortalConfig {
    const byId = new Map(this.config.apps.map((item) => [item.id, item]));
    const nextApps: AppItem[] = [];
    const seen = new Set<string>();

    for (const id of orderedIds) {
      const found = byId.get(id);
      if (found && !seen.has(id)) {
        nextApps.push({ ...found, order: nextApps.length });
        seen.add(id);
      }
    }
    for (const item of this.config.apps) {
      if (!seen.has(item.id)) {
        nextApps.push({ ...item, order: nextApps.length });
      }
    }
    return this.save({ ...this.config, apps: nextApps });
  }

  importConfig(raw: unknown): PublicPortalConfig {
    if (!raw || typeof raw !== 'object') {
      throw new Error('File backup tidak valid.');
    }
    const obj = raw as Record<string, unknown>;
    if (!Array.isArray(obj.apps)) {
      throw new Error('File backup harus memiliki daftar apps.');
    }
    const apps = obj.apps.map((item, idx) => normalizeApp(item, idx));
    const settings = normalizeSettings(obj.settings, this.config.settings);
    return this.save({
      ...this.config,
      settings,
      apps,
    });
  }
}
