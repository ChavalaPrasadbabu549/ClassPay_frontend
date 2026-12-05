import { AccountStatus } from '../types';
import { API_BASE_URL, ApiResult, apiRequest, buildQueryString } from './apiClient';
import { authService } from './authService';

export interface ApiAuditLog {
  _id: string;
  actorId: string;
  actorName: string;
  actorRole: 'super_admin' | 'admin' | 'student' | 'system';
  action: string;
  module: string;
  targetId: string;
  ipAddress: string;
  details: string;
  severity: 'info' | 'warning' | 'critical';
  createdAt: string;
}

export interface ApiAcademicYear {
  _id: string;
  yearCode: string;
  label: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  status: AccountStatus;
}

export interface ApiAdminWiseReportRow {
  adminId: string;
  adminCode: string;
  name: string;
  email: string;
  status: AccountStatus;
  totalClasses: number;
  totalStudents: number;
  collectedAmount: number;
  pendingAmount: number;
}

export interface ApiClassWiseReportRow {
  classId: string;
  classCode: string;
  name: string;
  academicYear: string;
  assignedAdmin?: { _id: string; name: string; adminCode: string } | null;
  totalStudents: number;
  expectedAmount: number;
  collectedAmount: number;
  pendingAmount: number;
}

export interface ApiFeeReportRow {
  _id: string;
  student: {
    _id: string;
    studentId: string;
    name: string;
    email?: string;
    mobile?: string;
    parentMobile?: string;
  } | null;
  classId: {
    _id: string;
    classCode: string;
    name: string;
    academicYear?: string;
  } | null;
  totalFee: number;
  paidAmount: number;
  pendingAmount: number;
  dueDate: string;
  status: string;
}

export interface ApiCollectionReportRow {
  _id: string;
  transactionCode: string;
  paidAt: string;
  student: {
    _id: string;
    studentId: string;
    name: string;
  } | null;
  classId: {
    _id: string;
    classCode: string;
    name: string;
  } | null;
  method: string;
  referenceNo: string;
  amount: number;
  status: string;
}

export interface ApiBackupRecord {
  _id: string;
  backupCode: string;
  label: string;
  type: 'Manual' | 'Automated';
  sizeMb: number;
  status: 'Verified' | 'Restored';
  snapshotFile: string;
  totalDocuments: number;
  collectionsCount: Record<string, number>;
  createdBy: string;
  restoredAt?: string;
  restoredBy?: string;
  createdAt: string;
}

export const superAdminService = {
  getAuditLogs(params?: {
    page?: number;
    limit?: number;
    severity?: 'ALL' | 'info' | 'warning' | 'critical';
    search?: string;
  }): Promise<ApiResult<ApiAuditLog[]>> {
    const qs = params ? buildQueryString(params) : '';
    return apiRequest<ApiAuditLog[]>(`/reports/audit-logs${qs}`);
  },

  getAdminWiseReport(params?: {
    page?: number;
    limit?: number;
    search?: string;
  }): Promise<ApiResult<ApiAdminWiseReportRow[]>> {
    const qs = params ? buildQueryString(params) : '';
    return apiRequest<ApiAdminWiseReportRow[]>(`/reports/admin-wise${qs}`);
  },

  getClassWiseReport(params?: {
    page?: number;
    limit?: number;
    search?: string;
  }): Promise<ApiResult<ApiClassWiseReportRow[]>> {
    const qs = params ? buildQueryString(params) : '';
    return apiRequest<ApiClassWiseReportRow[]>(`/reports/class-wise${qs}`);
  },

  getStudentWiseReport(params?: {
    page?: number;
    limit?: number;
    search?: string;
  }): Promise<ApiResult<ApiFeeReportRow[]>> {
    const qs = params ? buildQueryString(params) : '';
    return apiRequest<ApiFeeReportRow[]>(`/reports/student-wise${qs}`);
  },

  getFeeCollectionReport(params?: {
    page?: number;
    limit?: number;
    search?: string;
    fromDate?: string;
    toDate?: string;
  }): Promise<ApiResult<ApiCollectionReportRow[]>> {
    const qs = params ? buildQueryString(params) : '';
    return apiRequest<ApiCollectionReportRow[]>(`/reports/fee-collection${qs}`);
  },

  getPendingFeesReport(params?: {
    page?: number;
    limit?: number;
    search?: string;
  }): Promise<ApiResult<ApiFeeReportRow[]>> {
    const qs = params ? buildQueryString(params) : '';
    return apiRequest<ApiFeeReportRow[]>(`/reports/pending-fees${qs}`);
  },

  getUnpaidFeesReport(params?: {
    page?: number;
    limit?: number;
    search?: string;
  }): Promise<ApiResult<ApiFeeReportRow[]>> {
    const qs = params ? buildQueryString(params) : '';
    return apiRequest<ApiFeeReportRow[]>(`/reports/unpaid-fees${qs}`);
  },

  getAcademicYears(params?: {
    page?: number;
    limit?: number;
    search?: string;
  }): Promise<ApiResult<ApiAcademicYear[]>> {
    const qs = params ? buildQueryString(params) : '';
    return apiRequest<ApiAcademicYear[]>(`/academic-years${qs}`);
  },

  createAcademicYear(payload: {
    label: string;
    startDate: string;
    endDate: string;
  }): Promise<ApiResult<ApiAcademicYear>> {
    return apiRequest<ApiAcademicYear>('/academic-years', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  setCurrentAcademicYear(id: string): Promise<ApiResult<ApiAcademicYear>> {
    return apiRequest<ApiAcademicYear>(`/academic-years/${id}/current`, {
      method: 'PATCH',
    });
  },

  getBackups(params?: {
    page?: number;
    limit?: number;
    search?: string;
  }): Promise<ApiResult<ApiBackupRecord[]>> {
    const qs = params ? buildQueryString(params) : '';
    return apiRequest<ApiBackupRecord[]>(`/backups${qs}`);
  },

  createBackup(label?: string): Promise<ApiResult<ApiBackupRecord>> {
    return apiRequest<ApiBackupRecord>('/backups', {
      method: 'POST',
      body: JSON.stringify({ label }),
    });
  },

  restoreBackup(id: string): Promise<ApiResult<ApiBackupRecord>> {
    return apiRequest<ApiBackupRecord>(`/backups/${id}/restore`, {
      method: 'POST',
    });
  },

  deleteBackup(id: string): Promise<ApiResult<unknown>> {
    return apiRequest(`/backups/${id}`, {
      method: 'DELETE',
    });
  },

  async downloadBackup(id: string, filename: string): Promise<{ ok: boolean; message?: string }> {
    const token = authService.getToken();
    try {
      const response = await fetch(`${API_BASE_URL}/backups/${id}/download`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!response.ok) {
        const json = await response.json().catch(() => null);
        return { ok: false, message: json?.message || `Download failed (${response.status}).` };
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      return { ok: true };
    } catch {
      return { ok: false, message: `Unable to reach backend server at ${API_BASE_URL}.` };
    }
  },
};
