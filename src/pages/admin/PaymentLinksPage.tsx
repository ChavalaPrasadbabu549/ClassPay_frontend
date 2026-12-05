import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Card,
  CardContent,
  Checkbox,
  Chip,
  CircularProgress,
  FormControlLabel,
  Link,
  Stack,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import ApiIcon from '@mui/icons-material/Api';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import RefreshIcon from '@mui/icons-material/Refresh';
import {
  AppButton,
  AppDatePicker,
  AppDialog,
  AppMultiAutocomplete,
  AppSelect,
  AppTable,
  AppTextField,
  AppTypography,
  StatusChip,
  TableColumn,
} from '../../components';
import { ApiStudentFeeRow, feeService } from '../../services/feeService';
import { ApiPaymentLinkRow, paymentLinkService } from '../../services/paymentLinkService';
import { PaymentLinkStatus } from '../../types';
import { formatCurrency, formatDateDisplay } from '../../utils/formatters';

function getDefaultExpiryDate(): string {
  return new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

export const PaymentLinksPage: React.FC = () => {
  const [paymentLinks, setPaymentLinks] = useState<ApiPaymentLinkRow[]>([]);
  const [feeAccounts, setFeeAccounts] = useState<ApiStudentFeeRow[]>([]);
  const [loading, setLoading] = useState(true);

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | PaymentLinkStatus>('All');

  const [open, setOpen] = useState(false);
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [usePendingBalance, setUsePendingBalance] = useState(true);
  const [amount, setAmount] = useState(5000);
  const [expiresAt, setExpiresAt] = useState(getDefaultExpiryDate);
  const [description, setDescription] = useState('Term Pending Fee Installment');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const loadLinks = useCallback(async () => {
    setLoading(true);
    const res = await paymentLinkService.getPaymentLinks({
      page,
      limit,
      search: search.trim() || undefined,
      status: statusFilter,
    });
    if (res.ok && res.data) {
      setPaymentLinks(res.data);
      setTotal(res.pagination?.total ?? res.data.length);
    } else {
      setFeedback({ type: 'error', text: res.message });
    }
    setLoading(false);
  }, [page, limit, search, statusFilter]);

  const loadStudentsWithFees = useCallback(async () => {
    const res = await feeService.getFeeAccounts({ limit: 200 });
    if (res.ok && res.data) {
      setFeeAccounts(res.data);
    }
  }, []);

  useEffect(() => {
    loadLinks();
  }, [loadLinks]);

  useEffect(() => {
    loadStudentsWithFees();
  }, [loadStudentsWithFees]);

  const studentOptions = useMemo(
    () =>
      feeAccounts
        .filter((acc) => acc.student)
        .map((acc) => ({
          value: acc.student!._id,
          label: `${acc.student!.name} (${acc.student!.studentId})`,
          secondaryLabel: `${acc.classId?.name ?? ''} • Pending: ${formatCurrency(acc.pendingAmount)}`,
        })),
    [feeAccounts],
  );

  const pendingStudentIds = useMemo(
    () =>
      feeAccounts
        .filter((acc) => acc.student && acc.pendingAmount > 0)
        .map((acc) => acc.student!._id),
    [feeAccounts],
  );

  const handleStudentSelectionChange = (ids: string[]) => {
    setSelectedStudentIds(ids);
    if (ids.length === 1) {
      const matched = feeAccounts.find((f) => f.student?._id === ids[0]);
      if (matched && matched.pendingAmount > 0) {
        setAmount(matched.pendingAmount);
      }
    }
  };

  const handleOpenCreate = () => {
    setFeedback(null);
    if (selectedStudentIds.length === 0 && pendingStudentIds.length > 0) {
      setSelectedStudentIds([pendingStudentIds[0]]);
      const firstAcc = feeAccounts.find((f) => f.student?._id === pendingStudentIds[0]);
      if (firstAcc && firstAcc.pendingAmount > 0) setAmount(firstAcc.pendingAmount);
    }
    setOpen(true);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedStudentIds.length === 0) return;

    setSubmitting(true);
    setFeedback(null);

    if (selectedStudentIds.length === 1 && !usePendingBalance) {
      const res = await paymentLinkService.createPaymentLink({
        studentId: selectedStudentIds[0],
        amount: Number(amount),
        expiresAt,
        description: description.trim(),
      });
      setSubmitting(false);
      if (!res.ok) {
        setFeedback({ type: 'error', text: res.message });
        return;
      }
      setFeedback({
        type: 'success',
        text: `Payment link ${res.data?.linkCode ?? ''} created via Razorpay API.`,
      });
      setOpen(false);
      setSelectedStudentIds([]);
      await loadLinks();
      return;
    }

    const res = await paymentLinkService.createBulkPaymentLinks({
      studentIds: selectedStudentIds,
      usePendingAmount: usePendingBalance,
      ...(usePendingBalance ? {} : { amount: Number(amount) }),
      expiresAt,
      description: description.trim(),
    });
    setSubmitting(false);

    if (!res.ok) {
      setFeedback({ type: 'error', text: res.message });
      return;
    }

    const firstFailure = res.data?.failed?.[0];
    setFeedback({
      type: res.data?.failed?.length ? 'error' : 'success',
      text: firstFailure
        ? `${res.message} (${firstFailure.studentId}: ${firstFailure.reason})`
        : res.message,
    });
    setOpen(false);
    setSelectedStudentIds([]);
    await loadLinks();
  };

  const linkColumns: TableColumn<ApiPaymentLinkRow>[] = [
    { id: 'id', label: 'Link ID', render: (lnk) => <AppTypography bold>{lnk.linkCode}</AppTypography> },
    {
      id: 'student',
      label: 'Student',
      render: (lnk) => (
        <Box>
          <AppTypography variant="body2" fontWeight={600}>
            {lnk.student?.name ?? 'Unknown Student'}
          </AppTypography>
          <AppTypography variant="caption" muted>
            {lnk.student?.studentId ?? '—'}
          </AppTypography>
        </Box>
      ),
    },
    {
      id: 'class',
      label: 'Class',
      render: (lnk) => lnk.classId?.name ?? '—',
    },
    {
      id: 'amount',
      label: 'Amount',
      align: 'right',
      render: (lnk) => <AppTypography bold>{formatCurrency(lnk.amount)}</AppTypography>,
    },
    {
      id: 'gateway',
      label: 'Gateway Reference & Payment URL',
      render: (lnk) => (
        <Stack spacing={0.4}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8 }}>
            <Chip label={lnk.gatewayProvider} size="small" variant="outlined" color="primary" />
            <code>{lnk.gatewayLinkId}</code>
          </Box>
          <Link
            href={lnk.gatewayShortUrl}
            target="_blank"
            rel="noopener noreferrer"
            underline="hover"
            sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.4, fontSize: 12 }}
          >
            {lnk.gatewayShortUrl}
            <OpenInNewIcon sx={{ fontSize: 13 }} />
          </Link>
        </Stack>
      ),
    },
    {
      id: 'dates',
      label: 'Created / Expires',
      render: (lnk) => (
        <Box>
          <AppTypography variant="caption" display="block">
            Created: {formatDateDisplay(lnk.createdAt?.slice(0, 10))}
          </AppTypography>
          <AppTypography variant="caption" muted>
            Expires: {formatDateDisplay(lnk.expiresAt?.slice(0, 10))}
          </AppTypography>
        </Box>
      ),
    },
    { id: 'status', label: 'Link Status', render: (lnk) => <StatusChip label={lnk.status} /> },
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
          <AppTypography variant="h5">Payment Link Management</AppTypography>
          <AppTypography variant="body2" muted>
            Raise Razorpay payment links for an individual student or multiple selected students at once.
          </AppTypography>
        </Box>
        <Stack direction="row" spacing={1.5}>
          <AppButton variant="outlined" startIcon={<RefreshIcon />} onClick={loadLinks} disabled={loading}>
            Refresh
          </AppButton>
          <AppButton
            variant="contained"
            startIcon={<AddIcon />}
            onClick={handleOpenCreate}
            disabled={studentOptions.length === 0}
          >
            Generate Payment Link
          </AppButton>
        </Stack>
      </Stack>

      <Alert severity="info" icon={<ApiIcon />} sx={{ mb: 3 }}>
        <strong>Payment Gateway API Compliance:</strong> Payment links are generated exclusively via the backend
        Razorpay integration (<code>POST /api/v1/payment-links</code> &amp; <code>/bulk</code>).
      </Alert>

      {feedback && (
        <Alert severity={feedback.type} sx={{ mb: 2 }} onClose={() => setFeedback(null)}>
          {feedback.text}
        </Alert>
      )}

      <Card>
        <CardContent sx={{ p: 2.5 }}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mb: 2.5 }}>
            <AppTextField
              size="small"
              fullWidth={false}
              placeholder="Search link code, student, or Razorpay ID..."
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
              label="Status"
              value={statusFilter}
              onChange={(val) => {
                setStatusFilter(val);
                setPage(1);
              }}
              options={[
                { label: 'All Status', value: 'All' },
                { label: 'Pending', value: 'Pending' },
                { label: 'Paid', value: 'Paid' },
                { label: 'Expired', value: 'Expired' },
              ]}
              sx={{ minWidth: 160 }}
            />
          </Stack>

          {loading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 5 }}>
              <CircularProgress size={28} />
            </Box>
          ) : (
            <AppTable
              size="medium"
              columns={linkColumns}
              rows={paymentLinks}
              rowKey={(lnk) => lnk._id}
              emptyMessage="No payment links generated yet."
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
        open={open}
        onClose={() => !submitting && setOpen(false)}
        maxWidth="sm"
        title="Raise Gateway Payment Link(s)"
        onSubmit={handleCreate}
        submitLabel={
          submitting
            ? 'Calling Razorpay API...'
            : selectedStudentIds.length > 1
              ? `Generate ${selectedStudentIds.length} Links via API`
              : 'Generate via API'
        }
        submitDisabled={selectedStudentIds.length === 0 || (!usePendingBalance && Number(amount) < 1)}
        loading={submitting}
      >
        <Stack spacing={2} sx={{ mt: 0.5 }}>
          <Box>
            <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
              <AppTypography variant="caption" muted>
                Select 1 student or multiple students ({selectedStudentIds.length} selected)
              </AppTypography>
              <Stack direction="row" spacing={1}>
                <AppButton
                  size="small"
                  onClick={() => setSelectedStudentIds(pendingStudentIds)}
                  disabled={pendingStudentIds.length === 0}
                >
                  Select All Pending ({pendingStudentIds.length})
                </AppButton>
                {selectedStudentIds.length > 0 && (
                  <AppButton size="small" color="inherit" onClick={() => setSelectedStudentIds([])}>
                    Clear
                  </AppButton>
                )}
              </Stack>
            </Stack>

            <AppMultiAutocomplete
              label="Select Student(s)"
              placeholder="Search and select one or more students..."
              options={studentOptions}
              value={selectedStudentIds}
              onChange={handleStudentSelectionChange}
            />
          </Box>

          <FormControlLabel
            control={
              <Checkbox
                checked={usePendingBalance}
                onChange={(e) => setUsePendingBalance(e.target.checked)}
              />
            }
            label="Use each selected student's pending fee balance"
          />

          {!usePendingBalance && (
            <AppTextField
              label="Fixed Amount per Student (INR)"
              type="number"
              value={amount}
              onChange={(e) => setAmount(Number(e.target.value))}
              required
            />
          )}

          <AppTextField
            label="Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            required
          />
          <AppDatePicker label="Expiry Date" value={expiresAt} onChange={setExpiresAt} required />
        </Stack>
      </AppDialog>
    </Box>
  );
};
