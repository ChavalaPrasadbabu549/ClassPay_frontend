import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Card,
  CardContent,
  CircularProgress,
  Divider,
  IconButton,
  Stack,
  Switch,
  Tooltip,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import AccountBalanceWalletOutlinedIcon from '@mui/icons-material/AccountBalanceWalletOutlined';
import ReceiptOutlinedIcon from '@mui/icons-material/ReceiptOutlined';
import LinkOutlinedIcon from '@mui/icons-material/LinkOutlined';
import RefreshIcon from '@mui/icons-material/Refresh';
import {
  AppButton,
  AppDatePicker,
  AppDialog,
  AppSelect,
  AppTable,
  AppTextField,
  AppTypography,
  StatusChip,
  TableColumn,
} from '../../components';
import { ApiClass, classService } from '../../services/classService';
import {
  ApiPaymentRecord,
  ApiStudent,
  ApiStudentFeeSummary,
  studentService,
} from '../../services/studentService';
import { formatCurrency, todayIso } from '../../utils/formatters';

function toDateInput(value?: string): string {
  if (!value) return '—';
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toISOString().slice(0, 10);
}

function getStudentClassId(stu: ApiStudent): string {
  return typeof stu.classId === 'string' ? stu.classId : stu.classId?._id ?? '';
}

function getStudentClassName(stu: ApiStudent, classes: ApiClass[]): string {
  if (typeof stu.classId !== 'string' && stu.classId?.name) {
    return stu.classId.classCode ? `${stu.classId.name} (${stu.classId.classCode})` : stu.classId.name;
  }
  const found = classes.find((c) => c._id === stu.classId);
  return found ? `${found.name} (${found.classCode})` : String(stu.classId);
}

