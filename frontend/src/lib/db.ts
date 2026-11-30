import type { CadetModel } from '../models/cadet';
import type { CadetRecord, UploadedPhoto } from '../types/cadet';

const configuredBase = import.meta.env.VITE_API_URL?.trim();
const API_BASE = (configuredBase ? configuredBase : '/api').replace(/\/+$/, '');

function errorMessage(payload: unknown, status: number): string {
  if (payload && typeof payload === 'object') {
    const record = payload as { error?: unknown; issues?: unknown };
    const base = typeof record.error === 'string'
      ? record.error
      : `Request failed with status ${status}.`;

    if (Array.isArray(record.issues) && record.issues.length > 0) {
      const details = record.issues
        .slice(0, 3)
        .map((issue) => {
          if (!issue || typeof issue !== 'object') return '';
          const item = issue as { index?: unknown; message?: unknown };
          const message = typeof item.message === 'string' ? item.message : '';
          const prefix = typeof item.index === 'number' ? `Row ${item.index + 1}: ` : '';
          return message ? `${prefix}${message}` : '';
        })
        .filter(Boolean)
        .join(' ');
      if (details) return `${base} ${details}`;
    }

    if (typeof record.error === 'string') return record.error;
  }
  return `Request failed with status ${status}.`;
}

const RETRYABLE_STATUSES = new Set([502, 503, 504]);
const RETRY_DELAYS_MS = [1000, 2000];

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function safePath(path: string): string {
  return path.startsWith('/access/') ? '/access/:code' : path;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const method = (init?.method ?? 'GET').toUpperCase();
  const retryable = method === 'GET';
  const attempts = retryable ? RETRY_DELAYS_MS.length + 1 : 1;
  const target = `${API_BASE}${safePath(path)}`;

  for (let attempt = 0; attempt < attempts; attempt += 1) {
    const headers = new Headers(init?.headers);
    headers.set('Accept', 'application/json');
    if (init?.body && !(init.body instanceof FormData)) headers.set('Content-Type', 'application/json');
    const apiToken = import.meta.env.VITE_API_TOKEN?.trim();
    if (apiToken) headers.set('x-api-token', apiToken);

    let response: Response;
    try {
      response = await fetch(`${API_BASE}${path}`, { ...init, headers });
    } catch (error) {
      if (retryable && attempt < attempts - 1) {
        await wait(RETRY_DELAYS_MS[attempt]);
        continue;
      }
      const detail = error instanceof Error ? error.message : 'Network error.';
      throw new Error(`Could not reach the cadet API at ${target}. ${detail}`);
    }

    const contentType = response.headers.get('content-type') ?? '';
    const payload: unknown = contentType.includes('application/json')
      ? await response.json().catch(() => null)
      : null;
    if (!response.ok) {
      if (retryable && RETRYABLE_STATUSES.has(response.status) && attempt < attempts - 1) {
        await wait(RETRY_DELAYS_MS[attempt]);
        continue;
      }
      if (payload === null && response.status >= 500) {
        throw new Error(`Cadet API returned ${response.status} at ${target}. Please retry.`);
      }
      throw new Error(errorMessage(payload, response.status));
    }
    return payload as T;
  }

  throw new Error(`Could not reach the cadet API at ${target}. Please retry.`);
}

export async function uploadPhoto(file: File): Promise<UploadedPhoto> {
  const body = new FormData();
  body.append('photo', file);
  const payload = await request<{ photo: UploadedPhoto }>('/uploads/photo', {
    method: 'POST',
    body,
  });
  return payload.photo;
}

export async function listCadets(): Promise<CadetRecord[]> {
  const payload = await request<{ cadets?: CadetRecord[] }>('/cadets');
  return Array.isArray(payload.cadets) ? payload.cadets : [];
}

export async function getCadet(key: string): Promise<CadetRecord | null> {
  try {
    const payload = await request<{ cadet: CadetRecord }>(`/cadets/${encodeURIComponent(key)}`);
    return payload.cadet;
  } catch (error) {
    if (error instanceof Error && error.message === 'Cadet not found.') return null;
    throw error;
  }
}

export async function getAccessCode(key: string): Promise<string> {
  const payload = await request<{ code: string }>(`/cadets/${encodeURIComponent(key)}/access-code`);
  return payload.code;
}

export async function getAccessCodes(keys: string[]): Promise<Record<string, string>> {
  const payload = await request<{ codes: Record<string, string> }>('/access-codes', {
    method: 'POST',
    body: JSON.stringify({ keys }),
  });
  return payload.codes ?? {};
}

export async function getCadetByAccessCode(code: string): Promise<CadetRecord | null> {
  try {
    const payload = await request<{ cadet: CadetRecord }>(`/access/${encodeURIComponent(code)}`);
    return payload.cadet;
  } catch (error) {
    if (error instanceof Error && error.message === 'Cadet not found.') return null;
    throw error;
  }
}

export async function addCadet(
  input: CadetModel,
): Promise<{ ok: true; record: CadetRecord } | { ok: false; error: string }> {
  try {
    const payload = await request<{ cadet: CadetRecord }>('/cadets', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    return { ok: true, record: payload.cadet };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : 'Could not save cadet.',
    };
  }
}

export async function updateCadet(
  key: string,
  input: CadetModel,
): Promise<{ ok: true; record: CadetRecord } | { ok: false; error: string }> {
  try {
    const payload = await request<{ cadet: CadetRecord }>(`/cadets/${encodeURIComponent(key)}`, {
      method: 'PUT',
      body: JSON.stringify(input),
    });
    return { ok: true, record: payload.cadet };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : 'Could not update cadet.',
    };
  }
}

export async function deleteCadet(key: string): Promise<{ deleted: number }> {
  return request<{ deleted: number }>(`/cadets/${encodeURIComponent(key)}`, { method: 'DELETE' });
}

export async function seedCadets(
  inputs: CadetModel[],
  replace = false,
): Promise<{ inserted: number; skipped: number }> {
  return request<{ inserted: number; skipped: number }>('/cadets/import', {
    method: 'POST',
    body: JSON.stringify({ cadets: inputs, replace }),
  });
}

export async function clearCadets(): Promise<{ deleted: number }> {
  return request<{ deleted: number }>('/cadets', { method: 'DELETE' });
}

