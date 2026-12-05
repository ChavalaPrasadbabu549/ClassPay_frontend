import { AuthUser, Role } from '../types';
import { PaginationMeta } from './apiClient';
import { getInitials } from '../utils/formatters';

const API_BASE_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
const TOKEN_STORAGE_KEY = 'classpay_auth_token';
const USER_STORAGE_KEY = 'classpay_auth_user';

export interface BackendUserPayload {
  id: string;
  adminCode?: string;
  studentId?: string;
  name: string;
  email: string;
  mobile: string;
  role: Role;
  classId?: string;
  assignedClasses?: string[];
}

export interface ApiAuthResult {
  ok: boolean;
  networkError?: boolean;
  message?: string;
  token?: string;
  user?: AuthUser;
}

export interface ApiBasicResult {
  ok: boolean;
  networkError?: boolean;
  message: string;
}

export interface ApiSessionToken {
  _id: string;
  sessionCode: string;
  userId: string;
  userCode: string;
  userName: string;
  role: Role;
  device: string;
  ipAddress: string;
  issuedAt: string;
  expiresAt: string;
  current: boolean;
}

export interface ApiSessionListResult {
  ok: boolean;
  data?: ApiSessionToken[];
  pagination?: PaginationMeta;
  message: string;
}

function mapBackendUser(u: BackendUserPayload): AuthUser {
  return {
    id: u.studentId || u.adminCode || u.id,
    role: u.role,
    name: u.name,
    email: u.email,
    mobile: u.mobile,
    avatarInitials: getInitials(u.name),
  };
}

export const authService = {
  getToken(): string | null {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  },

  getStoredUser(): AuthUser | null {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    if (!token || !raw) return null;
    try {
      return JSON.parse(raw) as AuthUser;
    } catch {
      return null;
    }
  },

  saveSession(token: string, user: AuthUser): void {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
  },

  clearSession(): void {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(USER_STORAGE_KEY);
  },

  async login(identifier: string, password: string): Promise<ApiAuthResult> {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: identifier.trim(), password }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.success || !data?.user || !data?.token) {
        return {
          ok: false,
          message: data?.message || `Authentication failed (${response.status}).`,
        };
      }
      const user = mapBackendUser(data.user as BackendUserPayload);
      return {
        ok: true,
        token: data.token as string,
        user,
        message: `Signed in as ${user.name}.`,
      };
    } catch {
      return {
        ok: false,
        networkError: true,
        message: `Unable to reach backend server at ${API_BASE_URL}. Start the backend server and retry.`,
      };
    }
  },

  async getMe(): Promise<ApiAuthResult> {
    const token = this.getToken();
    if (!token) return { ok: false, message: 'No session token.' };
    try {
      const response = await fetch(`${API_BASE_URL}/auth/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.success || !data?.user) {
        return { ok: false, message: data?.message || 'Session expired.' };
      }
      const user = mapBackendUser(data.user as BackendUserPayload);
      return { ok: true, token, user };
    } catch {
      return { ok: false, networkError: true, message: 'Backend unreachable.' };
    }
  },

  async updateProfile(payload: { name: string; email: string; mobile: string }): Promise<ApiAuthResult> {
    const token = this.getToken();
    if (!token) return { ok: false, message: 'Authentication token missing. Please sign in again.' };
    try {
      const response = await fetch(`${API_BASE_URL}/auth/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: payload.name.trim(),
          email: payload.email.trim(),
          mobile: payload.mobile.trim(),
        }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.success || !data?.user) {
        return {
          ok: false,
          message: data?.message || `Failed to update profile (${response.status}).`,
        };
      }
      const user = mapBackendUser(data.user as BackendUserPayload);
      this.saveSession(token, user);
      return {
        ok: true,
        token,
        user,
        message: data.message || 'Profile details updated successfully.',
      };
    } catch {
      return {
        ok: false,
        networkError: true,
        message: `Unable to reach backend server at ${API_BASE_URL}.`,
      };
    }
  },

  async changePassword(currentPassword: string, newPassword: string): Promise<ApiBasicResult> {
    const token = this.getToken();
    if (!token) return { ok: false, message: 'Authentication token missing. Please sign in again.' };
    try {
      const response = await fetch(`${API_BASE_URL}/auth/change-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.success) {
        return {
          ok: false,
          message: data?.message || `Unable to change password (${response.status}).`,
        };
      }
      return {
        ok: true,
        message: data.message || 'Password updated successfully.',
      };
    } catch {
      return {
        ok: false,
        networkError: true,
        message: `Unable to reach backend server at ${API_BASE_URL}.`,
      };
    }
  },

  async forgotPassword(identifier: string): Promise<ApiBasicResult> {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: identifier.trim() }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.success) {
        return { ok: false, message: data?.message || 'Unable to process reset request.' };
      }
      return {
        ok: true,
        message: data.message || 'Verification OTP & reset instructions dispatched.',
      };
    } catch {
      return {
        ok: false,
        networkError: true,
        message: `Unable to reach backend server at ${API_BASE_URL}.`,
      };
    }
  },

  async resetPassword(identifier: string, otp: string, newPassword: string): Promise<ApiBasicResult> {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: identifier.trim(),
          otp: otp.trim(),
          newPassword,
        }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.success) {
        return { ok: false, message: data?.message || 'Invalid or expired OTP.' };
      }
      return {
        ok: true,
        message: data.message || 'Password reset confirmed. You can now sign in.',
      };
    } catch {
      return {
        ok: false,
        networkError: true,
        message: `Unable to reach backend server at ${API_BASE_URL}.`,
      };
    }
  },

  async logoutSession(): Promise<void> {
    const token = this.getToken();
    if (!token) return;
    try {
      await fetch(`${API_BASE_URL}/auth/logout`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
    } catch {
      // ignore network failure during local sign-out
    }
  },

  async getSessions(params?: { page?: number; limit?: number; search?: string }): Promise<ApiSessionListResult> {
    const token = this.getToken();
    if (!token) return { ok: false, message: 'Authentication token missing.' };
    const qsParams = new URLSearchParams();
    if (params?.page) qsParams.set('page', String(params.page));
    if (params?.limit) qsParams.set('limit', String(params.limit));
    if (params?.search?.trim()) qsParams.set('search', params.search.trim());
    const qs = qsParams.toString() ? `?${qsParams.toString()}` : '';
    try {
      const response = await fetch(`${API_BASE_URL}/auth/sessions${qs}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.success) {
        return { ok: false, message: data?.message || `Failed to load sessions (${response.status}).` };
      }
      return {
        ok: true,
        data: data.data as ApiSessionToken[],
        pagination: data.pagination as PaginationMeta | undefined,
        message: 'Sessions loaded.',
      };
    } catch {
      return { ok: false, message: `Unable to reach backend server at ${API_BASE_URL}.` };
    }
  },

  async revokeSession(sessionId: string): Promise<ApiBasicResult> {
    const token = this.getToken();
    if (!token) return { ok: false, message: 'Authentication token missing.' };
    try {
      const response = await fetch(`${API_BASE_URL}/auth/sessions/${sessionId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.success) {
        return { ok: false, message: data?.message || `Failed to revoke session (${response.status}).` };
      }
      return { ok: true, message: data.message || 'Session revoked.' };
    } catch {
      return { ok: false, networkError: true, message: `Unable to reach backend server at ${API_BASE_URL}.` };
    }
  },
};