export const StudentManagementPage: React.FC = () => {
  const [students, setStudents] = useState<ApiStudent[]>([]);
  const [classes, setClasses] = useState<ApiClass[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('All');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [total, setTotal] = useState(0);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ApiStudent | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [parentName, setParentName] = useState('');
  const [parentMobile, setParentMobile] = useState('');
  const [address, setAddress] = useState('');
  const [classId, setClassId] = useState('');
  const [admissionDate, setAdmissionDate] = useState(todayIso());
  const [password, setPassword] = useState('');

  const [historyStudent, setHistoryStudent] = useState<ApiStudent | null>(null);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyFeeAccount, setHistoryFeeAccount] = useState<ApiStudentFeeSummary | null>(null);
  const [historyPayments, setHistoryPayments] = useState<ApiPaymentRecord[]>([]);

  const loadData = useCallback(async () => {
    setLoading(true);
    const [studentsRes, classesRes] = await Promise.all([
      studentService.getStudents({
        page,
        limit,
        search: search.trim() || undefined,
        classId: classFilter !== 'All' ? classFilter : undefined,
      }),
      classService.getClasses({ limit: 100 }),
    ]);

    if (studentsRes.ok && studentsRes.data) {
      setStudents(studentsRes.data);
      setTotal(studentsRes.pagination?.total ?? studentsRes.data.length);
    } else {
      setFeedback({ type: 'error', text: studentsRes.message });
    }

    if (classesRes.ok && classesRes.data) {
      setClasses(classesRes.data);
    }

    setLoading(false);
  }, [page, limit, search, classFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setEmail('');
    setMobile('');
    setParentName('');
    setParentMobile('');
    setAddress('');
    setClassId(classes[0]?._id ?? '');
    setAdmissionDate(todayIso());
    setPassword('');
    setFormOpen(true);
  };

  const openEdit = (stu: ApiStudent) => {
    setEditing(stu);
    setName(stu.name);
    setEmail(stu.email);
    setMobile(stu.mobile);
    setParentName(stu.parentName);
    setParentMobile(stu.parentMobile);
    setAddress(stu.address || '');
    setClassId(getStudentClassId(stu));
    setAdmissionDate(toDateInput(stu.admissionDate));
    setPassword('');
    setFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);

    const payload = {
      name: name.trim(),
      email: email.trim(),
      mobile: mobile.trim(),
      parentName: parentName.trim(),
      parentMobile: parentMobile.trim(),
      address: address.trim(),
      classId,
      admissionDate,
    };

    const res = editing
      ? await studentService.updateStudent(editing._id, payload)
      : await studentService.createStudent({
          ...payload,
          ...(password.trim() ? { password: password.trim() } : {}),
        });

    setBusy(false);
    if (!res.ok) {
      setFeedback({ type: 'error', text: res.message });
      return;
    }

    setFeedback({
      type: 'success',
      text: editing
        ? `Student ${res.data?.name ?? name} updated successfully.`
        : `Student ${res.data?.name ?? name} (${res.data?.studentId ?? ''}) registered successfully.`,
    });
    setFormOpen(false);
    await loadData();
  };

  const handleToggleStatus = async (stu: ApiStudent) => {
    const nextStatus = stu.status === 'Active' ? 'Inactive' : 'Active';
    setBusy(true);
    const res = await studentService.toggleStudentStatus(stu._id, nextStatus);
    setBusy(false);
    if (!res.ok || !res.data) {
      setFeedback({ type: 'error', text: res.message });
      return;
    }
    setStudents((prev) =>
      prev.map((s) =>
        s._id === stu._id ? { ...res.data!, feeAccount: s.feeAccount } : s,
      ),
    );
    setFeedback({ type: 'success', text: `Student ${stu.name} marked as ${nextStatus}.` });
  };

  const handleDelete = async (stu: ApiStudent) => {
    setBusy(true);
    const res = await studentService.deleteStudent(stu._id);
    setBusy(false);
    if (!res.ok) {
      setFeedback({ type: 'error', text: res.message });
      return;
    }
    setFeedback({ type: 'success', text: res.message });
    await loadData();
  };

  const handleGenerateInvoice = async (stu: ApiStudent) => {
    setBusy(true);
    const res = await studentService.generateInvoice(stu._id);
    setBusy(false);
    if (!res.ok) {
      setFeedback({ type: 'error', text: res.message });
      return;
    }
    setFeedback({
      type: 'success',
      text: `Invoice ${res.data?.invoiceNumber ?? ''} generated for ${stu.name}.`,
    });
  };

  const handleQuickPaymentLink = async (stu: ApiStudent) => {
    const pending = stu.feeAccount?.pendingAmount ?? 0;
    const amount = pending > 0 ? pending : 5000;
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

    setBusy(true);
    const res = await studentService.createPaymentLink({
      studentId: stu._id,
      amount,
      expiresAt,
      description: `Fee payment link for ${stu.name} (${stu.studentId})`,
    });
    setBusy(false);

    if (!res.ok) {
      setFeedback({ type: 'error', text: res.message });
      return;
    }
    setFeedback({
      type: 'success',
      text: `Payment link ${res.data?.linkCode ?? ''} created (${res.data?.shortUrl ?? formatCurrency(amount)}).`,
    });
  };

  const openHistoryModal = async (stu: ApiStudent) => {
    setHistoryStudent(stu);
    setHistoryFeeAccount(stu.feeAccount ?? null);
    setHistoryPayments([]);
    setHistoryLoading(true);
    const res = await studentService.getStudentFeeDetails(stu._id);
    setHistoryLoading(false);
    if (res.ok && res.data) {
      setHistoryFeeAccount(res.data.feeAccount);
      setHistoryPayments(res.data.payments || []);
    } else {
      setFeedback({ type: 'error', text: res.message });
    }
  };

  const studentColumns: TableColumn<ApiStudent>[] = [
    {
      id: 'id',
      label: 'Student ID',
      render: (stu) => <AppTypography bold>{stu.studentId}</AppTypography>,
    },
    {
      id: 'name',
      label: 'Name & Contact',
      render: (stu) => (
        <Box>
          <AppTypography variant="body2" fontWeight={600}>
            {stu.name}
          </AppTypography>
          <AppTypography variant="caption" muted display="block">
            {stu.email} • {stu.mobile}
          </AppTypography>
        </Box>
      ),
    },
    {
      id: 'parent',
      label: 'Parent / Guardian',
      render: (stu) => (
        <Box>
          <AppTypography variant="body2">{stu.parentName}</AppTypography>
          <AppTypography variant="caption" muted>
            {stu.parentMobile}
          </AppTypography>
        </Box>
      ),
    },
    {
      id: 'class',
      label: 'Assigned Class',
      render: (stu) => getStudentClassName(stu, classes),
    },
    {
      id: 'admission',
      label: 'Admission',
      render: (stu) => toDateInput(stu.admissionDate),
    },
    {
      id: 'feeStatus',
      label: 'Fee Status',
      render: (stu) => (stu.feeAccount ? <StatusChip label={stu.feeAccount.status} /> : '—'),
    },
    {
      id: 'status',
      label: 'Status',
      render: (stu) => (
        <Stack direction="row" spacing={1} alignItems="center">
          <Switch
            size="small"
            checked={stu.status === 'Active'}
            disabled={busy}
            onChange={() => handleToggleStatus(stu)}
          />
          <StatusChip label={stu.status} />
        </Stack>
      ),
    },
    {
      id: 'actions',
      label: 'Actions',
      align: 'right',
      render: (stu) => (
        <Stack direction="row" spacing={0.25} justifyContent="flex-end">
          <Tooltip title="Fee & Payment History">
            <IconButton size="small" color="primary" onClick={() => openHistoryModal(stu)}>
              <AccountBalanceWalletOutlinedIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="Generate Invoice">
            <IconButton size="small" disabled={busy} onClick={() => handleGenerateInvoice(stu)}>
              <ReceiptOutlinedIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="Generate Gateway Payment Link">
            <IconButton
              size="small"
              color="secondary"
              disabled={busy}
              onClick={() => handleQuickPaymentLink(stu)}
            >
              <LinkOutlinedIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="Update Student">
            <IconButton size="small" disabled={busy} onClick={() => openEdit(stu)}>
              <EditOutlinedIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="Delete (Safeguarded)">
            <IconButton size="small" color="error" disabled={busy} onClick={() => handleDelete(stu)}>
              <DeleteOutlineIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Stack>
      ),
    },
  ];

  const txnHistoryColumns: TableColumn<ApiPaymentRecord>[] = [
    {
      id: 'id',
      label: 'Receipt / Txn ID',
      render: (t) => t.receiptNumber || t.transactionId || t._id,
    },
    { id: 'date', label: 'Date', render: (t) => toDateInput(t.paidAt) },
    { id: 'method', label: 'Method', render: (t) => t.method },
    { id: 'ref', label: 'Reference', render: (t) => t.referenceNo || '—' },
    { id: 'amount', label: 'Amount', render: (t) => formatCurrency(t.amount) },
  ];

  return (
    <Box>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        justifyContent="space-between"
        alignItems={{ sm: 'center' }}
        spacing={2}
        sx={{ mb: 3 }}
      >
        <Box>
          <AppTypography variant="h5">Student Management</AppTypography>
          <AppTypography variant="body2" muted>
            Register students, assign classes, inspect fee &amp; payment history, and generate invoices or payment links.
          </AppTypography>
        </Box>
        <Stack direction="row" spacing={1.5}>
          <AppButton variant="outlined" startIcon={<RefreshIcon />} onClick={loadData} disabled={loading}>
            Refresh
          </AppButton>
          <AppButton variant="contained" startIcon={<AddIcon />} onClick={openCreate} disabled={classes.length === 0}>
            Add Student
          </AppButton>
        </Stack>
      </Stack>

      {feedback && (
        <Alert severity={feedback.type} sx={{ mb: 2.5 }} onClose={() => setFeedback(null)}>
          {feedback.text}
        </Alert>
      )}

      <Card>
        <CardContent sx={{ p: 2.5 }}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mb: 2.5 }}>
            <AppTextField
              size="small"
              fullWidth={false}
              placeholder="Search Student ID, name, email, or mobile..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              sx={{ minWidth: 280 }}
            />
            <AppSelect
              size="small"
              fullWidth={false}
              label="Filter by Class"
              value={classFilter}
              onChange={(val) => {
                setClassFilter(val);
                setPage(1);
              }}
              options={[
                { label: 'All Classes', value: 'All' },
                ...classes.map((c) => ({ label: `${c.name} (${c.classCode})`, value: c._id })),
              ]}
              sx={{ minWidth: 220 }}
            />
          </Stack>

          {loading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 5 }}>
              <CircularProgress size={28} />
            </Box>
          ) : (
            <AppTable
              columns={studentColumns}
              rows={students}
              rowKey={(stu) => stu._id}
              emptyMessage="No students match your search criteria."
              pagination={{
                page,
                limit,
                total,
                onPageChange: setPage,
                onRowsPerPageChange: (nextLimit) => {
                  setLimit(nextLimit);
                  setPage(1);
                },
              }}
            />
          )}
        </CardContent>
      </Card>

      <AppDialog
        open={formOpen}
        onClose={() => !busy && setFormOpen(false)}
        maxWidth="sm"
        title={editing ? `Update ${editing.name}` : 'Register New Student'}
        onSubmit={handleSave}
        submitLabel={busy ? 'Saving...' : editing ? 'Save Student' : 'Register Student'}
      >
        <Stack spacing={2} sx={{ mt: 0.5 }}>
          <AppTextField label="Full Name" value={name} onChange={(e) => setName(e.target.value)} required />
          <Stack direction="row" spacing={2}>
            <AppTextField label="Student Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            <AppTextField label="Student Mobile" value={mobile} onChange={(e) => setMobile(e.target.value)} required />
          </Stack>
          <Stack direction="row" spacing={2}>
            <AppTextField label="Parent / Guardian Name" value={parentName} onChange={(e) => setParentName(e.target.value)} required />
            <AppTextField label="Parent Mobile" value={parentMobile} onChange={(e) => setParentMobile(e.target.value)} required />
          </Stack>
          <AppTextField label="Residential Address" value={address} onChange={(e) => setAddress(e.target.value)} required />
          <Stack direction="row" spacing={2}>
            <AppSelect
              label="Assigned Class"
              value={classId}
              onChange={setClassId}
              options={classes.map((c) => ({ label: `${c.name} (${c.classCode})`, value: c._id }))}
            />
            <AppDatePicker label="Admission Date" value={admissionDate} onChange={setAdmissionDate} />
          </Stack>
          {!editing && (
            <AppTextField
              label="Portal Password (optional, default: Student@123)"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          )}
        </Stack>
      </AppDialog>

      <AppDialog
        open={Boolean(historyStudent)}
        onClose={() => setHistoryStudent(null)}
        maxWidth="md"
        title={`Fee & Payment History — ${historyStudent?.name ?? ''} (${historyStudent?.studentId ?? ''})`}
        actions={<AppButton onClick={() => setHistoryStudent(null)}>Close</AppButton>}
      >
        {historyLoading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
            <CircularProgress size={26} />
          </Box>
        ) : (
          <Stack spacing={2} sx={{ mt: 0.5 }}>
            {historyFeeAccount && (
              <Stack direction="row" spacing={2}>
                <Card variant="outlined" sx={{ flex: 1, p: 2 }}>
                  <AppTypography variant="caption">Total Fee</AppTypography>
                  <AppTypography variant="h6" tabularNums>
                    {formatCurrency(historyFeeAccount.totalFee)}
                  </AppTypography>
                </Card>
                <Card variant="outlined" sx={{ flex: 1, p: 2 }}>
                  <AppTypography variant="caption">Paid</AppTypography>
                  <AppTypography variant="h6" color="success.main" tabularNums>
                    {formatCurrency(historyFeeAccount.paidAmount)}
                  </AppTypography>
                </Card>
                <Card variant="outlined" sx={{ flex: 1, p: 2 }}>
                  <AppTypography variant="caption">Pending</AppTypography>
                  <AppTypography variant="h6" color="warning.main" tabularNums>
                    {formatCurrency(historyFeeAccount.pendingAmount)}
                  </AppTypography>
                </Card>
              </Stack>
            )}
            <Divider />
            <AppTypography variant="subtitle2">Transactions</AppTypography>
            <AppTable
              columns={txnHistoryColumns}
              rows={historyPayments}
              rowKey={(t) => t._id}
              emptyMessage="No payments recorded yet."
            />
          </Stack>
        )}
      </AppDialog>
    </Box>
  );
};
