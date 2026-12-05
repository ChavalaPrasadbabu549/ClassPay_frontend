import { AccountStatus, FeeStatus } from '../types';
import { ApiResult, apiRequest, buildQueryString } from './apiClient';

export interface ApiStudentClass {
  _id: string;
  classCode: string;
  name: string;
  academicYear?: string;
  feeAmount?: number;
}

export interface ApiStudentFeeSummary {
  totalFee: number;
  paidAmount: number;
  pendingAmount: number;
  status: FeeStatus;
  dueDate?: string;
}

export interface ApiStudent {
  _id: string;
  studentId: string;
  name: string;
  email: string;
  mobile: string;
  parentName: string;
  parentMobile: string;
  address: string;
  classId: ApiStudentClass | string;
  admissionDate: string;
  status: AccountStatus;
  feeAccount?: ApiStudentFeeSummary | null;
}

export interface ApiPaymentRecord {
  _id: string;
  receiptNumber?: string;
  transactionId?: string;
  paidAt: string;
  method: string;
  referenceNo: string;
  amount: number;
  status: string;
}

export interface ApiStudentFeeLedgerResponse {
  student: ApiStudent;
  feeAccount: ApiStudentFeeSummary | null;
  payments: ApiPaymentRecord[];
}

export interface ApiGeneratedInvoice {
  _id: string;
  invoiceNumber: string;
  totalAmount: number;
  paidAmount: number;
  status: string;
}

export interface ApiPaymentLink {
  _id: string;
  linkCode: string;
  shortUrl?: string;
  amount: number;
  status: string;
}

export const studentService = {
  getStudents(params?: {
    page?: number;
    limit?: number;
    search?: string;
    classId?: string;
    status?: 'All' | AccountStatus;
  }): Promise<ApiResult<ApiStudent[]>> {
    const qs = params ? buildQueryString(params) : '';
    return apiRequest<ApiStudent[]>(`/students${qs}`);
  },

  createStudent(payload: {
    name: string;
    email: string;
    mobile: string;
    parentName: string;
    parentMobile: string;
    address: string;
    classId: string;
    admissionDate: string;
    password?: string;
  }): Promise<ApiResult<ApiStudent>> {
    return apiRequest<ApiStudent>('/students', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateStudent(
    id: string,
    payload: {
      name?: string;
      email?: string;
      mobile?: string;
      parentName?: string;
      parentMobile?: string;
      address?: string;
      classId?: string;
      admissionDate?: string;
    },
  ): Promise<ApiResult<ApiStudent>> {
    return apiRequest<ApiStudent>(`/students/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  toggleStudentStatus(id: string, status: AccountStatus): Promise<ApiResult<ApiStudent>> {
    return apiRequest<ApiStudent>(`/students/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },

  deleteStudent(id: string): Promise<ApiResult<void>> {
    return apiRequest<void>(`/students/${id}`, {
      method: 'DELETE',
    });
  },

  getStudentFeeDetails(id: string): Promise<ApiResult<ApiStudentFeeLedgerResponse>> {
    return apiRequest<ApiStudentFeeLedgerResponse>(`/fees/student/${id}`);
  },

  generateInvoice(studentId: string): Promise<ApiResult<ApiGeneratedInvoice>> {
    return apiRequest<ApiGeneratedInvoice>('/invoices/generate', {
      method: 'POST',
      body: JSON.stringify({ studentId }),
    });
  },

  createPaymentLink(payload: {
    studentId: string;
    amount: number;
    description: string;
    expiresAt?: string;
  }): Promise<ApiResult<ApiPaymentLink>> {
    return apiRequest<ApiPaymentLink>('/payment-links', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};
