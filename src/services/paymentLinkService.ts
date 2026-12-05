import { PaymentLinkStatus } from '../types';
import { ApiResult, apiRequest, buildQueryString } from './apiClient';

export interface ApiPaymentLinkRow {
  _id: string;
  linkCode: string;
  student: {
    _id: string;
    studentId: string;
    name: string;
    email: string;
    mobile: string;
  } | null;
  classId: {
    _id: string;
    classCode: string;
    name: string;
  } | null;
  amount: number;
  status: PaymentLinkStatus;
  gatewayProvider: 'Razorpay';
  gatewayLinkId: string;
  gatewayShortUrl: string;
  description: string;
  createdAt: string;
  expiresAt: string;
}

export interface BulkPaymentLinkResponse {
  created: ApiPaymentLinkRow[];
  failed: Array<{ studentId: string; reason: string }>;
}

export const paymentLinkService = {
  getPaymentLinks(params?: {
    page?: number;
    limit?: number;
    search?: string;
    status?: 'All' | PaymentLinkStatus;
  }): Promise<ApiResult<ApiPaymentLinkRow[]>> {
    const qs = params ? buildQueryString(params) : '';
    return apiRequest<ApiPaymentLinkRow[]>(`/payment-links${qs}`);
  },

  createPaymentLink(payload: {
    studentId: string;
    amount: number;
    description: string;
    expiresAt: string;
  }): Promise<ApiResult<ApiPaymentLinkRow>> {
    return apiRequest<ApiPaymentLinkRow>('/payment-links', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  createBulkPaymentLinks(payload: {
    studentIds: string[];
    amount?: number;
    usePendingAmount?: boolean;
    description: string;
    expiresAt: string;
  }): Promise<ApiResult<BulkPaymentLinkResponse>> {
    return apiRequest<BulkPaymentLinkResponse>('/payment-links/bulk', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};
