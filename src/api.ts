import type {
  AppFormPayload,
  AppHealthResult,
  AppItem,
  AuthState,
  PortalSettings,
  PublicPortalConfig,
} from './types';

class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string> | undefined),
  };
  if (options.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(path, {
    ...options,
    headers,
    credentials: 'same-origin',
  });
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    throw new ApiError(
      res.status,
      typeof data.error === 'string' ? data.error : `Permintaan gagal (${res.status})`,
    );
  }
  return data as T;
}

export function fetchAuthState(): Promise<AuthState> {
  return request<AuthState>('/api/auth/me');
}

export function login(username: string, password: string): Promise<AuthState> {
  return request<AuthState>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });
}

export function logout(): Promise<AuthState> {
  return request<AuthState>('/api/auth/logout', { method: 'POST' });
}

export function fetchPortal(): Promise<PublicPortalConfig> {
  return request<PublicPortalConfig>('/api/portal');
}

export function fetchHealthCheck(): Promise<{ results: AppHealthResult[]; checkedAt: string }> {
  return request('/api/health-check');
}

export function updatePortalSettings(
  settings: PortalSettings,
  authUpdate?: { newUsername?: string; currentPassword?: string; newPassword?: string },
): Promise<PublicPortalConfig> {
  return request('/api/portal', {
    method: 'PUT',
    body: JSON.stringify({ settings, authUpdate }),
  });
}

export function createApp(
  payload: AppFormPayload,
): Promise<{ config: PublicPortalConfig; app: AppItem }> {
  return request('/api/apps', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateApp(
  id: string,
  payload: Partial<AppFormPayload> & { order?: number },
): Promise<{ config: PublicPortalConfig; app: AppItem }> {
  return request(`/api/apps/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function deleteApp(id: string): Promise<PublicPortalConfig> {
  return request(`/api/apps/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export function reorderApps(orderedIds: string[]): Promise<PublicPortalConfig> {
  return request('/api/apps/reorder', {
    method: 'PATCH',
    body: JSON.stringify({ orderedIds }),
  });
}

export function uploadImage(dataUrl: string): Promise<{ url: string }> {
  return request('/api/upload-image', {
    method: 'POST',
    body: JSON.stringify({ dataUrl }),
  });
}

export function importPortalConfig(payload: unknown): Promise<PublicPortalConfig> {
  return request('/api/import', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export { ApiError };
