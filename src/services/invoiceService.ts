import { FeeStatus, PaymentMethod } from '../types';
import { ApiResult, apiRequest, buildQueryString } from './apiClient';

export interface ApiInvoiceRow {
  _id: string;
  invoiceNumber: string;
  student: {
    _id: string;
    studentId: string;
    name: string;
    email?: string;
    mobile?: string;
  } | null;
  classId: {
    _id: string;
    classCode: string;
    name: string;
    academicYear?: string;
    feeAmount?: number;
  } | null;
  items: Array<{ label: string; amount: number }>;
  totalAmount: number;
  paidAmount: number;
  issuedDate: string;
  dueDate: string;
  status: FeeStatus;
}

export interface ApiReceiptRow {
  _id: string;
  transactionCode: string;
  receiptNumber?: string;
  student: {
    _id: string;
    studentId: string;
    name: string;
    email?: string;
    mobile?: string;
  } | null;
  classId: {
    _id: string;
    classCode: string;
    name: string;
    academicYear?: string;
    feeAmount?: number;
  } | null;
  amount: number;
  method: PaymentMethod;
  referenceNo: string;
  paidAt: string;
  status: string;
}

export interface BulkInvoiceResponse {
  created: ApiInvoiceRow[];
  failed: Array<{ studentId: string; reason: string }>;
}

export const invoiceService = {
  getInvoices(params?: {
    page?: number;
    limit?: number;
    search?: string;
    status?: 'All' | FeeStatus;
  }): Promise<ApiResult<ApiInvoiceRow[]>> {
    const qs = params ? buildQueryString(params) : '';
    return apiRequest<ApiInvoiceRow[]>(`/invoices${qs}`);
  },

  getReceipts(params?: {
    page?: number;
    limit?: number;
    search?: string;
  }): Promise<ApiResult<ApiReceiptRow[]>> {
    const qs = params ? buildQueryString(params) : '';
    return apiRequest<ApiReceiptRow[]>(`/payments${qs}`);
  },

  generateInvoice(studentId: string): Promise<ApiResult<ApiInvoiceRow>> {
    return apiRequest<ApiInvoiceRow>('/invoices/generate', {
      method: 'POST',
      body: JSON.stringify({ studentId }),
    });
  },

  generateBulkInvoices(studentIds: string[]): Promise<ApiResult<BulkInvoiceResponse>> {
    return apiRequest<BulkInvoiceResponse>('/invoices/generate-bulk', {
      method: 'POST',
      body: JSON.stringify({ studentIds }),
    });
  },
};
