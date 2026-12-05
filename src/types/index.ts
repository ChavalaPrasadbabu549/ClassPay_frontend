export type Role = 'super_admin' | 'admin' | 'student';

export type AccountStatus = 'Active' | 'Inactive';
export type FeeStatus = 'Paid' | 'Partial' | 'Unpaid';
export type PaymentLinkStatus = 'Paid' | 'Pending' | 'Expired';
export type PaymentMethod = 'Gateway Online' | 'Cash' | 'Bank Transfer' | 'Cheque' | 'UPI Offline';
export type TransactionStatus = 'Success' | 'Pending' | 'Failed';
export type InstallmentFrequency = 'Monthly' | 'Quarterly' | 'Custom';

export interface LoginActivityItem {
  id: string;
  timestamp: string;
  ipAddress: string;
  device: string;
  location: string;
  status: 'Success' | 'Failed';
}

export interface SessionToken {
  id: string;
  userId: string;
  role: Role;
  device: string;
  ipAddress: string;
  issuedAt: string;
  expiresAt: string;
  current: boolean;
}

export interface AdminRecord {
  id: string;
  name: string;
  email: string;
  mobile: string;
  passwordHash: string;
  assignedClassIds: string[];
  status: AccountStatus;
  createdDate: string;
  updatedDate: string;
  loginActivity: LoginActivityItem[];
}

export interface ClassRecord {
  id: string;
  name: string;
  description: string;
  academicYear: string;
  feeAmount: number;
  startDate: string;
  endDate: string;
  assignedAdminId: string | null;
  status: AccountStatus;
}

export interface StudentRecord {
  id: string;
  name: string;
  email: string;
  mobile: string;
  parentName: string;
  parentMobile: string;
  address: string;
  classId: string;
  admissionDate: string;
  status: AccountStatus;
  passwordHash: string;
}

export interface FeeComponent {
  id: string;
  name: string;
  amount: number;
}

export interface FeeStructure {
  id: string;
  name: string;
  classId: string;
  academicYear: string;
  components: FeeComponent[];
  totalAmount: number;
  dueDate: string;
  allowPartial: boolean;
  latePenaltyPerDay: number;
}

export interface InstallmentItem {
  id: string;
  label: string;
  amount: number;
  dueDate: string;
  status: 'Paid' | 'Due' | 'Upcoming';
}

export interface InstallmentPlan {
  id: string;
  studentId: string;
  frequency: InstallmentFrequency;
  items: InstallmentItem[];
}

export interface DiscountRecord {
  id: string;
  studentId: string;
  title: string;
  type: 'Scholarship' | 'Concession' | 'Sibling Discount';
  amount: number;
  authorizedBy: string;
  authorizationCode: string;
  appliedDate: string;
  reason: string;
}

export interface LatePenaltyRecord {
  id: string;
  studentId: string;
  amount: number;
  reason: string;
  appliedDate: string;
  waived: boolean;
}

export interface StudentFeeAccount {
  studentId: string;
  classId: string;
  baseFee: number;
  discountAmount: number;
  penaltyAmount: number;
  totalFee: number;
  paidAmount: number;
  pendingAmount: number;
  dueDate: string;
  status: FeeStatus;
}

export interface PaymentTransaction {
  id: string;
  studentId: string;
  classId: string;
  amount: number;
  method: PaymentMethod;
  status: TransactionStatus;
  date: string;
  referenceNo: string;
  gatewayOrderId?: string;
  invoiceId: string;
  receiptId?: string;
  recordedBy: string;
  notes?: string;
}

export interface PaymentLinkRecord {
  id: string;
  studentId: string;
  amount: number;
  status: PaymentLinkStatus;
  gatewayProvider: 'Razorpay' | 'Stripe';
  gatewayReferenceId: string;
  apiEndpoint: string;
  createdAt: string;
  expiresAt: string;
  description: string;
}

export interface InvoiceRecord {
  id: string;
  studentId: string;
  classId: string;
  amount: number;
  paidAmount: number;
  dueDate: string;
  issuedDate: string;
  status: 'Paid' | 'Partial' | 'Unpaid';
  items: { label: string; amount: number }[];
}

export interface ReceiptRecord {
  id: string;
  transactionId: string;
  invoiceId: string;
  studentId: string;
  amount: number;
  method: PaymentMethod;
  issuedDate: string;
  referenceNo: string;
}

export interface NotificationRecord {
  id: string;
  studentId: string;
  channel: 'Email' | 'SMS' | 'Email & SMS';
  subject: string;
  message: string;
  sentAt: string;
  status: 'Delivered' | 'Queued';
  sentBy: string;
}

export interface AuditLogRecord {
  id: string;
  timestamp: string;
  actorId: string;
  actorName: string;
  actorRole: Role;
  action: string;
  module: string;
  targetId: string;
  ipAddress: string;
  details: string;
  severity: 'info' | 'warning' | 'critical';
}

export interface AcademicYearRecord {
  id: string;
  label: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  status: AccountStatus;
}

export interface BackupRecord {
  id: string;
  label: string;
  createdAt: string;
  sizeMb: number;
  type: 'Automatic' | 'Manual';
  status: 'Completed' | 'Restored';
  createdBy: string;
}

export interface AuthUser {
  id: string;
  role: Role;
  name: string;
  email: string;
  mobile: string;
  avatarInitials: string;
}

export interface MonthlyCollectionPoint {
  month: string;
  collected: number;
  pending: number;
}

export interface YearlyCollectionPoint {
  year: string;
  collected: number;
  expected: number;
}
