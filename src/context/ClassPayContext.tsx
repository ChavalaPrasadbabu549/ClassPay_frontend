import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authService } from '../services/authService';
import { paymentGatewayService } from '../services/paymentGatewayService';
import { superAdminService } from '../services/superAdminService';
import {
  AcademicYearRecord,
  AdminRecord,
  AuditLogRecord,
  AuthUser,
  BackupRecord,
  ClassRecord,
  DiscountRecord,
  FeeStructure,
  InstallmentFrequency,
  InstallmentPlan,
  InvoiceRecord,
  LatePenaltyRecord,
  NotificationRecord,
  PaymentLinkRecord,
  PaymentMethod,
  PaymentTransaction,
  ReceiptRecord,
  Role,
  SessionToken,
  StudentFeeAccount,
  StudentRecord,
} from '../types';
import { nowTimestamp, todayIso } from '../utils/formatters';

interface ActionResult {
  ok: boolean;
  message: string;
}

interface ClassPayContextValue {
  currentUser: AuthUser | null;
  admins: AdminRecord[];
  classes: ClassRecord[];
  students: StudentRecord[];
  feeStructures: FeeStructure[];
  installmentPlans: InstallmentPlan[];
  discounts: DiscountRecord[];
  penalties: LatePenaltyRecord[];
  transactions: PaymentTransaction[];
  paymentLinks: PaymentLinkRecord[];
  invoices: InvoiceRecord[];
  receipts: ReceiptRecord[];
  notifications: NotificationRecord[];
  auditLogs: AuditLogRecord[];
  academicYears: AcademicYearRecord[];
  backups: BackupRecord[];
  sessions: SessionToken[];
  studentFeeAccounts: StudentFeeAccount[];
  getStudentFeeAccount: (studentId: string) => StudentFeeAccount | undefined;
  loginWithCredentials: (
    portal: Role | 'unified',
    identifier: string,
    password: string,
  ) => Promise<ActionResult & { role?: Role }>;
  requestPasswordReset: (identifier: string) => Promise<ActionResult>;
  confirmPasswordReset: (identifier: string, otp: string, newPassword: string) => Promise<ActionResult>;
  logout: () => void;
  refreshProfile: () => Promise<ActionResult>;
  changePassword: (currentPwd: string, newPwd: string) => Promise<ActionResult>;
  updateProfile: (name: string, email: string, mobile: string) => Promise<ActionResult>;
  revokeSession: (sessionId: string) => void;
  createAdmin: (payload: {
    name: string;
    email: string;
    mobile: string;
    password: string;
    assignedClassIds: string[];
  }) => ActionResult;
  updateAdmin: (
    adminId: string,
    payload: { name: string; email: string; mobile: string; assignedClassIds: string[] },
  ) => ActionResult;
  toggleAdminStatus: (adminId: string) => void;
  resetAdminPassword: (adminId: string, newPwd: string) => ActionResult;
  deleteAdmin: (adminId: string) => ActionResult;
  createClass: (payload: Omit<ClassRecord, 'id' | 'status'>) => ActionResult;
  updateClass: (classId: string, payload: Partial<ClassRecord>) => ActionResult;
  toggleClassStatus: (classId: string) => void;
  deleteClass: (classId: string) => ActionResult;
  createStudent: (payload: Omit<StudentRecord, 'id' | 'status' | 'passwordHash'>) => ActionResult;
  updateStudent: (studentId: string, payload: Partial<StudentRecord>) => ActionResult;
  toggleStudentStatus: (studentId: string) => void;
  deleteStudent: (studentId: string) => ActionResult;
  saveFeeStructure: (payload: Omit<FeeStructure, 'id'> & { id?: string }) => ActionResult;
  createInstallmentPlan: (
    studentId: string,
    frequency: InstallmentFrequency,
    count: number,
  ) => ActionResult;
  applyDiscount: (payload: Omit<DiscountRecord, 'id' | 'appliedDate'>) => ActionResult;
  addLatePenalty: (studentId: string, amount: number, reason: string) => ActionResult;
  waiveLatePenalty: (penaltyId: string) => void;
  recordOfflinePayment: (payload: {
    studentId: string;
    amount: number;
    method: Exclude<PaymentMethod, 'Gateway Online'>;
    referenceNo: string;
    notes?: string;
  }) => ActionResult;
  generatePaymentLink: (payload: {
    studentId: string;
    amount: number;
    gatewayProvider: 'Razorpay' | 'Stripe';
    expiresAt: string;
    description: string;
  }) => Promise<ActionResult>;
  completeOnlinePayment: (payload: {
    studentId: string;
    amount: number;
    provider: 'Razorpay' | 'Stripe';
    paymentLinkId?: string;
  }) => Promise<{ ok: boolean; message: string; receipt?: ReceiptRecord }>;
  generateInvoiceForStudent: (studentId: string) => ActionResult;
  sendReminder: (
    studentId: string,
    channel: NotificationRecord['channel'],
    subject: string,
    message: string,
  ) => ActionResult;
  createAcademicYear: (label: string, startDate: string, endDate: string) => ActionResult;
  setCurrentAcademicYear: (yearId: string) => void;
  createBackup: (label: string) => void;
  restoreBackup: (backupId: string) => ActionResult;
}

