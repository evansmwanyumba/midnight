import type { MidnightEvent, Quote } from './types';

export const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') || '';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init?.headers },
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.error?.code || `REQUEST_FAILED_${response.status}`);
  }
  return response.json() as Promise<T>;
}

export const api = {
  time: () => request<{ serverTimestamp: number; iso: string }>('/api/time'),
  events: () => request<{ events: MidnightEvent[] }>('/api/events'),
  claim: (eventSlug: string, visitorId: string) =>
    request<{ success: boolean; eventSlug: string; quote: Quote }>('/api/moments/claim', {
      method: 'POST',
      body: JSON.stringify({ eventSlug, visitorId }),
    }),
  adminStats: (token: string) => request<any>('/api/admin/stats', {
    headers: { Authorization: `Bearer ${token}` },
  }),
  adminLogin: (username: string, password: string) =>
    request<{ success: boolean; token: string; username: string; mustChangePassword: boolean }>(
      '/api/admin/login',
      { method: 'POST', body: JSON.stringify({ username, password }) }
    ),
  adminChangePassword: (token: string, password: string, confirmPassword: string) =>
    request<{ success: boolean; mustChangePassword: boolean }>('/api/admin/password', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ password, confirmPassword }),
    }),
};
