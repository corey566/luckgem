import type { Content } from '../types';

const base = import.meta.env.VITE_API_URL || '';

export async function api<T>(path: string, options?: RequestInit): Promise<T> {
  const isForm = typeof FormData !== 'undefined' && options?.body instanceof FormData;
  const response = await fetch(`${base}${path}`, {
    credentials: 'include',
    ...options,
    headers: isForm ? { ...(options?.headers || {}) } : { 'Content-Type': 'application/json', ...(options?.headers || {}) },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `Request failed (${response.status})`);
  return data as T;
}

export const getContent = () => api<Content>('/api/content');

export function adminHeaders(token: string): Record<string, string> {
  return token ? { Authorization: `Bearer ${token}` } : {};
}


export function whatsappUrl(number: string, text: string) {
  const digits = number.replace(/\D/g, '');
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}
