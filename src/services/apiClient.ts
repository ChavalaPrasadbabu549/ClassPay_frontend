import { authService } from './authService';

export const API_BASE_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface ApiResult<T = undefined> {
  ok: boolean;
  data?: T;
  pagination?: PaginationMeta;
  unreadCount?: number;
  message: string;
}

export function buildQueryString(params: Record<string, string | number | undefined>): string {
  const searchParams = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') {
      searchParams.set(key, String(value));
    }
  }
  const qs = searchParams.toString();
  return qs ? `?${qs}` : '';
}

function extractError(
  data: { message?: string; errors?: Array<{ message?: string }> } | null,
  fallback: string,
): string {
  if (data?.errors && data.errors.length > 0 && data.errors[0]?.message) {
    return data.errors[0].message;
  }
  return data?.message || fallback;
}

export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<ApiResult<T>> {
  const token = authService.getToken();
  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers || {}),
      },
    });
    const json = await response.json().catch(() => null);
    if (!response.ok || !json?.success) {
      return {
        ok: false,
        message: extractError(json, `Request failed (${response.status}).`),
      };
    }
    return {
      ok: true,
      data: json.data as T,
      pagination: json.pagination as PaginationMeta | undefined,
      unreadCount: typeof json.unreadCount === 'number' ? json.unreadCount : undefined,
      message: json.message || 'Success',
    };
  } catch {
    return {
      ok: false,
      message: `Unable to reach backend server at ${API_BASE_URL}.`,
    };
  }
}