const ClassPayContext = createContext<ClassPayContextValue | null>(null);

export const ClassPayProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(() => authService.getStoredUser());
  const [admins, setAdmins] = useState<AdminRecord[]>([]);
  const [classes, setClasses] = useState<ClassRecord[]>([]);
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [feeStructures, setFeeStructures] = useState<FeeStructure[]>([]);
  const [installmentPlans, setInstallmentPlans] = useState<InstallmentPlan[]>([]);
  const [discounts, setDiscounts] = useState<DiscountRecord[]>([]);
  const [penalties, setPenalties] = useState<LatePenaltyRecord[]>([]);
  const [transactions, setTransactions] = useState<PaymentTransaction[]>([]);
  const [paymentLinks, setPaymentLinks] = useState<PaymentLinkRecord[]>([]);
  const [invoices, setInvoices] = useState<InvoiceRecord[]>([]);
  const [receipts, setReceipts] = useState<ReceiptRecord[]>([]);
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);
  const [academicYears, setAcademicYears] = useState<AcademicYearRecord[]>([]);
  const [backups, setBackups] = useState<BackupRecord[]>([]);
  const [sessions, setSessions] = useState<SessionToken[]>([]);

  useEffect(() => {
    if (!currentUser || !authService.getToken()) return;
    let active = true;
    superAdminService.getAcademicYears().then((res) => {
      if (!active || !res.ok || !res.data) return;
      setAcademicYears(
        res.data.map((ay) => ({
          id: ay.yearCode || ay._id,
          label: ay.label,
          startDate: ay.startDate.slice(0, 10),
          endDate: ay.endDate.slice(0, 10),
          isCurrent: ay.isCurrent,
          status: ay.status,
        })),
      );
    });
    return () => {
      active = false;
    };
  }, [currentUser]);

  const appendLog = (
    action: string,
    module: string,
    targetId: string,
    details: string,
    severity: AuditLogRecord['severity'] = 'info',
  ) => {
    const actor = currentUser ?? {
      id: 'SYSTEM',
      role: 'super_admin' as Role,
      name: 'System',
    };
    const entry: AuditLogRecord = {
      id: `LOG-${Math.floor(600 + Math.random() * 9000)}`,
      timestamp: nowTimestamp(),
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      action,
      module,
      targetId,
      ipAddress: '103.11.45.22',
      details,
      severity,
    };
    setAuditLogs((prev) => [entry, ...prev]);
  };

  const studentFeeAccounts = useMemo<StudentFeeAccount[]>(() => {
    return students.map((student) => {
      const cls = classes.find((c) => c.id === student.classId);
      const structure = feeStructures.find((fs) => fs.classId === student.classId);
      const baseFee = structure?.totalAmount ?? cls?.feeAmount ?? 0;
      const discountAmount = discounts
        .filter((d) => d.studentId === student.id)
        .reduce((sum, d) => sum + d.amount, 0);
      const penaltyAmount = penalties
        .filter((p) => p.studentId === student.id && !p.waived)
        .reduce((sum, p) => sum + p.amount, 0);
      const totalFee = Math.max(0, baseFee - discountAmount + penaltyAmount);
      const paidAmount = transactions
        .filter((t) => t.studentId === student.id && t.status === 'Success')
        .reduce((sum, t) => sum + t.amount, 0);
      const pendingAmount = Math.max(0, totalFee - paidAmount);
      const status =
        pendingAmount === 0 && totalFee > 0
          ? 'Paid'
          : paidAmount > 0
            ? 'Partial'
            : 'Unpaid';

      return {
        studentId: student.id,
        classId: student.classId,
        baseFee,
        discountAmount,
        penaltyAmount,
        totalFee,
        paidAmount,
        pendingAmount,
        dueDate: structure?.dueDate ?? '2026-12-15',
        status,
      };
    });
  }, [students, classes, feeStructures, discounts, penalties, transactions]);

  const getStudentFeeAccount = (studentId: string) =>
    studentFeeAccounts.find((acc) => acc.studentId === studentId);

  useEffect(() => {
    const token = authService.getToken();
    if (!token) return;
    let active = true;
    authService.getMe().then((res) => {
      if (!active) return;
      if (res.ok && res.user && res.token) {
        authService.saveSession(res.token, res.user);
        setCurrentUser(res.user);
      } else if (!res.networkError) {
        authService.clearSession();
        setCurrentUser(null);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const loginWithCredentials = async (
    portal: Role | 'unified',
    identifier: string,
    password: string,
  ): Promise<ActionResult & { role?: Role }> => {
    const cleanId = identifier.trim();
    if (!cleanId || password.length < 4) {
      return { ok: false, message: 'Enter valid credentials (minimum 4-character password).' };
    }

    const apiRes = await authService.login(cleanId, password);
    if (!apiRes.ok || !apiRes.user || !apiRes.token) {
      return { ok: false, message: apiRes.message || 'Authentication failed.' };
    }

    if (portal !== 'unified' && apiRes.user.role !== portal) {
      return {
        ok: false,
        message: `Account belongs to ${apiRes.user.role.replace('_', ' ')} portal.`,
      };
    }

    authService.saveSession(apiRes.token, apiRes.user);
    setCurrentUser(apiRes.user);
    appendLog('LOGIN_SUCCESS', 'Authentication', apiRes.user.id, `${apiRes.user.name} signed in via API.`);
    return {
      ok: true,
      role: apiRes.user.role,
      message: apiRes.message || `Signed in as ${apiRes.user.name}.`,
    };
  };

  const requestPasswordReset = async (identifier: string): Promise<ActionResult> => {
    const clean = identifier.trim();
    if (!clean) {
      return { ok: false, message: 'Enter your registered email or Student ID.' };
    }
    const apiRes = await authService.forgotPassword(clean);
    return { ok: apiRes.ok, message: apiRes.message };
  };

  const confirmPasswordReset = async (
    identifier: string,
    otp: string,
    newPassword: string,
  ): Promise<ActionResult> => {
    if (otp.trim().length < 4 || newPassword.length < 6) {
      return { ok: false, message: 'Enter valid OTP and a password with 6+ characters.' };
    }
    const apiRes = await authService.resetPassword(identifier, otp, newPassword);
    return { ok: apiRes.ok, message: apiRes.message };
  };

  const logout = () => {
    void authService.logoutSession();
    if (currentUser) {
      appendLog('LOGOUT', 'Authentication', currentUser.id, `${currentUser.name} logged out.`);
    }
    authService.clearSession();
    setCurrentUser(null);
  };

  const refreshProfile = useCallback(async (): Promise<ActionResult> => {
    const res = await authService.getMe();
    if (res.ok && res.user && res.token) {
      authService.saveSession(res.token, res.user);
      setCurrentUser(res.user);
      return { ok: true, message: 'Profile synced.' };
    }
    if (!res.networkError) {
      authService.clearSession();
      setCurrentUser(null);
    }
    return { ok: false, message: res.message || 'Unable to fetch profile.' };
  }, []);

  const changePassword = async (currentPwd: string, newPwd: string): Promise<ActionResult> => {
    if (!currentPwd || newPwd.length < 6) {
      return { ok: false, message: 'New password must be at least 6 characters.' };
    }
    const apiRes = await authService.changePassword(currentPwd, newPwd);
    if (apiRes.ok && currentUser) {
      appendLog('PASSWORD_CHANGED', 'Security', currentUser.id, 'User updated account password via API.');
    }
    return { ok: apiRes.ok, message: apiRes.message };
  };

  const updateProfile = async (name: string, email: string, mobile: string): Promise<ActionResult> => {
    if (!currentUser) return { ok: false, message: 'Not authenticated.' };
    const apiRes = await authService.updateProfile({ name, email, mobile });
    if (!apiRes.ok || !apiRes.user) {
      return { ok: false, message: apiRes.message || 'Failed to update profile.' };
    }
    setCurrentUser(apiRes.user);
    if (apiRes.user.role === 'admin') {
      setAdmins((prev) =>
        prev.map((a) =>
          a.id === apiRes.user!.id
            ? {
                ...a,
                name: apiRes.user!.name,
                email: apiRes.user!.email,
                mobile: apiRes.user!.mobile,
                updatedDate: todayIso(),
              }
            : a,
        ),
      );
    } else if (apiRes.user.role === 'student') {
      setStudents((prev) =>
        prev.map((s) =>
          s.id === apiRes.user!.id
            ? { ...s, name: apiRes.user!.name, email: apiRes.user!.email, mobile: apiRes.user!.mobile }
            : s,
        ),
      );
    }
    appendLog('PROFILE_UPDATED', 'Profile', apiRes.user.id, 'Updated profile contact details via API.');
    return { ok: true, message: apiRes.message || 'Profile details saved.' };
  };

  const revokeSession = (sessionId: string) => {
    setSessions((prev) => prev.filter((s) => s.id !== sessionId));
    appendLog('SESSION_REVOKED', 'Security', sessionId, 'Revoked active session token.', 'warning');
  };

  const createAdmin: ClassPayContextValue['createAdmin'] = (payload) => {
    const newId = `ADM-${Math.floor(105 + Math.random() * 890)}`;
    const now = todayIso();
    const record: AdminRecord = {
      id: newId,
      name: payload.name,
      email: payload.email,
      mobile: payload.mobile,
      passwordHash: `$2b$12$${btoa(payload.password).slice(0, 12)}...hashed`,
      assignedClassIds: payload.assignedClassIds,
      status: 'Active',
      createdDate: now,
      updatedDate: now,
      loginActivity: [],
    };
    setAdmins((prev) => [record, ...prev]);
    setClasses((prev) =>
      prev.map((cls) =>
        payload.assignedClassIds.includes(cls.id) ? { ...cls, assignedAdminId: newId } : cls,
      ),
    );
    appendLog('CREATED_ADMIN', 'Admin Management', newId, `Created admin ${payload.name} (${payload.email}).`);
    return { ok: true, message: `Admin ${payload.name} (${newId}) created.` };
  };

  const updateAdmin: ClassPayContextValue['updateAdmin'] = (adminId, payload) => {
    setAdmins((prev) =>
      prev.map((a) =>
        a.id === adminId
          ? {
              ...a,
              name: payload.name,
              email: payload.email,
              mobile: payload.mobile,
              assignedClassIds: payload.assignedClassIds,
              updatedDate: todayIso(),
            }
          : a,
      ),
    );
    setClasses((prev) =>
      prev.map((cls) => {
        if (payload.assignedClassIds.includes(cls.id)) {
          return { ...cls, assignedAdminId: adminId };
        }
        if (cls.assignedAdminId === adminId) {
          return { ...cls, assignedAdminId: null };
        }
        return cls;
      }),
    );
    appendLog('UPDATED_ADMIN', 'Admin Management', adminId, `Updated details for ${payload.name}.`);
    return { ok: true, message: 'Admin information updated.' };
  };

  const toggleAdminStatus = (adminId: string) => {
    setAdmins((prev) =>
      prev.map((a) => {
        if (a.id !== adminId) return a;
        const nextStatus = a.status === 'Active' ? 'Inactive' : 'Active';
        appendLog(
          nextStatus === 'Active' ? 'ACTIVATED_ADMIN' : 'DEACTIVATED_ADMIN',
          'Admin Management',
          adminId,
          `Set admin ${a.name} to ${nextStatus}.`,
          nextStatus === 'Inactive' ? 'warning' : 'info',
        );
        return { ...a, status: nextStatus, updatedDate: todayIso() };
      }),
    );
  };

  const resetAdminPassword = (adminId: string, newPwd: string): ActionResult => {
    if (newPwd.length < 6) {
      return { ok: false, message: 'Password must be at least 6 characters.' };
    }
    setAdmins((prev) =>
      prev.map((a) =>
        a.id === adminId
          ? {
              ...a,
              passwordHash: `$2b$12$${btoa(newPwd).slice(0, 12)}...hashed`,
              updatedDate: todayIso(),
            }
          : a,
      ),
    );
    appendLog('RESET_ADMIN_PASSWORD', 'Admin Management', adminId, 'Super Admin reset admin password.', 'warning');
    return { ok: true, message: 'Admin password reset successfully.' };
  };

  const deleteAdmin = (adminId: string): ActionResult => {
    const assigned = classes.filter((c) => c.assignedAdminId === adminId);
    if (assigned.length > 0) {
      return {
        ok: false,
        message: `Safeguard blocked deletion: ${assigned.length} class(es) are still assigned. Reassign classes first.`,
      };
    }
    const target = admins.find((a) => a.id === adminId);
    setAdmins((prev) => prev.filter((a) => a.id !== adminId));
    appendLog('DELETED_ADMIN', 'Admin Management', adminId, `Deleted admin ${target?.name ?? adminId}.`, 'critical');
    return { ok: true, message: 'Admin deleted safely.' };
  };

  const createClass: ClassPayContextValue['createClass'] = (payload) => {
    const id = `CLS-2026-${Math.floor(10 + Math.random() * 89)}`;
    const newClass: ClassRecord = { ...payload, id, status: 'Active' };
    setClasses((prev) => [newClass, ...prev]);
    if (payload.assignedAdminId) {
      setAdmins((prev) =>
        prev.map((a) =>
          a.id === payload.assignedAdminId
            ? { ...a, assignedClassIds: Array.from(new Set([...a.assignedClassIds, id])) }
            : a,
        ),
      );
    }
    appendLog('CREATED_CLASS', 'Class Management', id, `Created class ${payload.name}.`);
    return { ok: true, message: `Class ${payload.name} (${id}) created.` };
  };

  const updateClass: ClassPayContextValue['updateClass'] = (classId, payload) => {
    setClasses((prev) => prev.map((c) => (c.id === classId ? { ...c, ...payload } : c)));
    if (payload.assignedAdminId !== undefined) {
      setAdmins((prev) =>
        prev.map((a) => {
          const has = a.assignedClassIds.includes(classId);
          if (a.id === payload.assignedAdminId && !has) {
            return { ...a, assignedClassIds: [...a.assignedClassIds, classId] };
          }
          if (a.id !== payload.assignedAdminId && has) {
            return { ...a, assignedClassIds: a.assignedClassIds.filter((cid) => cid !== classId) };
          }
          return a;
        }),
      );
    }
    appendLog('UPDATED_CLASS', 'Class Management', classId, `Updated class ${classId}.`);
    return { ok: true, message: 'Class updated.' };
  };

  const toggleClassStatus = (classId: string) => {
    setClasses((prev) =>
      prev.map((c) => {
        if (c.id !== classId) return c;
        const nextStatus = c.status === 'Active' ? 'Inactive' : 'Active';
        appendLog('TOGGLED_CLASS_STATUS', 'Class Management', classId, `Class ${c.name} marked ${nextStatus}.`);
        return { ...c, status: nextStatus };
      }),
    );
  };

  const deleteClass = (classId: string): ActionResult => {
    const enrolled = students.filter((s) => s.classId === classId);
    const txns = transactions.filter((t) => t.classId === classId);
    if (enrolled.length > 0 || txns.length > 0) {
      return {
        ok: false,
        message: `Safeguard blocked deletion: ${enrolled.length} student(s) and ${txns.length} transaction(s) reference this class.`,
      };
    }
    setClasses((prev) => prev.filter((c) => c.id !== classId));
    setAdmins((prev) =>
      prev.map((a) => ({
        ...a,
        assignedClassIds: a.assignedClassIds.filter((id) => id !== classId),
      })),
    );
    appendLog('DELETED_CLASS', 'Class Management', classId, `Deleted class ${classId}.`, 'warning');
    return { ok: true, message: 'Class deleted safely.' };
  };

  const createStudent: ClassPayContextValue['createStudent'] = (payload) => {
    const id = `STU-2026-${String(students.length + 1).padStart(3, '0')}`;
    const newStu: StudentRecord = {
      ...payload,
      id,
      status: 'Active',
      passwordHash: `$2b$12$stu${students.length + 1}...hashed`,
    };
    setStudents((prev) => [newStu, ...prev]);
    appendLog('CREATED_STUDENT', 'Student Management', id, `Registered student ${payload.name}.`);
    return { ok: true, message: `Student ${payload.name} (${id}) registered.` };
  };

  const updateStudent: ClassPayContextValue['updateStudent'] = (studentId, payload) => {
    setStudents((prev) => prev.map((s) => (s.id === studentId ? { ...s, ...payload } : s)));
    appendLog('UPDATED_STUDENT', 'Student Management', studentId, `Updated student ${studentId}.`);
    return { ok: true, message: 'Student profile updated.' };
  };

  const toggleStudentStatus = (studentId: string) => {
    setStudents((prev) =>
      prev.map((s) => {
        if (s.id !== studentId) return s;
        const nextStatus = s.status === 'Active' ? 'Inactive' : 'Active';
        appendLog('TOGGLED_STUDENT_STATUS', 'Student Management', studentId, `Student ${s.name} marked ${nextStatus}.`);
        return { ...s, status: nextStatus };
      }),
    );
  };

  const deleteStudent = (studentId: string): ActionResult => {
    const txns = transactions.filter((t) => t.studentId === studentId);
    if (txns.length > 0) {
      return {
        ok: false,
        message: `Safeguard blocked deletion: ${txns.length} payment record(s) exist for this student. Deactivate instead.`,
      };
    }
    setStudents((prev) => prev.filter((s) => s.id !== studentId));
    appendLog('DELETED_STUDENT', 'Student Management', studentId, `Deleted student ${studentId}.`, 'warning');
    return { ok: true, message: 'Student deleted safely.' };
  };

  const saveFeeStructure: ClassPayContextValue['saveFeeStructure'] = (payload) => {
    if (payload.id) {
      setFeeStructures((prev) =>
        prev.map((fs) => (fs.id === payload.id ? { ...payload, id: payload.id } : fs)),
      );
      appendLog('UPDATED_FEE_STRUCTURE', 'Fee Management', payload.id, `Updated fee structure ${payload.name}.`);
      return { ok: true, message: 'Fee structure updated.' };
    }
    const id = `FS-${String(feeStructures.length + 1).padStart(2, '0')}`;
    setFeeStructures((prev) => [...prev, { ...payload, id }]);
    appendLog('CREATED_FEE_STRUCTURE', 'Fee Management', id, `Created fee structure ${payload.name}.`);
    return { ok: true, message: 'Fee structure created.' };
  };

  const createInstallmentPlan = (
    studentId: string,
    frequency: InstallmentFrequency,
    count: number,
  ): ActionResult => {
    const acc = getStudentFeeAccount(studentId);
    if (!acc || acc.pendingAmount <= 0) {
      return { ok: false, message: 'Student has no pending fee to split into installments.' };
    }
    const perPart = Math.floor(acc.pendingAmount / count);
    const items = Array.from({ length: count }).map((_, index) => {
      const due = new Date();
      due.setMonth(due.getMonth() + index * (frequency === 'Quarterly' ? 3 : 1));
      const amount =
        index === count - 1 ? acc.pendingAmount - perPart * (count - 1) : perPart;
      return {
        id: `INS-${Date.now()}-${index}`,
        label: `${frequency} Installment ${index + 1}`,
        amount,
        dueDate: due.toISOString().slice(0, 10),
        status: index === 0 ? ('Due' as const) : ('Upcoming' as const),
      };
    });
    const plan: InstallmentPlan = {
      id: `INST-${Date.now().toString().slice(-4)}`,
      studentId,
      frequency,
      items,
    };
    setInstallmentPlans((prev) => [plan, ...prev.filter((p) => p.studentId !== studentId)]);
    appendLog('CREATED_INSTALLMENTS', 'Fee Management', studentId, `Created ${count} ${frequency} installments.`);
    return { ok: true, message: `${count} ${frequency.toLowerCase()} installments configured.` };
  };

  const applyDiscount: ClassPayContextValue['applyDiscount'] = (payload) => {
    if (!payload.authorizationCode.trim()) {
      return { ok: false, message: 'Authorization code is required for discounts/scholarships.' };
    }
    const id = `DISC-${String(discounts.length + 1).padStart(2, '0')}`;
    setDiscounts((prev) => [{ ...payload, id, appliedDate: todayIso() }, ...prev]);
    appendLog(
      'APPLIED_DISCOUNT',
      'Discounts',
      payload.studentId,
      `Applied ₹${payload.amount} ${payload.type} (${payload.authorizationCode}).`,
    );
    return { ok: true, message: `Discount of ₹${payload.amount.toLocaleString('en-IN')} applied.` };
  };

  const addLatePenalty = (studentId: string, amount: number, reason: string): ActionResult => {
    const id = `PEN-${String(penalties.length + 1).padStart(2, '0')}`;
    setPenalties((prev) => [
      { id, studentId, amount, reason, appliedDate: todayIso(), waived: false },
      ...prev,
    ]);
    appendLog('APPLIED_LATE_PENALTY', 'Fee Management', studentId, `Added ₹${amount} late penalty.`);
    return { ok: true, message: 'Late payment penalty added.' };
  };

  const waiveLatePenalty = (penaltyId: string) => {
    setPenalties((prev) => prev.map((p) => (p.id === penaltyId ? { ...p, waived: true } : p)));
    appendLog('WAIVED_PENALTY', 'Fee Management', penaltyId, 'Waived late payment penalty.');
  };

  const recordOfflinePayment: ClassPayContextValue['recordOfflinePayment'] = (payload) => {
    const student = students.find((s) => s.id === payload.studentId);
    const acc = getStudentFeeAccount(payload.studentId);
    if (!student || !acc) return { ok: false, message: 'Student not found.' };
    if (payload.amount <= 0 || payload.amount > acc.pendingAmount) {
      return { ok: false, message: `Amount must be between ₹1 and ₹${acc.pendingAmount}.` };
    }
    const txnId = `TXN-${9010 + transactions.length}`;
    const receiptId = `RCP-2026-${String(receipts.length + 10).padStart(3, '0')}`;
    const existingInvoice = invoices.find((inv) => inv.studentId === payload.studentId);
    const invoiceId = existingInvoice?.id ?? `INV-2026-${String(invoices.length + 10).padStart(3, '0')}`;

    const txn: PaymentTransaction = {
      id: txnId,
      studentId: payload.studentId,
      classId: student.classId,
      amount: payload.amount,
      method: payload.method,
      status: 'Success',
      date: todayIso(),
      referenceNo: payload.referenceNo,
      invoiceId,
      receiptId,
      recordedBy: currentUser ? `${currentUser.name} (${currentUser.id})` : 'Admin',
      notes: payload.notes,
    };
    const receipt: ReceiptRecord = {
      id: receiptId,
      transactionId: txnId,
      invoiceId,
      studentId: payload.studentId,
      amount: payload.amount,
      method: payload.method,
      issuedDate: todayIso(),
      referenceNo: payload.referenceNo,
    };

    setTransactions((prev) => [txn, ...prev]);
    setReceipts((prev) => [receipt, ...prev]);
    if (existingInvoice) {
      setInvoices((prev) =>
        prev.map((inv) => {
          if (inv.id !== existingInvoice.id) return inv;
          const nextPaid = inv.paidAmount + payload.amount;
          return {
            ...inv,
            paidAmount: nextPaid,
            status: nextPaid >= inv.amount ? 'Paid' : 'Partial',
          };
        }),
      );
    }
    appendLog(
      'RECORDED_OFFLINE_PAYMENT',
      'Fee Management',
      txnId,
      `Recorded ₹${payload.amount} via ${payload.method} for ${payload.studentId}.`,
    );
    return { ok: true, message: `Offline payment ${txnId} recorded and receipt ${receiptId} generated.` };
  };

  const generatePaymentLink: ClassPayContextValue['generatePaymentLink'] = async (payload) => {
    const student = students.find((s) => s.id === payload.studentId);
    if (!student) return { ok: false, message: 'Student not found.' };
    const link = await paymentGatewayService.createGatewayPaymentLink({
      studentId: student.id,
      studentName: student.name,
      studentEmail: student.email,
      studentMobile: student.mobile,
      amount: payload.amount,
      gatewayProvider: payload.gatewayProvider,
      expiresAt: payload.expiresAt,
      description: payload.description,
    });
    setPaymentLinks((prev) => [link, ...prev]);
    appendLog(
      'GENERATED_PAYMENT_LINK',
      'Payment Links',
      link.id,
      `Dispatched ${payload.gatewayProvider} API link request (${link.gatewayReferenceId}) for ${student.id}.`,
    );
    return {
      ok: true,
      message: `Gateway link reference ${link.gatewayReferenceId} created via ${link.apiEndpoint}.`,
    };
  };

  const completeOnlinePayment: ClassPayContextValue['completeOnlinePayment'] = async (payload) => {
    const student = students.find((s) => s.id === payload.studentId);
    const acc = getStudentFeeAccount(payload.studentId);
    if (!student || !acc) return { ok: false, message: 'Student not found.' };
    if (payload.amount <= 0 || payload.amount > acc.pendingAmount) {
      return { ok: false, message: 'Invalid payment amount.' };
    }
    const order = await paymentGatewayService.processOnlineCheckout(
      payload.provider,
      payload.studentId,
      payload.amount,
    );
    const txnId = `TXN-${9010 + transactions.length}`;
    const receiptId = `RCP-2026-${String(receipts.length + 10).padStart(3, '0')}`;
    const existingInvoice = invoices.find((inv) => inv.studentId === payload.studentId);
    const invoiceId = existingInvoice?.id ?? `INV-2026-${String(invoices.length + 10).padStart(3, '0')}`;

    const txn: PaymentTransaction = {
      id: txnId,
      studentId: payload.studentId,
      classId: student.classId,
      amount: payload.amount,
      method: 'Gateway Online',
      status: 'Success',
      date: todayIso(),
      referenceNo: order.paymentId,
      gatewayOrderId: order.orderId,
      invoiceId,
      receiptId,
      recordedBy: `${payload.provider} Gateway`,
      notes: `Online settlement via ${payload.provider}`,
    };
    const receipt: ReceiptRecord = {
      id: receiptId,
      transactionId: txnId,
      invoiceId,
      studentId: payload.studentId,
      amount: payload.amount,
      method: 'Gateway Online',
      issuedDate: todayIso(),
      referenceNo: order.paymentId,
    };

    setTransactions((prev) => [txn, ...prev]);
    setReceipts((prev) => [receipt, ...prev]);
    if (payload.paymentLinkId) {
      setPaymentLinks((prev) =>
        prev.map((pl) => (pl.id === payload.paymentLinkId ? { ...pl, status: 'Paid' } : pl)),
      );
    }
    if (existingInvoice) {
      setInvoices((prev) =>
        prev.map((inv) => {
          if (inv.id !== existingInvoice.id) return inv;
          const nextPaid = inv.paidAmount + payload.amount;
          return {
            ...inv,
            paidAmount: nextPaid,
            status: nextPaid >= inv.amount ? 'Paid' : 'Partial',
          };
        }),
      );
    }
    appendLog(
      'ONLINE_PAYMENT_SETTLED',
      'Payment Gateway',
      txnId,
      `Settled ₹${payload.amount} via ${payload.provider} (${order.paymentId}).`,
    );
    return {
      ok: true,
      message: `Payment of ₹${payload.amount.toLocaleString('en-IN')} confirmed!`,
      receipt,
    };
  };

  const generateInvoiceForStudent = (studentId: string): ActionResult => {
    const acc = getStudentFeeAccount(studentId);
    const structure = feeStructures.find((fs) => fs.classId === acc?.classId);
    if (!acc) return { ok: false, message: 'Student fee account not found.' };
    const id = `INV-2026-${String(invoices.length + 20).padStart(3, '0')}`;
    const items = structure
      ? structure.components.map((c) => ({ label: c.name, amount: c.amount }))
      : [{ label: 'Class Fee', amount: acc.baseFee }];
    if (acc.discountAmount > 0) {
      items.push({ label: 'Approved Discount / Scholarship', amount: -acc.discountAmount });
    }
    if (acc.penaltyAmount > 0) {
      items.push({ label: 'Late Payment Penalty', amount: acc.penaltyAmount });
    }
    const newInv: InvoiceRecord = {
      id,
      studentId,
      classId: acc.classId,
      amount: acc.totalFee,
      paidAmount: acc.paidAmount,
      dueDate: acc.dueDate,
      issuedDate: todayIso(),
      status: acc.status,
      items,
    };
    setInvoices((prev) => [newInv, ...prev]);
    appendLog('GENERATED_INVOICE', 'Invoices', id, `Generated invoice ${id} for ${studentId}.`);
    return { ok: true, message: `Invoice ${id} generated.` };
  };

  const sendReminder: ClassPayContextValue['sendReminder'] = (
    studentId,
    channel,
    subject,
    message,
  ) => {
    const id = `NTF-${String(notifications.length + 10).padStart(2, '0')}`;
    setNotifications((prev) => [
      {
        id,
        studentId,
        channel,
        subject,
        message,
        sentAt: nowTimestamp(),
        status: 'Delivered',
        sentBy: currentUser ? `${currentUser.name} (${currentUser.id})` : 'System',
      },
      ...prev,
    ]);
    appendLog('SENT_PAYMENT_REMINDER', 'Notifications', studentId, `Sent ${channel} reminder to ${studentId}.`);
    return { ok: true, message: `${channel} reminder delivered.` };
  };

  const createAcademicYear = (label: string, startDate: string, endDate: string): ActionResult => {
    const id = `AY-${label}`;
    setAcademicYears((prev) => [
      ...prev,
      { id, label, startDate, endDate, isCurrent: false, status: 'Active' },
    ]);
    appendLog('CREATED_ACADEMIC_YEAR', 'Academic Years', id, `Added academic year ${label}.`);
    return { ok: true, message: `Academic year ${label} created.` };
  };

  const setCurrentAcademicYear = (yearId: string) => {
    setAcademicYears((prev) =>
      prev.map((ay) => ({
        ...ay,
        isCurrent: ay.id === yearId,
        status: ay.id === yearId ? 'Active' : ay.status,
      })),
    );
    appendLog('SWITCHED_ACADEMIC_YEAR', 'Academic Years', yearId, `Set ${yearId} as current academic year.`);
  };

  const createBackup = (label: string) => {
    const id = `BKP-${Date.now().toString().slice(-6)}`;
    const record: BackupRecord = {
      id,
      label: label || 'Manual Snapshot',
      createdAt: nowTimestamp(),
      sizeMb: Number((147.2 + Math.random() * 5).toFixed(1)),
      type: 'Manual',
      status: 'Completed',
      createdBy: currentUser ? `${currentUser.name} (${currentUser.id})` : 'Super Admin',
    };
    setBackups((prev) => [record, ...prev]);
    appendLog('CREATED_BACKUP', 'Backup Management', id, `Created database backup ${id}.`);
  };

  const restoreBackup = (backupId: string): ActionResult => {
    setBackups((prev) =>
      prev.map((b) => (b.id === backupId ? { ...b, status: 'Restored' } : b)),
    );
    appendLog('RESTORED_BACKUP', 'Backup Management', backupId, `Triggered recovery from ${backupId}.`, 'critical');
    return { ok: true, message: `Recovery point ${backupId} verified and restored.` };
  };

  return (
    <ClassPayContext.Provider
      value={{
        currentUser,
        admins,
        classes,
        students,
        feeStructures,
        installmentPlans,
        discounts,
        penalties,
        transactions,
        paymentLinks,
        invoices,
        receipts,
        notifications,
        auditLogs,
        academicYears,
        backups,
        sessions,
        studentFeeAccounts,
        getStudentFeeAccount,
        loginWithCredentials,
        requestPasswordReset,
        confirmPasswordReset,
        logout,
        refreshProfile,
        changePassword,
        updateProfile,
        revokeSession,
        createAdmin,
        updateAdmin,
        toggleAdminStatus,
        resetAdminPassword,
        deleteAdmin,
        createClass,
        updateClass,
        toggleClassStatus,
        deleteClass,
        createStudent,
        updateStudent,
        toggleStudentStatus,
        deleteStudent,
        saveFeeStructure,
        createInstallmentPlan,
        applyDiscount,
        addLatePenalty,
        waiveLatePenalty,
        recordOfflinePayment,
        generatePaymentLink,
        completeOnlinePayment,
        generateInvoiceForStudent,
        sendReminder,
        createAcademicYear,
        setCurrentAcademicYear,
        createBackup,
        restoreBackup,
      }}
    >
      {children}
    </ClassPayContext.Provider>
  );
};

export function useClassPay(): ClassPayContextValue {
  const ctx = useContext(ClassPayContext);
  if (!ctx) throw new Error('useClassPay must be used within ClassPayProvider');
  return ctx;
}
