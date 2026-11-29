import type { CadetModel } from '../models/cadet';
import type { CadetRecord } from '../types/cadet';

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

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  headers.set('Accept', 'application/json');
  if (init?.body) headers.set('Content-Type', 'application/json');
  const apiToken = import.meta.env.VITE_API_TOKEN?.trim();
  if (apiToken) headers.set('x-api-token', apiToken);

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, { ...init, headers });
  } catch {
    throw new Error('Could not reach the cadet API. Is the server running?');
  }

  const contentType = response.headers.get('content-type') ?? '';
  const payload: unknown = contentType.includes('application/json')
    ? await response.json().catch(() => null)
    : null;
  if (!response.ok) {
    if (payload === null && response.status >= 500) {
      throw new Error('Could not reach the cadet API. Is the server running?');
    }
    throw new Error(errorMessage(payload, response.status));
  }
  return payload as T;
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

