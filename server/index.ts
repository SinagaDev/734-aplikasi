import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import https from 'node:https';
import os from 'node:os';
import path from 'node:path';
import { PortalStore, UPLOADS_DIR } from './store.js';
import type { AppHealthResult } from './types.js';

const PORT = Number(process.env.PORT || 8070);
const HOST = process.env.HOST || '0.0.0.0';
const DIST_DIR = path.resolve(process.cwd(), 'dist');
const MAX_JSON_BYTES = 1024 * 1024; // 1 MB
const MAX_UPLOAD_BYTES = 2 * 1024 * 1024; // 2 MB (allows banner/hero & logo images)
const SESSION_COOKIE = 'portal734_session';
const SESSION_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

interface SessionEntry {
  username: string;
  expiresAt: number;
}

const sessions = new Map<string, SessionEntry>();
const failedLogins = new Map<string, { count: number; resetAt: number }>();

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
};

const store = new PortalStore();

function parseCookies(req: http.IncomingMessage): Record<string, string> {
  const header = req.headers.cookie;
  const result: Record<string, string> = {};
  if (!header) return result;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    try {
      result[key] = decodeURIComponent(val);
    } catch {
      result[key] = val;
    }
  }
  return result;
}

function getSession(req: http.IncomingMessage): SessionEntry | null {
  const token = parseCookies(req)[SESSION_COOKIE];
  if (!token) return null;
  const entry = sessions.get(token);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    sessions.delete(token);
    return null;
  }
  return entry;
}

function setSessionCookie(res: http.ServerResponse, token: string): void {
  const maxAge = Math.floor(SESSION_TTL_MS / 1000);
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE}=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAge}`,
  );
}

function clearSessionCookie(res: http.ServerResponse): void {
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`,
  );
}

function sendJson(res: http.ServerResponse, status: number, body: unknown): void {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(JSON.stringify(body));
}

function readJsonBody(req: http.IncomingMessage, maxBytes = MAX_JSON_BYTES): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let total = 0;
    req.on('data', (chunk: Buffer) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error('PAYLOAD_TOO_LARGE'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (total === 0) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf-8')));
      } catch {
        reject(new Error('INVALID_JSON'));
      }
    });
    req.on('error', reject);
  });
}

function requireAuth(req: http.IncomingMessage, res: http.ServerResponse): SessionEntry | null {
  const session = getSession(req);
  if (!session) {
    sendJson(res, 401, { error: 'Silakan login terlebih dahulu untuk mengubah dashboard.' });
    return null;
  }
  return session;
}

function probeUrl(id: string, targetUrl: string): Promise<AppHealthResult> {
  return new Promise((resolve) => {
    const checkedAt = new Date().toISOString();
    const start = Date.now();
    let settled = false;

    const finish = (status: 'online' | 'offline', httpStatus: number | null) => {
      if (settled) return;
      settled = true;
      resolve({
        id,
        status,
        httpStatus,
        latencyMs: status === 'online' ? Date.now() - start : null,
        checkedAt,
      });
    };

    try {
      const parsed = new URL(targetUrl);
      const client = parsed.protocol === 'https:' ? https : http;
      const req = client.request(
        {
          protocol: parsed.protocol,
          hostname: parsed.hostname,
          port: parsed.port || (parsed.protocol === 'https:' ? 443 : 80),
          path: `${parsed.pathname}${parsed.search}`,
          method: 'GET',
          timeout: 2500,
          rejectUnauthorized: false,
          headers: {
            'User-Agent': 'Portal-734-HealthCheck/1.0',
          },
        },
        (resp) => {
          resp.resume();
          finish('online', resp.statusCode ?? null);
        },
      );
      req.on('timeout', () => {
        req.destroy();
        finish('offline', null);
      });
      req.on('error', () => {
        finish('offline', null);
      });
      req.end();
    } catch {
      finish('offline', null);
    }
  });
}

function detectImageExtension(buf: Buffer): '.png' | '.jpg' | '.webp' | null {
  if (buf.length >= 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return '.png';
  }
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return '.jpg';
  }
  if (
    buf.length >= 12 &&
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return '.webp';
  }
  return null;
}

function serveFileSafe(
  res: http.ServerResponse,
  baseDir: string,
  relativePath: string,
  cacheControl: string,
): boolean {
  const safePath = path.resolve(baseDir, relativePath);
  const normalizedBase = baseDir.endsWith(path.sep) ? baseDir : `${baseDir}${path.sep}`;
  if (safePath !== baseDir && !safePath.startsWith(normalizedBase)) {
    return false;
  }
  if (!fs.existsSync(safePath) || !fs.statSync(safePath).isFile()) {
    return false;
  }
  const ext = path.extname(safePath).toLowerCase();
  const contentType = MIME_TYPES[ext] ?? 'application/octet-stream';
  res.writeHead(200, {
    'Content-Type': contentType,
    'Cache-Control': cacheControl,
    'X-Content-Type-Options': 'nosniff',
  });
  fs.createReadStream(safePath).pipe(res);
  return true;
}

