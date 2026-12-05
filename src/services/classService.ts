import { AccountStatus } from '../types';
import { ApiResult, apiRequest, buildQueryString } from './apiClient';

export interface ApiClass {
  _id: string;
  classCode: string;
  name: string;
  description: string;
  academicYear: string;
  feeAmount: number;
  startDate: string;
  endDate: string;
  assignedAdmin?: {
    _id: string;
    adminCode?: string;
    name: string;
    email: string;
  } | null;
  status: AccountStatus;
}

export interface ApiClassStudent {
  _id: string;
  studentId: string;
  name: string;
  email: string;
  mobile: string;
  status: AccountStatus;
}

export interface ApiClassWiseReportItem {
  classId: string;
  classCode: string;
  name: string;
  academicYear: string;
  totalStudents: number;
  expectedAmount: number;
  collectedAmount: number;
  pendingAmount: number;
}

export interface ApiClassFeeRow {
  _id: string;
  student?: {
    _id: string;
    studentId: string;
    name: string;
    email: string;
    mobile: string;
  } | null;
  baseFee: number;
  discountAmount: number;
  penaltyAmount: number;
  totalFee: number;
  paidAmount: number;
  pendingAmount: number;
  status: 'Paid' | 'Partial' | 'Unpaid';
}

export interface ApiClassFeeReport {
  expected: number;
  collected: number;
  pending: number;
  rows: ApiClassFeeRow[];
}

export const classService = {
  getClasses(params?: {
    page?: number;
    limit?: number;
    search?: string;
    status?: 'All' | AccountStatus;
  }): Promise<ApiResult<ApiClass[]>> {
    const qs = params ? buildQueryString(params) : '';
    return apiRequest<ApiClass[]>(`/classes${qs}`);
  },

  createClass(payload: {
    name: string;
    description: string;
    academicYear: string;
    feeAmount: number;
    startDate: string;
    endDate: string;
    assignedAdmin?: string;
  }): Promise<ApiResult<ApiClass>> {
    return apiRequest<ApiClass>('/classes', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateClass(
    id: string,
    payload: {
      name?: string;
      description?: string;
      academicYear?: string;
      feeAmount?: number;
      startDate?: string;
      endDate?: string;
      assignedAdmin?: string | null;
    },
  ): Promise<ApiResult<ApiClass>> {
    return apiRequest<ApiClass>(`/classes/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  toggleClassStatus(id: string, status: AccountStatus): Promise<ApiResult<ApiClass>> {
    return apiRequest<ApiClass>(`/classes/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },

  deleteClass(id: string): Promise<ApiResult<void>> {
    return apiRequest<void>(`/classes/${id}`, {
      method: 'DELETE',
    });
  },

  getStudentsInClass(classId: string): Promise<ApiResult<ApiClassStudent[]>> {
    return apiRequest<ApiClassStudent[]>(`/students?classId=${encodeURIComponent(classId)}`);
  },

  getClassWiseReport(): Promise<ApiResult<ApiClassWiseReportItem[]>> {
    return apiRequest<ApiClassWiseReportItem[]>('/reports/class-wise');
  },

  getClassFeeReport(classId: string): Promise<ApiResult<ApiClassFeeReport>> {
    return apiRequest<ApiClassFeeReport>(`/fees/class/${classId}`);
  },
};
