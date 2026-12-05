import { FeeStatus, InstallmentFrequency, PaymentMethod } from '../types';
import { ApiResult, apiRequest, buildQueryString } from './apiClient';

export interface ApiStudentFeeRow {
  _id: string;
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
    academicYear?: string;
    feeAmount?: number;
  } | null;
  baseFee: number;
  discountAmount: number;
  penaltyAmount: number;
  totalFee: number;
  paidAmount: number;
  pendingAmount: number;
  dueDate: string;
  allowPartial: boolean;
  installmentFrequency: InstallmentFrequency;
  status: FeeStatus;
}

export interface ApiInstallmentEntry {
  _id?: string;
  label: string;
  amount: number;
  dueDate: string;
  paidAmount: number;
  status: 'Paid' | 'Due' | 'Upcoming';
}

export interface ApiFeeStructure {
  _id: string;
  structureCode: string;
  name: string;
  classId: {
    _id: string;
    classCode: string;
    name: string;
    academicYear?: string;
  } | null;
  academicYear: string;
  components: Array<{ _id?: string; name: string; amount: number }>;
  totalAmount: number;
  dueDate: string;
  allowPartial: boolean;
  latePenaltyPerDay: number;
}

export interface ApiDiscountItem {
  id: string;
  feeId: string;
  studentId: string;
  studentName: string;
  title: string;
  type: 'Scholarship' | 'Concession' | 'Sibling Discount';
  amount: number;
  authorizationCode: string;
  reason?: string;
  appliedAt?: string;
}

export interface ApiPenaltyItem {
  id: string;
  feeId: string;
  studentId: string;
  studentName: string;
  amount: number;
  reason: string;
  appliedAt?: string;
  waived: boolean;
}

export interface ApiFeeLedgerDetail {
  student: {
    _id: string;
    studentId: string;
    name: string;
    email: string;
    mobile: string;
  };
  feeAccount: {
    _id: string;
    baseFee: number;
    discountAmount: number;
    penaltyAmount: number;
    totalFee: number;
    paidAmount: number;
    pendingAmount: number;
    dueDate: string;
    allowPartial: boolean;
    installmentFrequency: InstallmentFrequency;
    installments: ApiInstallmentEntry[];
    status: FeeStatus;
  } | null;
  payments: Array<{
    _id: string;
    transactionCode: string;
    paidAt: string;
    amount: number;
    method: string;
    referenceNo: string;
    status: string;
  }>;
  invoices: Array<{
    _id: string;
    invoiceNumber: string;
    totalAmount: number;
    paidAmount: number;
    status: string;
  }>;
  paymentLinks: Array<{
    _id: string;
    linkCode: string;
    gatewayLinkId?: string;
    amount: number;
    status: string;
  }>;
  notifications: Array<{
    _id: string;
    notificationCode: string;
    channel: string;
    subject: string;
    sentAt: string;
  }>;
}

export interface ApiReminderLog {
  _id: string;
  notificationCode: string;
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
  } | null;
  channel: 'Email' | 'SMS' | 'Email & SMS';
  subject: string;
  message: string;
  sentBy: string;
  sentAt: string;
  isRead?: boolean;
  readAt?: string;
}

export interface BulkReminderResponse {
  created: ApiReminderLog[];
  failed: Array<{ studentId: string; reason: string }>;
}

export interface ApiAdminDashboardData {
  summary: {
    assignedClassCount: number;
    totalStudents: number;
    activeStudents: number;
    inactiveStudents: number;
    expectedFees: number;
    collectedFees: number;
    pendingFees: number;
    unpaidFees: number;
  };
  recentPayments: Array<{
    _id: string;
    transactionCode: string;
    student: { _id: string; studentId: string; name: string } | null;
    classId: { _id: string; classCode: string; name: string } | null;
    method: PaymentMethod;
    paidAt: string;
    amount: number;
    status: string;
  }>;
  recentRegistrations: Array<{
    _id: string;
    studentId: string;
    name: string;
    classId: { _id: string; classCode: string; name: string } | null;
    admissionDate: string;
    status: string;
  }>;
}