async function handleApi(
  req: http.IncomingMessage,
  res: http.ServerResponse,
  pathname: string,
): Promise<void> {
  const method = req.method ?? 'GET';

  if (pathname === '/api/auth/me' && method === 'GET') {
    const session = getSession(req);
    sendJson(res, 200, {
      authenticated: Boolean(session),
      username: session?.username ?? null,
    });
    return;
  }

  if (pathname === '/api/auth/login' && method === 'POST') {
    const ip = req.socket.remoteAddress ?? 'unknown';
    const now = Date.now();
    const record = failedLogins.get(ip);
    if (record && now < record.resetAt && record.count >= 8) {
      sendJson(res, 429, {
        error: 'Terlalu banyak percobaan login. Tunggu 1 menit lalu coba lagi.',
      });
      return;
    }

    const body = (await readJsonBody(req)) as Record<string, unknown>;
    const username = typeof body.username === 'string' ? body.username : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!store.verifyCredentials(username, password)) {
      const nextCount = record && now < record.resetAt ? record.count + 1 : 1;
      failedLogins.set(ip, { count: nextCount, resetAt: now + 60_000 });
      sendJson(res, 401, { error: 'Username atau password salah.' });
      return;
    }

    failedLogins.delete(ip);
    const token = crypto.randomBytes(32).toString('hex');
    const cleanUser = store.getRawConfig().auth.username;
    sessions.set(token, { username: cleanUser, expiresAt: now + SESSION_TTL_MS });
    setSessionCookie(res, token);
    sendJson(res, 200, { authenticated: true, username: cleanUser });
    return;
  }

  if (pathname === '/api/auth/logout' && method === 'POST') {
    const token = parseCookies(req)[SESSION_COOKIE];
    if (token) sessions.delete(token);
    clearSessionCookie(res);
    sendJson(res, 200, { authenticated: false, username: null });
    return;
  }

  if (pathname === '/api/portal' && method === 'GET') {
    const session = getSession(req);
    sendJson(res, 200, store.getPublicConfig(Boolean(session)));
    return;
  }

  if (pathname === '/api/health-check' && method === 'GET') {
    const session = getSession(req);
    const apps = store.getRawConfig().apps.filter((app) => Boolean(session) || app.visible);
    const results = await Promise.all(apps.map((app) => probeUrl(app.id, app.url)));
    sendJson(res, 200, { results, checkedAt: new Date().toISOString() });
    return;
  }

  if (pathname === '/api/portal' && method === 'PUT') {
    const session = requireAuth(req, res);
    if (!session) return;
    const body = (await readJsonBody(req)) as Record<string, unknown>;
    const authUpdate =
      body.authUpdate && typeof body.authUpdate === 'object'
        ? (body.authUpdate as {
            newUsername?: string;
            currentPassword?: string;
            newPassword?: string;
          })
        : undefined;
    const updated = store.updateSettings(body.settings, authUpdate);
    // Keep session username in sync if admin renamed the account
    if (authUpdate?.newUsername?.trim()) {
      session.username = updated.adminUsername;
    }
    sendJson(res, 200, updated);
    return;
  }

  if (pathname === '/api/apps' && method === 'POST') {
    if (!requireAuth(req, res)) return;
    const body = await readJsonBody(req);
    const result = store.createApp(body);
    sendJson(res, 201, result);
    return;
  }

  if (pathname === '/api/apps/reorder' && method === 'PATCH') {
    if (!requireAuth(req, res)) return;
    const body = (await readJsonBody(req)) as Record<string, unknown>;
    const ids = Array.isArray(body.orderedIds)
      ? body.orderedIds.filter((item): item is string => typeof item === 'string')
      : null;
    if (!ids) {
      sendJson(res, 400, { error: 'orderedIds wajib berupa array string.' });
      return;
    }
    const updated = store.reorderApps(ids);
    sendJson(res, 200, updated);
    return;
  }

  if (pathname.startsWith('/api/apps/')) {
    const id = decodeURIComponent(pathname.slice('/api/apps/'.length));
    if (!id || id.includes('/')) {
      sendJson(res, 400, { error: 'ID aplikasi tidak valid.' });
      return;
    }
    if (method === 'PUT') {
      if (!requireAuth(req, res)) return;
      const body = await readJsonBody(req);
      const result = store.updateApp(id, body);
      sendJson(res, 200, result);
      return;
    }
    if (method === 'DELETE') {
      if (!requireAuth(req, res)) return;
      const updated = store.deleteApp(id);
      sendJson(res, 200, updated);
      return;
    }
  }

  if ((pathname === '/api/upload-image' || pathname === '/api/upload-icon') && method === 'POST') {
    if (!requireAuth(req, res)) return;
    const body = (await readJsonBody(req, MAX_UPLOAD_BYTES * 2)) as Record<string, unknown>;
    const dataUrl = typeof body.dataUrl === 'string' ? body.dataUrl : '';
    const match = /^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
    if (!match) {
      sendJson(res, 400, { error: 'Format gambar harus PNG, JPG, atau WebP.' });
      return;
    }
    const buffer = Buffer.from(match[2], 'base64');
    if (buffer.length > MAX_UPLOAD_BYTES) {
      sendJson(res, 400, { error: 'Ukuran gambar maksimal 2 MB.' });
      return;
    }
    const ext = detectImageExtension(buffer);
    if (!ext) {
      sendJson(res, 400, { error: 'Isi file gambar tidak valid.' });
      return;
    }
    const filename = `img-${crypto.randomBytes(8).toString('hex')}${ext}`;
    fs.writeFileSync(path.join(UPLOADS_DIR, filename), buffer);
    sendJson(res, 201, { url: `/uploads/${filename}` });
    return;
  }

  if (pathname === '/api/export' && method === 'GET') {
    if (!requireAuth(req, res)) return;
    const pub = store.getPublicConfig(true);
    res.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': 'attachment; filename="portal-734-backup.json"',
      'Cache-Control': 'no-store',
    });
    res.end(
      JSON.stringify(
        {
          version: pub.version,
          settings: pub.settings,
          apps: pub.apps,
          exportedAt: new Date().toISOString(),
        },
        null,
        2,
      ),
    );
    return;
  }

  if (pathname === '/api/import' && method === 'POST') {
    if (!requireAuth(req, res)) return;
    const body = await readJsonBody(req);
    const updated = store.importConfig(body);
    sendJson(res, 200, updated);
    return;
  }

  sendJson(res, 404, { error: 'Endpoint tidak ditemukan.' });
}

