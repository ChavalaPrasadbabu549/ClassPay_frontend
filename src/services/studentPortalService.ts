import { ClassRecord, FeeStatus, InstallmentFrequency, InvoiceRecord, PaymentLinkStatus, PaymentMethod, ReceiptRecord, StudentRecord } from '../types';
import { ApiResult, apiRequest } from './apiClient';

export interface ApiStudentClassInfo {
  _id: string;
  classCode: string;
  name: string;
  academicYear: string;
  feeAmount: number;
}

export interface ApiStudentProfile {
  _id: string;
  studentId: string;
  name: string;
  email: string;
  mobile: string;
  parentName: string;
  parentMobile: string;
  address: string;
  admissionDate: string;
  status: 'Active' | 'Inactive';
  classId: ApiStudentClassInfo;
}

export interface ApiStudentInstallment {
  _id?: string;
  label: string;
  amount: number;
  dueDate: string;
  paidAmount: number;
  status: 'Paid' | 'Due' | 'Upcoming';
}

export interface ApiStudentFeeLedger {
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
  installments: ApiStudentInstallment[];
  status: FeeStatus;
}

export interface ApiStudentPayment {
  _id: string;
  transactionCode: string;
  amount: number;
  method: PaymentMethod;
  status: 'Success' | 'Pending' | 'Failed';
  referenceNo: string;
  gatewayOrderId?: string;
  gatewayPaymentId?: string;
  receiptNumber?: string;
  recordedBy: string;
  notes: string;
  paidAt: string;
}

export interface ApiStudentInvoice {
  _id: string;
  invoiceNumber: string;
  items: Array<{ label: string; amount: number }>;
  totalAmount: number;
  paidAmount: number;
  issuedDate: string;
  dueDate: string;
  status: FeeStatus;
}

export interface ApiStudentPaymentLink {
  _id: string;
  linkCode: string;
  amount: number;
  status: PaymentLinkStatus;
  gatewayProvider: 'Razorpay';
  gatewayLinkId: string;
  gatewayShortUrl: string;
  description: string;
  createdAt: string;
  expiresAt: string;
}

export interface ApiStudentNotification {
  _id: string;
  notificationCode: string;
  channel: 'Email' | 'SMS' | 'Email & SMS';
  subject: string;
  message: string;
  sentBy: string;
  sentAt: string;
  isRead?: boolean;
  readAt?: string;
}

export interface ApiStudentPortalData {
  student: ApiStudentProfile;
  feeAccount: ApiStudentFeeLedger | null;
  payments: ApiStudentPayment[];
  invoices: ApiStudentInvoice[];
  paymentLinks: ApiStudentPaymentLink[];
  notifications?: ApiStudentNotification[];
}

export interface CreateOrderResponse {
  order: {
    id: string;
    amount: number;
    currency: string;
    receipt?: string;
  };
  keyId: string;
}

export interface VerifyPaymentResponse {
  payment: ApiStudentPayment;
  feeAccount: ApiStudentFeeLedger;
  invoice: ApiStudentInvoice;
}

export function toPdfStudentRecord(stu: ApiStudentProfile): StudentRecord {
  return {
    id: stu.studentId,
    name: stu.name,
    email: stu.email,
    mobile: stu.mobile,
    parentName: stu.parentName,
    parentMobile: stu.parentMobile,
    address: stu.address || '',
    classId: stu.classId?.classCode || stu.classId?._id || '',
    admissionDate: stu.admissionDate?.slice(0, 10) || '',
    status: stu.status,
    passwordHash: '',
  };
}

export function toPdfClassRecord(cls: ApiStudentClassInfo | undefined): ClassRecord | undefined {
  if (!cls) return undefined;
  return {
    id: cls.classCode || cls._id,
    name: cls.name,
    description: '',
    academicYear: cls.academicYear,
    feeAmount: cls.feeAmount,
    startDate: '',
    endDate: '',
    assignedAdminId: null,
    status: 'Active',
  };
}

export function toPdfReceiptRecord(pay: ApiStudentPayment, studentCode: string): ReceiptRecord {
  return {
    id: pay.receiptNumber || pay.transactionCode,
    transactionId: pay.transactionCode,
    invoiceId: pay.receiptNumber || pay.transactionCode,
    studentId: studentCode,
    amount: pay.amount,
    issuedDate: pay.paidAt?.slice(0, 10) || '',
    method: pay.method,
    referenceNo: pay.referenceNo,
  };
}

export function toPdfInvoiceRecord(inv: ApiStudentInvoice, stu: ApiStudentProfile): InvoiceRecord {
  return {
    id: inv.invoiceNumber,
    studentId: stu.studentId,
    classId: stu.classId?.classCode || '',
    amount: inv.totalAmount,
    paidAmount: inv.paidAmount,
    issuedDate: inv.issuedDate?.slice(0, 10) || '',
    dueDate: inv.dueDate?.slice(0, 10) || '',
    status: inv.status,
    items: (inv.items || []).map((it) => ({ label: it.label, amount: it.amount })),
  };
}

export function loadRazorpayCheckoutScript(): Promise<boolean> {
  if (typeof window !== 'undefined' && (window as unknown as { Razorpay?: unknown }).Razorpay) {
    return Promise.resolve(true);
  }
  return new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export const studentPortalService = {
  getMyFeeLedger(): Promise<ApiResult<ApiStudentPortalData>> {
    return apiRequest<ApiStudentPortalData>('/fees/me');
  },

  createOrder(studentMongoId: string, amount: number): Promise<ApiResult<CreateOrderResponse>> {
    return apiRequest<CreateOrderResponse>('/payments/create-order', {
      method: 'POST',
      body: JSON.stringify({ studentId: studentMongoId, amount }),
    });
  },

  verifyPayment(payload: {
    studentId: string;
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
    amount: number;
    paymentLinkId?: string;
  }): Promise<ApiResult<VerifyPaymentResponse>> {
    return apiRequest<VerifyPaymentResponse>('/payments/verify', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};
