import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Divider,
  Stack,
} from '@mui/material';
import PaymentsOutlinedIcon from '@mui/icons-material/PaymentsOutlined';
import LocalOfferOutlinedIcon from '@mui/icons-material/LocalOfferOutlined';
import CalendarTodayOutlinedIcon from '@mui/icons-material/CalendarTodayOutlined';
import RefreshIcon from '@mui/icons-material/Refresh';
import {
  AppAutocomplete,
  AppButton,
  AppDatePicker,
  AppDialog,
  AppSelect,
  AppTable,
  AppTabs,
  AppTextField,
  AppTypography,
  StatusChip,
  TableColumn,
} from '../../components';
import { ApiClass, classService } from '../../services/classService';
import {
  ApiDiscountItem,
  ApiFeeLedgerDetail,
  ApiFeeStructure,
  ApiPenaltyItem,
  ApiStudentFeeRow,
  feeService,
} from '../../services/feeService';
import { ApiStudent, studentService } from '../../services/studentService';
import { FeeStatus, InstallmentFrequency, PaymentMethod } from '../../types';
import { formatCurrency } from '../../utils/formatters';

function toDateInput(value?: string): string {
  if (!value) return '—';
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toISOString().slice(0, 10);
}

export const FeeManagementPage: React.FC = () => {
  const [tab, setTab] = useState<'student-wise' | 'structures' | 'discounts-penalties'>('student-wise');

  const [feeRows, setFeeRows] = useState<ApiStudentFeeRow[]>([]);
  const [feeLoading, setFeeLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | FeeStatus>('All');

  const [structures, setStructures] = useState<ApiFeeStructure[]>([]);
  const [structLoading, setStructLoading] = useState(false);
  const [structPage, setStructPage] = useState(1);
  const [structLimit, setStructLimit] = useState(10);
  const [structTotal, setStructTotal] = useState(0);

  const [discounts, setDiscounts] = useState<ApiDiscountItem[]>([]);
  const [penalties, setPenalties] = useState<ApiPenaltyItem[]>([]);
  const [adjLoading, setAdjLoading] = useState(false);

  const [studentsList, setStudentsList] = useState<ApiStudent[]>([]);
  const [classesList, setClassesList] = useState<ApiClass[]>([]);

  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [selectedRow, setSelectedRow] = useState<ApiStudentFeeRow | null>(null);
  const [ledgerLoading, setLedgerLoading] = useState(false);
  const [ledgerDetail, setLedgerDetail] = useState<ApiFeeLedgerDetail | null>(null);

  const [offlineTarget, setOfflineTarget] = useState<ApiStudentFeeRow | null>(null);
  const [offlineAmount, setOfflineAmount] = useState(5000);
  const [offlineMethod, setOfflineMethod] = useState<Exclude<PaymentMethod, 'Gateway Online'>>('Cash');
  const [offlineRef, setOfflineRef] = useState('');
  const [offlineNotes, setOfflineNotes] = useState('');

  const [discountOpen, setDiscountOpen] = useState(false);
  const [discStudentId, setDiscStudentId] = useState<string | null>(null);
  const [discTitle, setDiscTitle] = useState('Need-Based Fee Concession');
  const [discType, setDiscType] = useState<'Scholarship' | 'Concession' | 'Sibling Discount'>('Concession');
  const [discAmount, setDiscAmount] = useState(2500);
  const [discAuthCode, setDiscAuthCode] = useState('AUTH-2026-FIN');
  const [discReason, setDiscReason] = useState('');

  const [instStudentMongoId, setInstStudentMongoId] = useState<string | null>(null);
  const [instDueDate, setInstDueDate] = useState('2026-12-15');
  const [instFreq, setInstFreq] = useState<InstallmentFrequency>('Monthly');
  const [instCount, setInstCount] = useState(3);

  const [structOpen, setStructOpen] = useState(false);
  const [structName, setStructName] = useState('');
  const [structClassId, setStructClassId] = useState('');
  const [structTuition, setStructTuition] = useState(18000);
  const [structLab, setStructLab] = useState(2000);
  const [structDueDate, setStructDueDate] = useState('2026-12-20');

  const loadReferenceLists = useCallback(async () => {
    const [stuRes, clsRes] = await Promise.all([
      studentService.getStudents({ limit: 200 }),
      classService.getClasses({ limit: 100 }),
    ]);
    if (stuRes.ok && stuRes.data) {
      setStudentsList(stuRes.data);
      setDiscStudentId((prev) => prev ?? stuRes.data![0]?._id ?? null);
    }
    if (clsRes.ok && clsRes.data) {
      setClassesList(clsRes.data);
      setStructClassId((prev) => prev || clsRes.data![0]?._id || '');
    }
  }, []);

  const loadFeeAccounts = useCallback(async () => {
    setFeeLoading(true);
    const res = await feeService.getFeeAccounts({
      page,
      limit,
      search: search.trim() || undefined,
      status: statusFilter,
    });
    if (res.ok && res.data) {
      setFeeRows(res.data);
      setTotal(res.pagination?.total ?? res.data.length);
    } else {
      setFeedback({ type: 'error', text: res.message });
    }
    setFeeLoading(false);
  }, [page, limit, search, statusFilter]);

  const loadStructures = useCallback(async () => {
    setStructLoading(true);
    const res = await feeService.getFeeStructures({ page: structPage, limit: structLimit });
    if (res.ok && res.data) {
      setStructures(res.data);
      setStructTotal(res.pagination?.total ?? res.data.length);
    } else {
      setFeedback({ type: 'error', text: res.message });
    }
    setStructLoading(false);
  }, [structPage, structLimit]);

  const loadAdjustments = useCallback(async () => {
    setAdjLoading(true);
    const res = await feeService.getAdjustments();
    if (res.ok && res.data) {
      setDiscounts(res.data.discounts || []);
      setPenalties(res.data.penalties || []);
    } else {
      setFeedback({ type: 'error', text: res.message });
    }
    setAdjLoading(false);
  }, []);

  useEffect(() => {
    loadReferenceLists();
  }, [loadReferenceLists]);

  useEffect(() => {
    loadFeeAccounts();
  }, [loadFeeAccounts]);

  useEffect(() => {
    if (tab === 'structures') loadStructures();
    else if (tab === 'discounts-penalties') loadAdjustments();
  }, [tab, loadStructures, loadAdjustments]);

  const refreshActiveTab = async () => {
    await loadFeeAccounts();
    if (tab === 'structures') await loadStructures();
    if (tab === 'discounts-penalties') await loadAdjustments();
  };

  const openLedgerModal = async (row: ApiStudentFeeRow) => {
    if (!row.student?._id) return;
    setSelectedRow(row);
    setLedgerDetail(null);
    setLedgerLoading(true);
    const res = await feeService.getStudentLedger(row.student._id);
    setLedgerLoading(false);
    if (res.ok && res.data) {
      setLedgerDetail(res.data);
    } else {
      setFeedback({ type: 'error', text: res.message });
    }
  };

  const refreshSelectedLedger = async (studentMongoId: string) => {
    const res = await feeService.getStudentLedger(studentMongoId);
    if (res.ok && res.data) {
      setLedgerDetail(res.data);
    }
  };

  const studentOptions = useMemo(
    () =>
      studentsList.map((s) => ({
        value: s._id,
        label: `${s.name} (${s.studentId})`,
        secondaryLabel:
          typeof s.classId === 'string'
            ? s.classId
            : `${s.classId?.name ?? ''} (${s.classId?.classCode ?? ''})`,
      })),
    [studentsList],
  );

  const handleRecordOffline = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!offlineTarget?.student?._id) return;
    setBusy(true);
    setFeedback(null);
    const res = await feeService.recordOfflinePayment({
      studentId: offlineTarget.student._id,
      amount: Number(offlineAmount),
      method: offlineMethod,
      referenceNo: offlineRef.trim() || `OFF-${Date.now().toString().slice(-6)}`,
      notes: offlineNotes.trim() || undefined,
    });
    setBusy(false);

    if (!res.ok) {
      setFeedback({ type: 'error', text: res.message });
      return;
    }

    setFeedback({
      type: 'success',
      text: `Offline payment of ${formatCurrency(Number(offlineAmount))} recorded for ${offlineTarget.student.name}.`,
    });
    setOfflineTarget(null);
    setOfflineRef('');
    setOfflineNotes('');
    await loadFeeAccounts();
  };

  const handleApplyDiscount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!discStudentId) {
      setFeedback({ type: 'error', text: 'Please select a student.' });
      return;
    }
    setBusy(true);
    setFeedback(null);
    const res = await feeService.applyDiscount({
      studentId: discStudentId,
      title: discTitle.trim(),
      type: discType,
      amount: Number(discAmount),
      authorizationCode: discAuthCode.trim(),
      reason: discReason.trim() || 'Approved financial concession',
    });
    setBusy(false);

    if (!res.ok) {
      setFeedback({ type: 'error', text: res.message });
      return;
    }

    setFeedback({
      type: 'success',
      text: `${discType} "${discTitle}" (${formatCurrency(Number(discAmount))}) applied cleanly.`,
    });
    setDiscountOpen(false);
    setDiscReason('');
    await refreshActiveTab();
  };

  const handleSaveStructure = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!structClassId) {
      setFeedback({ type: 'error', text: 'Please select a class.' });
      return;
    }
    setBusy(true);
    setFeedback(null);
    const cls = classesList.find((c) => c._id === structClassId);
    const res = await feeService.saveFeeStructure({
      name: structName.trim(),
      classId: structClassId,
      academicYear: cls?.academicYear || '2026-2027',
      components: [
        { name: 'Tuition Fee', amount: Number(structTuition) },
        { name: 'Lab & Materials', amount: Number(structLab) },
      ],
      dueDate: structDueDate,
      allowPartial: true,
      latePenaltyPerDay: 50,
    });
    setBusy(false);

    if (!res.ok) {
      setFeedback({ type: 'error', text: res.message });
      return;
    }

    setFeedback({
      type: 'success',
      text: `Fee structure "${res.data?.name ?? structName}" saved and synced with student ledgers.`,
    });
    setStructOpen(false);
    setStructName('');
    await loadStructures();
    await loadFeeAccounts();
  };

  const handleWaivePenalty = async (pen: ApiPenaltyItem) => {
    setBusy(true);
    const res = await feeService.waivePenalty(pen.feeId, pen.id);
    setBusy(false);
    setFeedback({ type: res.ok ? 'success' : 'error', text: res.message });
    if (res.ok) {
      await loadAdjustments();
      await loadFeeAccounts();
    }
  };

  const handleSaveInstallments = async () => {
    if (!instStudentMongoId) return;
    setBusy(true);
    const res = await feeService.assignInstallments({
      studentId: instStudentMongoId,
      dueDate: instDueDate,
      installmentFrequency: instFreq,
      installmentCount: instCount,
    });
    setBusy(false);
    setFeedback({
      type: res.ok ? 'success' : 'error',
      text: res.ok ? 'Installment schedule updated cleanly.' : res.message,
    });
    if (res.ok) {
      setInstStudentMongoId(null);
      if (selectedRow?.student?._id) {
        await refreshSelectedLedger(selectedRow.student._id);
      }
      await loadFeeAccounts();
    }
  };

  const accountColumns: TableColumn<ApiStudentFeeRow>[] = [
    {
      id: 'student',
      label: 'Student',
      render: (acc) => (
        <Box>
          <AppTypography variant="body2" fontWeight={600}>
            {acc.student?.name ?? 'Unknown Student'}
          </AppTypography>
          <AppTypography variant="caption" muted>
            {acc.student?.studentId ?? acc._id}
          </AppTypography>
        </Box>
      ),
    },
    {
      id: 'class',
      label: 'Class',
      render: (acc) => acc.classId?.name ?? '—',
    },
    {
      id: 'totalFee',
      label: 'Total Fee',
      render: (acc) => <AppTypography fontWeight={600}>{formatCurrency(acc.totalFee)}</AppTypography>,
    },
    {
      id: 'paid',
      label: 'Paid',
      render: (acc) => (
        <AppTypography color="success.main" bold>
          {formatCurrency(acc.paidAmount)}
        </AppTypography>
      ),
    },
    {
      id: 'pending',
      label: 'Pending',
      render: (acc) => (
        <AppTypography color={acc.pendingAmount > 0 ? 'error.main' : 'text.secondary'} bold>
          {formatCurrency(acc.pendingAmount)}
        </AppTypography>
      ),
    },
    { id: 'dueDate', label: 'Due Date', render: (acc) => toDateInput(acc.dueDate) },
    { id: 'status', label: 'Status', render: (acc) => <StatusChip label={acc.status} /> },
    {
      id: 'actions',
      label: 'Actions',
      align: 'right',
      render: (acc) => (
        <Stack direction="row" spacing={1} justifyContent="flex-end">
          <AppButton size="small" variant="outlined" onClick={() => openLedgerModal(acc)}>
            Details
          </AppButton>
          {acc.pendingAmount > 0 && (
            <AppButton
              size="small"
              variant="contained"
              startIcon={<PaymentsOutlinedIcon />}
              disabled={busy}
              onClick={() => {
                setOfflineTarget(acc);
                setOfflineAmount(acc.pendingAmount);
              }}
            >
              Record Offline
            </AppButton>
          )}
        </Stack>
      ),
    },
  ];

  const structureColumns: TableColumn<ApiFeeStructure>[] = [
    { id: 'id', label: 'ID', render: (fs) => fs.structureCode || fs._id },
    {
      id: 'name',
      label: 'Structure Name',
      render: (fs) => <AppTypography fontWeight={600}>{fs.name}</AppTypography>,
    },
    {
      id: 'class',
      label: 'Class',
      render: (fs) => (fs.classId ? `${fs.classId.name} (${fs.classId.classCode})` : '—'),
    },
    {
      id: 'components',
      label: 'Components',
      render: (fs) => (
        <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
          {fs.components.map((comp, idx) => (
            <Chip
              key={comp._id || `${comp.name}-${idx}`}
              label={`${comp.name}: ${formatCurrency(comp.amount)}`}
              size="small"
              variant="outlined"
            />
          ))}
        </Stack>
      ),
    },
    {
      id: 'total',
      label: 'Total',
      render: (fs) => <AppTypography bold>{formatCurrency(fs.totalAmount)}</AppTypography>,
    },
    { id: 'dueDate', label: 'Due Date', render: (fs) => toDateInput(fs.dueDate) },
    {
      id: 'penalty',
      label: 'Penalty/Day',
      render: (fs) => formatCurrency(fs.latePenaltyPerDay),
    },
  ];

  const discountColumns: TableColumn<ApiDiscountItem>[] = [
    { id: 'studentId', label: 'Student', render: (d) => `${d.studentId}${d.studentName ? ` — ${d.studentName}` : ''}` },
    { id: 'title', label: 'Title', render: (d) => d.title },
    { id: 'type', label: 'Type', render: (d) => d.type },
    {
      id: 'amount',
      label: 'Amount',
      render: (d) => (
        <AppTypography color="success.main" bold>
          -{formatCurrency(d.amount)}
        </AppTypography>
      ),
    },
    {
      id: 'auth',
      label: 'Authorization Code',
      render: (d) => <Chip label={d.authorizationCode} size="small" color="primary" variant="outlined" />,
    },
    { id: 'date', label: 'Applied Date', render: (d) => toDateInput(d.appliedAt) },
  ];

  const penaltyColumns: TableColumn<ApiPenaltyItem>[] = [
    { id: 'studentId', label: 'Student', render: (p) => `${p.studentId}${p.studentName ? ` — ${p.studentName}` : ''}` },
    { id: 'reason', label: 'Reason', render: (p) => p.reason },
    {
      id: 'amount',
      label: 'Amount',
      render: (p) => <AppTypography bold>{formatCurrency(p.amount)}</AppTypography>,
    },
    { id: 'date', label: 'Applied Date', render: (p) => toDateInput(p.appliedAt) },
    {
      id: 'status',
      label: 'Status',
      render: (p) => <StatusChip label={p.waived ? 'Inactive' : 'Active'} />,
    },
    {
      id: 'action',
      label: 'Action',
      align: 'right',
      render: (p) =>
        !p.waived ? (
          <AppButton size="small" variant="outlined" disabled={busy} onClick={() => handleWaivePenalty(p)}>
            Waive Penalty
          </AppButton>
        ) : null,
    },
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
          <AppTypography variant="h5">Fee Management &amp; Student Ledger</AppTypography>
          <AppTypography variant="body2" muted>
            Configure class fee structures, track partial/unpaid balances, record offline payments, and manage scholarships or penalties.
          </AppTypography>
        </Box>
        <Stack direction="row" spacing={1.5}>
          <AppButton variant="outlined" startIcon={<RefreshIcon />} onClick={refreshActiveTab}>
            Refresh
          </AppButton>
          <AppButton
            variant="outlined"
            startIcon={<LocalOfferOutlinedIcon />}
            onClick={() => setDiscountOpen(true)}
            disabled={studentsList.length === 0}
          >
            Apply Discount
          </AppButton>
          <AppButton variant="contained" onClick={() => setStructOpen(true)} disabled={classesList.length === 0}>
            New Fee Structure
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
          <AppTabs
            value={tab}
            onChange={setTab}
            sx={{ mb: 2.5 }}
            tabs={[
              { label: 'Student-wise Fee Details', value: 'student-wise' },
              { label: 'Class Fee Structures', value: 'structures' },
              { label: 'Discounts & Late Penalties', value: 'discounts-penalties' },
            ]}
          />

          {tab === 'student-wise' && (
            <>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mb: 2.5 }}>
                <AppTextField
                  size="small"
                  fullWidth={false}
                  placeholder="Search Student Name or ID..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  sx={{ minWidth: 260 }}
                />
                <AppSelect
                  size="small"
                  fullWidth={false}
                  label="Status"
                  value={statusFilter}
                  onChange={(val) => {
                    setStatusFilter(val);
                    setPage(1);
                  }}
                  options={[
                    { label: 'All', value: 'All' },
                    { label: 'Paid', value: 'Paid' },
                    { label: 'Partial', value: 'Partial' },
                    { label: 'Unpaid', value: 'Unpaid' },
                  ]}
                  sx={{ minWidth: 160 }}
                />
              </Stack>

              {feeLoading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', py: 5 }}>
                  <CircularProgress size={28} />
                </Box>
              ) : (
                <AppTable
                  columns={accountColumns}
                  rows={feeRows}
                  rowKey={(acc) => acc._id}
                  emptyMessage="No student fee accounts match your filters."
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
            </>
          )}

          {tab === 'structures' &&
            (structLoading ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', py: 5 }}>
                <CircularProgress size={28} />
              </Box>
            ) : (
              <AppTable
                columns={structureColumns}
                rows={structures}
                rowKey={(fs) => fs._id}
                emptyMessage="No fee structures configured."
                pagination={{
                  page: structPage,
                  limit: structLimit,
                  total: structTotal,
                  onPageChange: setStructPage,
                  onRowsPerPageChange: (nextLimit) => {
                    setStructLimit(nextLimit);
                    setStructPage(1);
                  },
                }}
              />
            ))}

          {tab === 'discounts-penalties' &&
            (adjLoading ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', py: 5 }}>
                <CircularProgress size={28} />
              </Box>
            ) : (
              <Stack spacing={3}>
                <Box>
                  <AppTypography variant="subtitle1" gutterBottom>
                    Authorized Discounts &amp; Scholarships
                  </AppTypography>
                  <AppTable
                    columns={discountColumns}
                    rows={discounts}
                    rowKey={(d) => d.id}
                    emptyMessage="No discounts applied yet."
                  />
                </Box>

                <Divider />

                <Box>
                  <AppTypography variant="subtitle1" gutterBottom>
                    Late Payment Penalties
                  </AppTypography>
                  <AppTable
                    columns={penaltyColumns}
                    rows={penalties}
                    rowKey={(p) => p.id}
                    emptyMessage="No late penalties recorded."
                  />
                </Box>
              </Stack>
            ))}
        </CardContent>
      </Card>

      <AppDialog
        open={Boolean(selectedRow)}
        onClose={() => setSelectedRow(null)}
        maxWidth="md"
        title={`Student Fee Ledger — ${selectedRow?.student?.name ?? ''} (${selectedRow?.student?.studentId ?? ''})`}
        actions={<AppButton onClick={() => setSelectedRow(null)}>Close</AppButton>}
      >
        {ledgerLoading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
            <CircularProgress size={28} />
          </Box>
        ) : (
          ledgerDetail &&
          ledgerDetail.feeAccount && (
            <Stack spacing={2.5} sx={{ mt: 0.5 }}>
              <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap>
                <Chip label={`Assigned: ${formatCurrency(ledgerDetail.feeAccount.totalFee)}`} />
                <Chip label={`Paid: ${formatCurrency(ledgerDetail.feeAccount.paidAmount)}`} color="success" />
                <Chip label={`Pending: ${formatCurrency(ledgerDetail.feeAccount.pendingAmount)}`} color="warning" />
                <Chip label={`Due: ${toDateInput(ledgerDetail.feeAccount.dueDate)}`} />
              </Stack>

              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                <AppButton
                  size="small"
                  variant="outlined"
                  startIcon={<CalendarTodayOutlinedIcon />}
                  disabled={busy}
                  onClick={() => {
                    setInstStudentMongoId(ledgerDetail.student._id);
                    setInstDueDate(toDateInput(ledgerDetail.feeAccount?.dueDate));
                  }}
                >
                  Configure Installments
                </AppButton>
                <AppButton
                  size="small"
                  variant="outlined"
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    const r = await studentService.generateInvoice(ledgerDetail.student._id);
                    setBusy(false);
                    setFeedback({
                      type: r.ok ? 'success' : 'error',
                      text: r.ok
                        ? `Invoice ${r.data?.invoiceNumber ?? ''} generated.`
                        : r.message,
                    });
                    if (r.ok) await refreshSelectedLedger(ledgerDetail.student._id);
                  }}
                >
                  Generate Invoice
                </AppButton>
                <AppButton
                  size="small"
                  variant="outlined"
                  color="warning"
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    const r = await feeService.applyLatePenalty({
                      studentId: ledgerDetail.student._id,
                      amount: 250,
                      reason: 'Admin manual late fee',
                    });
                    setBusy(false);
                    setFeedback({
                      type: r.ok ? 'success' : 'error',
                      text: r.ok ? 'Applied INR 250 late penalty.' : r.message,
                    });
                    if (r.ok) {
                      await refreshSelectedLedger(ledgerDetail.student._id);
                      await loadFeeAccounts();
                    }
                  }}
                >
                  Add ₹250 Late Penalty
                </AppButton>
                <AppButton
                  size="small"
                  variant="contained"
                  color="secondary"
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    const r = await feeService.sendReminder({
                      studentId: ledgerDetail.student._id,
                      channel: 'Email & SMS',
                      subject: 'Fee Payment Reminder',
                      message: `Pending balance of ${formatCurrency(ledgerDetail.feeAccount!.pendingAmount)} due on ${toDateInput(ledgerDetail.feeAccount!.dueDate)}.`,
                    });
                    setBusy(false);
                    setFeedback({ type: r.ok ? 'success' : 'error', text: r.message });
                    if (r.ok) await refreshSelectedLedger(ledgerDetail.student._id);
                  }}
                >
                  Send Reminder
                </AppButton>
              </Stack>

              {ledgerDetail.feeAccount.installments.length > 0 && (
                <Box>
                  <AppTypography variant="subtitle2" gutterBottom>
                    Installment Plan ({ledgerDetail.feeAccount.installmentFrequency})
                  </AppTypography>
                  <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                    {ledgerDetail.feeAccount.installments.map((it, idx) => (
                      <Chip
                        key={it._id || `${it.label}-${idx}`}
                        label={`${it.label}: ${formatCurrency(it.amount)} (${toDateInput(it.dueDate)}) - ${it.status}`}
                        size="small"
                        color={it.status === 'Paid' ? 'success' : 'default'}
                      />
                    ))}
                  </Stack>
                </Box>
              )}

              <Divider />
              <AppTypography variant="subtitle2">
                Payment Transactions ({ledgerDetail.payments.length})
              </AppTypography>
              {ledgerDetail.payments.length === 0 ? (
                <AppTypography variant="caption" muted>
                  No payments recorded yet.
                </AppTypography>
              ) : (
                ledgerDetail.payments.map((t) => (
                  <AppTypography key={t._id} variant="body2">
                    • {toDateInput(t.paidAt)} — <strong>{formatCurrency(t.amount)}</strong> via {t.method} ({t.referenceNo})
                  </AppTypography>
                ))
              )}

              <AppTypography variant="subtitle2">
                Invoices ({ledgerDetail.invoices.length}) &amp; Payment Links ({ledgerDetail.paymentLinks.length})
              </AppTypography>
              {ledgerDetail.invoices.map((inv) => (
                <AppTypography key={inv._id} variant="body2">
                  • Invoice {inv.invoiceNumber}: {formatCurrency(inv.totalAmount)} — {inv.status}
                </AppTypography>
              ))}
              {ledgerDetail.paymentLinks.map((pl) => (
                <AppTypography key={pl._id} variant="body2">
                  • Payment Link {pl.linkCode}: {formatCurrency(pl.amount)} — {pl.status}
                </AppTypography>
              ))}

              <AppTypography variant="subtitle2">
                Reminders Sent ({ledgerDetail.notifications.length})
              </AppTypography>
              {ledgerDetail.notifications.map((n) => (
                <AppTypography key={n._id} variant="caption" display="block" muted>
                  [{toDateInput(n.sentAt)}] ({n.channel}) {n.subject}
                </AppTypography>
              ))}
            </Stack>
          )
        )}
      </AppDialog>

      <AppDialog
        open={Boolean(offlineTarget)}
        onClose={() => !busy && setOfflineTarget(null)}
        title="Record Offline Payment"
        onSubmit={handleRecordOffline}
        submitLabel={busy ? 'Recording...' : 'Record Payment'}
      >
        <Stack spacing={2} sx={{ mt: 0.5 }}>
          <AppTextField
            label="Amount (INR)"
            type="number"
            value={offlineAmount}
            onChange={(e) => setOfflineAmount(Number(e.target.value))}
            required
          />
          <AppSelect
            label="Payment Mode"
            value={offlineMethod}
            onChange={setOfflineMethod}
            options={[
              { label: 'Cash', value: 'Cash' },
              { label: 'UPI Offline', value: 'UPI Offline' },
              { label: 'Bank Transfer (NEFT/IMPS)', value: 'Bank Transfer' },
              { label: 'Cheque', value: 'Cheque' },
            ]}
          />
          <AppTextField
            label="Reference / Cheque / Receipt No."
            value={offlineRef}
            onChange={(e) => setOfflineRef(e.target.value)}
            required
          />
          <AppTextField
            label="Remarks"
            value={offlineNotes}
            onChange={(e) => setOfflineNotes(e.target.value)}
          />
        </Stack>
      </AppDialog>

      <AppDialog
        open={discountOpen}
        onClose={() => !busy && setDiscountOpen(false)}
        title="Apply Authorized Discount / Scholarship"
        onSubmit={handleApplyDiscount}
        submitLabel={busy ? 'Applying...' : 'Apply Discount'}
      >
        <Stack spacing={2} sx={{ mt: 0.5 }}>
          <AppAutocomplete
            label="Student"
            placeholder="Search student by name or ID..."
            options={studentOptions}
            value={discStudentId}
            onChange={setDiscStudentId}
            required
          />
          <AppTextField
            label="Title"
            value={discTitle}
            onChange={(e) => setDiscTitle(e.target.value)}
            required
          />
          <AppSelect
            label="Type"
            value={discType}
            onChange={setDiscType}
            options={[
              { label: 'Scholarship', value: 'Scholarship' },
              { label: 'Concession', value: 'Concession' },
              { label: 'Sibling Discount', value: 'Sibling Discount' },
            ]}
          />
          <AppTextField
            label="Amount (INR)"
            type="number"
            value={discAmount}
            onChange={(e) => setDiscAmount(Number(e.target.value))}
            required
          />
          <AppTextField
            label="Authorization Code"
            value={discAuthCode}
            onChange={(e) => setDiscAuthCode(e.target.value)}
            required
          />
          <AppTextField
            label="Reason"
            value={discReason}
            onChange={(e) => setDiscReason(e.target.value)}
          />
        </Stack>
      </AppDialog>

      <AppDialog
        open={Boolean(instStudentMongoId)}
        onClose={() => !busy && setInstStudentMongoId(null)}
        title="Configure Installment Plan"
        actions={
          <>
            <AppButton onClick={() => setInstStudentMongoId(null)} color="inherit" disabled={busy}>
              Cancel
            </AppButton>
            <AppButton variant="contained" disabled={busy} onClick={handleSaveInstallments}>
              {busy ? 'Saving...' : 'Save Plan'}
            </AppButton>
          </>
        }
      >
        <Stack spacing={2} sx={{ mt: 0.5 }}>
          <AppSelect
            label="Frequency"
            value={instFreq}
            onChange={setInstFreq}
            options={[
              { label: 'Monthly', value: 'Monthly' },
              { label: 'Quarterly', value: 'Quarterly' },
              { label: 'Custom', value: 'Custom' },
            ]}
          />
          <AppTextField
            label="Number of Installments"
            type="number"
            slotProps={{ htmlInput: { min: 2, max: 12 } }}
            value={instCount}
            onChange={(e) => setInstCount(Number(e.target.value))}
          />
          <AppDatePicker
            label="First Due Date"
            value={instDueDate}
            onChange={setInstDueDate}
            required
          />
        </Stack>
      </AppDialog>

      <AppDialog
        open={structOpen}
        onClose={() => !busy && setStructOpen(false)}
        title="Create Class Fee Structure"
        onSubmit={handleSaveStructure}
        submitLabel={busy ? 'Saving...' : 'Save Structure'}
      >
        <Stack spacing={2} sx={{ mt: 0.5 }}>
          <AppTextField
            label="Structure Name"
            value={structName}
            onChange={(e) => setStructName(e.target.value)}
            required
          />
          <AppSelect
            label="Class"
            value={structClassId}
            onChange={setStructClassId}
            options={classesList.map((c) => ({ label: `${c.name} (${c.classCode})`, value: c._id }))}
          />
          <AppTextField
            label="Tuition Component (INR)"
            type="number"
            value={structTuition}
            onChange={(e) => setStructTuition(Number(e.target.value))}
            required
          />
          <AppTextField
            label="Lab / Material Component (INR)"
            type="number"
            value={structLab}
            onChange={(e) => setStructLab(Number(e.target.value))}
            required
          />
          <AppDatePicker
            label="Due Date"
            value={structDueDate}
            onChange={setStructDueDate}
            required
          />
        </Stack>
      </AppDialog>
    </Box>
  );
};
