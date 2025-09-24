import type { OpenF1Driver, OpenF1Session } from './types';

const OPENF1_BASE = 'https://api.openf1.org';

async function httpGet<T>(path: string, params?: Record<string, string | number | boolean | undefined>): Promise<T> {
  const url = new URL(path, OPENF1_BASE);
  if (params) {
    Object.entries(params).forEach(([k, v]) => {
      if (v === undefined || v === null) return;
      url.searchParams.set(k, String(v));
    });
  }
  const res = await fetch(url.toString(), { next: { revalidate: 60 } });
  if (!res.ok) throw new Error(`OpenF1 error ${res.status}`);
  return res.json();
}

export async function getDrivers(params?: { session_key?: number; year?: number }): Promise<OpenF1Driver[]> {
  return httpGet<OpenF1Driver[]>('/v1/drivers', params);
}

export async function getLatestSessions(limit = 10): Promise<OpenF1Session[]> {
  return httpGet<OpenF1Session[]>('/v1/sessions', { limit, order: 'date_start_desc' as any });
}