const server = http.createServer(async (req, res) => {
  const reqUrl = new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`);
  const pathname = reqUrl.pathname;

  try {
    if (pathname.startsWith('/api/')) {
      await handleApi(req, res, pathname);
      return;
    }

    if (pathname.startsWith('/uploads/')) {
      const filename = path.basename(decodeURIComponent(pathname.slice('/uploads/'.length)));
      if (serveFileSafe(res, UPLOADS_DIR, filename, 'public, max-age=86400')) {
        return;
      }
      sendJson(res, 404, { error: 'File tidak ditemukan.' });
      return;
    }

    if (!fs.existsSync(DIST_DIR)) {
      res.writeHead(503, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Build frontend belum tersedia. Jalankan "npm run build" terlebih dahulu.');
      return;
    }

    const relative = pathname === '/' ? 'index.html' : decodeURIComponent(pathname.slice(1));
    const cache = pathname.startsWith('/assets/')
      ? 'public, max-age=31536000, immutable'
      : 'no-cache';
    if (serveFileSafe(res, DIST_DIR, relative, cache)) {
      return;
    }
    serveFileSafe(res, DIST_DIR, 'index.html', 'no-cache');
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Terjadi kesalahan server.';
    if (message === 'NOT_FOUND') {
      sendJson(res, 404, { error: 'Aplikasi tidak ditemukan.' });
    } else if (message === 'PAYLOAD_TOO_LARGE') {
      sendJson(res, 413, { error: 'Ukuran data terlalu besar.' });
    } else if (message === 'INVALID_JSON') {
      sendJson(res, 400, { error: 'Format JSON tidak valid.' });
    } else {
      sendJson(res, 400, { error: message });
    }
  }
});

function getLanAddresses(): string[] {
  const nets = os.networkInterfaces();
  const addresses: string[] = [];
  for (const entries of Object.values(nets)) {
    for (const net of entries ?? []) {
      if (net.family === 'IPv4' && !net.internal) {
        addresses.push(net.address);
      }
    }
  }
  return addresses;
}

server.listen(PORT, HOST, () => {
  console.log('');
  console.log('  Portal Aplikasi 734 — KPP Pratama Batulicin');
  console.log(`  Lokal : http://localhost:${PORT}/`);
  for (const ip of getLanAddresses()) {
    console.log(`  LAN   : http://${ip}:${PORT}/`);
  }
  console.log(`  Data  : ${path.resolve(process.cwd(), 'data', 'portal-config.json')}`);
  console.log('');
});

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    server.close(() => process.exit(0));
  });
}
