import { AccountStatus } from '../types';
import { ApiResult, apiRequest, buildQueryString } from './apiClient';

export interface ApiAssignedClass {
  _id: string;
  classCode: string;
  name: string;
  academicYear?: string;
  status?: AccountStatus;
}

export interface ApiLoginActivity {
  _id?: string;
  timestamp: string;
  ipAddress?: string;
  device?: string;
  status: 'Success' | 'Failed';
}

export interface ApiAdmin {
  _id: string;
  adminCode?: string;
  name: string;
  email: string;
  mobile: string;
  status: AccountStatus;
  assignedClasses: ApiAssignedClass[];
  loginActivity: ApiLoginActivity[];
  createdAt?: string;
  updatedAt?: string;
}

export interface ApiClassRecord {
  _id: string;
  classCode: string;
  name: string;
  academicYear: string;
  feeAmount: number;
  status: AccountStatus;
  assignedAdmin?: { _id: string; adminCode?: string; name: string; email: string } | string | null;
}

export interface ApiAdminWiseReportItem {
  adminId: string;
  adminCode?: string;
  name: string;
  email: string;
  status: AccountStatus;
  totalClasses: number;
  totalStudents: number;
  collectedAmount: number;
  pendingAmount: number;
}

export const adminService = {
  getAdmins(params?: {
    page?: number;
    limit?: number;
    search?: string;
    status?: 'All' | AccountStatus;
  }): Promise<ApiResult<ApiAdmin[]>> {
    const qs = params ? buildQueryString(params) : '';
    return apiRequest<ApiAdmin[]>(`/admins${qs}`);
  },

  getClasses(params?: {
    page?: number;
    limit?: number;
    search?: string;
    status?: 'All' | AccountStatus;
  }): Promise<ApiResult<ApiClassRecord[]>> {
    const qs = params ? buildQueryString(params) : '';
    return apiRequest<ApiClassRecord[]>(`/classes${qs}`);
  },

  createAdmin(payload: {
    name: string;
    email: string;
    mobile: string;
    password: string;
    assignedClasses: string[];
  }): Promise<ApiResult<ApiAdmin>> {
    return apiRequest<ApiAdmin>('/admins', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateAdmin(
    id: string,
    payload: {
      name: string;
      email: string;
      mobile: string;
      assignedClasses: string[];
    },
  ): Promise<ApiResult<ApiAdmin>> {
    return apiRequest<ApiAdmin>(`/admins/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  toggleAdminStatus(id: string, status: AccountStatus): Promise<ApiResult<ApiAdmin>> {
    return apiRequest<ApiAdmin>(`/admins/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },

  deleteAdmin(id: string): Promise<ApiResult<void>> {
    return apiRequest<void>(`/admins/${id}`, {
      method: 'DELETE',
    });
  },

  resetAdminPassword(id: string, newPassword: string): Promise<ApiResult<void>> {
    return apiRequest<void>(`/admins/${id}/reset-password`, {
      method: 'POST',
      body: JSON.stringify({ newPassword }),
    });
  },

  getAdminLoginActivity(id: string): Promise<ApiResult<ApiLoginActivity[]>> {
    return apiRequest<ApiLoginActivity[]>(`/admins/${id}/login-activity`);
  },

  getAdminWiseReport(): Promise<ApiResult<ApiAdminWiseReportItem[]>> {
    return apiRequest<ApiAdminWiseReportItem[]>('/reports/admin-wise');
  },
};