export const feeService = {
  getFeeAccounts(params?: {
    page?: number;
    limit?: number;
    search?: string;
    status?: 'All' | FeeStatus;
  }): Promise<ApiResult<ApiStudentFeeRow[]>> {
    const qs = params ? buildQueryString(params) : '';
    return apiRequest<ApiStudentFeeRow[]>(`/fees${qs}`);
  },

  getStudentLedger(studentMongoId: string): Promise<ApiResult<ApiFeeLedgerDetail>> {
    return apiRequest<ApiFeeLedgerDetail>(`/fees/student/${studentMongoId}`);
  },

  getFeeStructures(params?: { page?: number; limit?: number }): Promise<ApiResult<ApiFeeStructure[]>> {
    const qs = params ? buildQueryString(params) : '';
    return apiRequest<ApiFeeStructure[]>(`/fees/structures${qs}`);
  },

  saveFeeStructure(payload: {
    name: string;
    classId: string;
    academicYear: string;
    components: Array<{ name: string; amount: number }>;
    dueDate: string;
    allowPartial?: boolean;
    latePenaltyPerDay?: number;
  }): Promise<ApiResult<ApiFeeStructure>> {
    return apiRequest<ApiFeeStructure>('/fees/structures', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getAdjustments(): Promise<ApiResult<{ discounts: ApiDiscountItem[]; penalties: ApiPenaltyItem[] }>> {
    return apiRequest<{ discounts: ApiDiscountItem[]; penalties: ApiPenaltyItem[] }>('/fees/adjustments');
  },

  recordOfflinePayment(payload: {
    studentId: string;
    amount: number;
    method: Exclude<PaymentMethod, 'Gateway Online'>;
    referenceNo: string;
    notes?: string;
  }): Promise<ApiResult<unknown>> {
    return apiRequest('/fees/offline', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  applyDiscount(payload: {
    studentId: string;
    title: string;
    type: 'Scholarship' | 'Concession' | 'Sibling Discount';
    amount: number;
    authorizationCode: string;
    reason?: string;
  }): Promise<ApiResult<unknown>> {
    return apiRequest('/fees/discount', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  applyLatePenalty(payload: {
    studentId: string;
    amount: number;
    reason: string;
  }): Promise<ApiResult<unknown>> {
    return apiRequest('/fees/penalty', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  waivePenalty(feeId: string, penaltyId: string): Promise<ApiResult<unknown>> {
    return apiRequest(`/fees/penalty/${feeId}/${penaltyId}/waive`, {
      method: 'PATCH',
    });
  },

  assignInstallments(payload: {
    studentId: string;
    dueDate: string;
    installmentFrequency: InstallmentFrequency;
    installmentCount?: number;
  }): Promise<ApiResult<unknown>> {
    return apiRequest('/fees/assign', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  sendReminder(payload: {
    studentId: string;
    channel: 'Email' | 'SMS' | 'Email & SMS';
    subject: string;
    message: string;
  }): Promise<ApiResult<ApiReminderLog>> {
    return apiRequest<ApiReminderLog>('/fees/reminder', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getReminders(params?: {
    page?: number;
    limit?: number;
    search?: string;
    channel?: 'All' | 'Email' | 'SMS' | 'Email & SMS';
  }): Promise<ApiResult<ApiReminderLog[]>> {
    const qs = params ? buildQueryString(params) : '';
    return apiRequest<ApiReminderLog[]>(`/fees/reminders${qs}`);
  },

  sendBulkReminders(payload: {
    studentIds: string[];
    channel: 'Email' | 'SMS' | 'Email & SMS';
    subject: string;
    message: string;
  }): Promise<ApiResult<BulkReminderResponse>> {
    return apiRequest<BulkReminderResponse>('/fees/reminders/bulk', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  markReminderAsRead(reminderId: string): Promise<ApiResult<ApiReminderLog>> {
    return apiRequest<ApiReminderLog>(`/fees/reminders/${reminderId}/read`, {
      method: 'PATCH',
    });
  },

  getAdminDashboard(): Promise<ApiResult<ApiAdminDashboardData>> {
    return apiRequest<ApiAdminDashboardData>('/fees/admin-dashboard');
  },

  markAllRemindersAsRead(): Promise<ApiResult<{ modifiedCount: number }>> {
    return apiRequest<{ modifiedCount: number }>('/fees/reminders/read-all', {
      method: 'PATCH',
    });
  },
};
