import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Box, Card, CardContent, CircularProgress, Stack } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DownloadIcon from '@mui/icons-material/Download';
import RefreshIcon from '@mui/icons-material/Refresh';
import {
  AppButton,
  AppMultiAutocomplete,
  AppSelect,
  AppTable,
  AppTabs,
  AppTextField,
  AppTypography,
  StatusChip,
  TableColumn,
} from '../../components';
import { ApiInvoiceRow, ApiReceiptRow, invoiceService } from '../../services/invoiceService';
import { ApiStudent, studentService } from '../../services/studentService';
import { ClassRecord, FeeStatus, InvoiceRecord, ReceiptRecord, StudentRecord } from '../../types';
import { downloadInvoicePdf, downloadReceiptPdf } from '../../utils/exporters';
import { formatCurrency, formatDateDisplay } from '../../utils/formatters';

function buildPdfStudent(
  stu: { studentId: string; name: string; email?: string; mobile?: string } | null,
  clsCode: string,
): StudentRecord | undefined {
  if (!stu) return undefined;
  return {
    id: stu.studentId,
    name: stu.name,
    email: stu.email || '-',
    mobile: stu.mobile || '-',
    parentName: '',
    parentMobile: '',
    address: '',
    classId: clsCode,
    admissionDate: '',
    status: 'Active',
    passwordHash: '',
  };
}

function buildPdfClass(
  cls: { _id: string; classCode: string; name: string; academicYear?: string; feeAmount?: number } | null,
): ClassRecord | undefined {
  if (!cls) return undefined;
  return {
    id: cls.classCode || cls._id,
    name: cls.name,
    description: '',
    academicYear: cls.academicYear || '2026-2027',
    feeAmount: cls.feeAmount ?? 0,
    startDate: '',
    endDate: '',
    assignedAdminId: null,
    status: 'Active',
  };
}

export const InvoicesReceiptsPage: React.FC = () => {
  const [tab, setTab] = useState<'invoices' | 'receipts'>('invoices');

  const [students, setStudents] = useState<ApiStudent[]>([]);
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);

  const [invoices, setInvoices] = useState<ApiInvoiceRow[]>([]);
  const [invLoading, setInvLoading] = useState(true);
  const [invPage, setInvPage] = useState(1);
  const [invLimit, setInvLimit] = useState(10);
  const [invTotal, setInvTotal] = useState(0);
  const [invSearch, setInvSearch] = useState('');
  const [invStatus, setInvStatus] = useState<'All' | FeeStatus>('All');

  const [receipts, setReceipts] = useState<ApiReceiptRow[]>([]);
  const [rcptLoading, setRcptLoading] = useState(true);
  const [rcptPage, setRcptPage] = useState(1);
  const [rcptLimit, setRcptLimit] = useState(10);
  const [rcptTotal, setRcptTotal] = useState(0);
  const [rcptSearch, setRcptSearch] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadStudents = useCallback(async () => {
    const res = await studentService.getStudents({ limit: 200 });
    if (res.ok && res.data) {
      setStudents(res.data);
    }
  }, []);

  const loadInvoices = useCallback(async () => {
    setInvLoading(true);
    const res = await invoiceService.getInvoices({
      page: invPage,
      limit: invLimit,
      search: invSearch.trim() || undefined,
      status: invStatus,
    });
    if (res.ok && res.data) {
      setInvoices(res.data);
      setInvTotal(res.pagination?.total ?? res.data.length);
    } else {
      setFeedback({ type: 'error', text: res.message });
    }
    setInvLoading(false);
  }, [invPage, invLimit, invSearch, invStatus]);

  const loadReceipts = useCallback(async () => {
    setRcptLoading(true);
    const res = await invoiceService.getReceipts({
      page: rcptPage,
      limit: rcptLimit,
      search: rcptSearch.trim() || undefined,
    });
    if (res.ok && res.data) {
      setReceipts(res.data);
      setRcptTotal(res.pagination?.total ?? res.data.length);
    } else {
      setFeedback({ type: 'error', text: res.message });
    }
    setRcptLoading(false);
  }, [rcptPage, rcptLimit, rcptSearch]);

  useEffect(() => {
    loadStudents();
  }, [loadStudents]);

  useEffect(() => {
    loadInvoices();
  }, [loadInvoices]);

  useEffect(() => {
    loadReceipts();
  }, [loadReceipts]);

  const studentOptions = useMemo(
    () =>
      students.map((s) => ({
        value: s._id,
        label: `${s.name} (${s.studentId})`,
        secondaryLabel:
          typeof s.classId === 'string' ? s.classId : `${s.classId?.name ?? ''} (${s.classId?.classCode ?? ''})`,
      })),
    [students],
  );

  const handleGenerateInvoices = async () => {
    if (selectedStudentIds.length === 0) return;
    setSubmitting(true);
    setFeedback(null);

    if (selectedStudentIds.length === 1) {
      const res = await invoiceService.generateInvoice(selectedStudentIds[0]);
      setSubmitting(false);
      if (!res.ok) {
        setFeedback({ type: 'error', text: res.message });
        return;
      }
      setFeedback({
        type: 'success',
        text: `Invoice ${res.data?.invoiceNumber ?? ''} generated for ${res.data?.student?.name ?? 'student'}.`,
      });
      setSelectedStudentIds([]);
      await loadInvoices();
      return;
    }

    const res = await invoiceService.generateBulkInvoices(selectedStudentIds);
    setSubmitting(false);
    if (!res.ok) {
      setFeedback({ type: 'error', text: res.message });
      return;
    }

    const firstFailure = res.data?.failed?.[0];
    setFeedback({
      type: res.data?.failed?.length ? 'error' : 'success',
      text: firstFailure ? `${res.message} (${firstFailure.studentId}: ${firstFailure.reason})` : res.message,
    });
    setSelectedStudentIds([]);
    await loadInvoices();
  };

  const invoiceColumns: TableColumn<ApiInvoiceRow>[] = [
    {
      id: 'id',
      label: 'Invoice ID',
      render: (inv) => <AppTypography bold>{inv.invoiceNumber}</AppTypography>,
    },
    {
      id: 'student',
      label: 'Student',
      render: (inv) => (
        <Box>
          <AppTypography variant="body2" fontWeight={600}>
            {inv.student?.name ?? 'Unknown Student'}
          </AppTypography>
          <AppTypography variant="caption" muted>
            {inv.student?.studentId ?? ''} • {inv.classId?.name ?? '—'}
          </AppTypography>
        </Box>
      ),
    },
    {
      id: 'dates',
      label: 'Issued / Due Date',
      render: (inv) => (
        <Box>
          <AppTypography variant="caption" display="block">
            Issued: {formatDateDisplay(inv.issuedDate?.slice(0, 10))}
          </AppTypography>
          <AppTypography variant="caption" muted>
            Due: {formatDateDisplay(inv.dueDate?.slice(0, 10))}
          </AppTypography>
        </Box>
      ),
    },
    {
      id: 'total',
      label: 'Total',
      align: 'right',
      render: (inv) => <AppTypography fontWeight={600}>{formatCurrency(inv.totalAmount)}</AppTypography>,
    },
    {
      id: 'paid',
      label: 'Paid',
      align: 'right',
      render: (inv) => <AppTypography color="success.main">{formatCurrency(inv.paidAmount)}</AppTypography>,
    },
    {
      id: 'balance',
      label: 'Balance',
      align: 'right',
      render: (inv) => (
        <AppTypography color="warning.main" fontWeight={600}>
          {formatCurrency(Math.max(0, inv.totalAmount - inv.paidAmount))}
        </AppTypography>
      ),
    },
    { id: 'status', label: 'Status', render: (inv) => <StatusChip label={inv.status} /> },
    {
      id: 'pdf',
      label: 'PDF',
      align: 'right',
      render: (inv) => {
        const clsCode = inv.classId?.classCode || '';
        const pdfInv: InvoiceRecord = {
          id: inv.invoiceNumber,
          studentId: inv.student?.studentId || '',
          classId: clsCode,
          amount: inv.totalAmount,
          paidAmount: inv.paidAmount,
          issuedDate: inv.issuedDate?.slice(0, 10) || '',
          dueDate: inv.dueDate?.slice(0, 10) || '',
          status: inv.status,
          items: (inv.items || []).map((i) => ({ label: i.label, amount: i.amount })),
        };
        return (
          <AppButton
            size="small"
            startIcon={<DownloadIcon />}
            onClick={() => downloadInvoicePdf(pdfInv, buildPdfStudent(inv.student, clsCode), buildPdfClass(inv.classId))}
          >
            PDF
          </AppButton>
        );
      },
    },
  ];

  const receiptColumns: TableColumn<ApiReceiptRow>[] = [
    {
      id: 'id',
      label: 'Receipt ID',
      render: (rcpt) => <AppTypography bold>{rcpt.receiptNumber || rcpt.transactionCode}</AppTypography>,
    },
    { id: 'txnId', label: 'Transaction ID', render: (rcpt) => rcpt.transactionCode },
    {
      id: 'student',
      label: 'Student',
      render: (rcpt) => (
        <Box>
          <AppTypography variant="body2" fontWeight={600}>
            {rcpt.student?.name ?? 'Unknown Student'}
          </AppTypography>
          <AppTypography variant="caption" muted>
            {rcpt.student?.studentId ?? ''}
          </AppTypography>
        </Box>
      ),
    },
    { id: 'method', label: 'Method', render: (rcpt) => rcpt.method },
    { id: 'ref', label: 'Reference', render: (rcpt) => <code>{rcpt.referenceNo}</code> },
    { id: 'date', label: 'Issued Date', render: (rcpt) => formatDateDisplay(rcpt.paidAt?.slice(0, 10)) },
    {
      id: 'amount',
      label: 'Amount',
      align: 'right',
      render: (rcpt) => (
        <AppTypography bold color="success.main">
          {formatCurrency(rcpt.amount)}
        </AppTypography>
      ),
    },
    {
      id: 'download',
      label: 'Download',
      align: 'right',
      render: (rcpt) => {
        const clsCode = rcpt.classId?.classCode || '';
        const pdfRcpt: ReceiptRecord = {
          id: rcpt.receiptNumber || rcpt.transactionCode,
          transactionId: rcpt.transactionCode,
          invoiceId: rcpt.receiptNumber || rcpt.transactionCode,
          studentId: rcpt.student?.studentId || '',
          amount: rcpt.amount,
          method: rcpt.method,
          issuedDate: rcpt.paidAt?.slice(0, 10) || '',
          referenceNo: rcpt.referenceNo,
        };
        return (
          <AppButton
            size="small"
            startIcon={<DownloadIcon />}
            onClick={() => downloadReceiptPdf(pdfRcpt, buildPdfStudent(rcpt.student, clsCode), buildPdfClass(rcpt.classId))}
          >
            Receipt PDF
          </AppButton>
        );
      },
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
          <AppTypography variant="h5">Invoice &amp; Receipt Management</AppTypography>
          <AppTypography variant="body2" muted>
            Generate itemized fee invoices for one or multiple students and download official PDF invoices &amp; receipts.
          </AppTypography>
        </Box>
        <AppButton
          variant="outlined"
          startIcon={<RefreshIcon />}
          onClick={() => {
            loadInvoices();
            loadReceipts();
          }}
        >
          Refresh
        </AppButton>
      </Stack>

      {feedback && (
        <Alert severity={feedback.type} sx={{ mb: 2 }} onClose={() => setFeedback(null)}>
          {feedback.text}
        </Alert>
      )}

      <Card sx={{ mb: 3 }}>
        <CardContent sx={{ p: 2.5 }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
            <AppTypography variant="caption" muted>
              Select 1 student or multiple students ({selectedStudentIds.length} selected)
            </AppTypography>
            <Stack direction="row" spacing={1}>
              <AppButton
                size="small"
                onClick={() => setSelectedStudentIds(students.map((s) => s._id))}
                disabled={students.length === 0}
              >
                Select All ({students.length})
              </AppButton>
              {selectedStudentIds.length > 0 && (
                <AppButton size="small" color="inherit" onClick={() => setSelectedStudentIds([])}>
                  Clear
                </AppButton>
              )}
            </Stack>
          </Stack>

          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }}>
            <AppMultiAutocomplete
              size="small"
              label="Generate Invoice for Student(s)"
              placeholder="Search and select one or more students..."
              options={studentOptions}
              value={selectedStudentIds}
              onChange={setSelectedStudentIds}
              sx={{ flex: 1, minWidth: 300 }}
            />
            <AppButton
              variant="contained"
              startIcon={<AddIcon />}
              disabled={selectedStudentIds.length === 0 || submitting}
              loading={submitting}
              onClick={handleGenerateInvoices}
            >
              {submitting
                ? 'Generating...'
                : selectedStudentIds.length > 1
                  ? `Generate ${selectedStudentIds.length} Invoices`
                  : 'Generate Invoice'}
            </AppButton>
          </Stack>
        </CardContent>
      </Card>

      <Card>
        <AppTabs
          value={tab}
          onChange={setTab}
          sx={{ px: 2 }}
          tabs={[
            { label: `Invoices (${invTotal})`, value: 'invoices' },
            { label: `Payment Receipts (${rcptTotal})`, value: 'receipts' },
          ]}
        />

        {tab === 'invoices' ? (
          <CardContent sx={{ p: 2.5 }}>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mb: 2.5 }}>
              <AppTextField
                size="small"
                fullWidth={false}
                placeholder="Search invoice no, student ID, or name..."
                value={invSearch}
                onChange={(e) => {
                  setInvSearch(e.target.value);
                  setInvPage(1);
                }}
                sx={{ minWidth: 280 }}
              />
              <AppSelect
                size="small"
                fullWidth={false}
                label="Status"
                value={invStatus}
                onChange={(val) => {
                  setInvStatus(val);
                  setInvPage(1);
                }}
                options={[
                  { label: 'All Status', value: 'All' },
                  { label: 'Paid', value: 'Paid' },
                  { label: 'Partial', value: 'Partial' },
                  { label: 'Unpaid', value: 'Unpaid' },
                ]}
                sx={{ minWidth: 160 }}
              />
            </Stack>

            {invLoading ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', py: 5 }}>
                <CircularProgress size={28} />
              </Box>
            ) : (
              <AppTable
                size="medium"
                columns={invoiceColumns}
                rows={invoices}
                rowKey={(inv) => inv._id}
                emptyMessage="No invoices generated yet."
                pagination={{
                  page: invPage,
                  limit: invLimit,
                  total: invTotal,
                  onPageChange: setInvPage,
                  onRowsPerPageChange: (nextLimit) => {
                    setInvLimit(nextLimit);
                    setInvPage(1);
                  },
                }}
              />
            )}
          </CardContent>
        ) : (
          <CardContent sx={{ p: 2.5 }}>
            <AppTextField
              size="small"
              fullWidth={false}
              placeholder="Search receipt ID, txn ID, reference, or student..."
              value={rcptSearch}
              onChange={(e) => {
                setRcptSearch(e.target.value);
                setRcptPage(1);
              }}
              sx={{ mb: 2.5, minWidth: 300 }}
            />

            {rcptLoading ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', py: 5 }}>
                <CircularProgress size={28} />
              </Box>
            ) : (
              <AppTable
                size="medium"
                columns={receiptColumns}
                rows={receipts}
                rowKey={(rcpt) => rcpt._id}
                emptyMessage="No payment receipts issued yet."
                pagination={{
                  page: rcptPage,
                  limit: rcptLimit,
                  total: rcptTotal,
                  onPageChange: setRcptPage,
                  onRowsPerPageChange: (nextLimit) => {
                    setRcptLimit(nextLimit);
                    setRcptPage(1);
                  },
                }}
              />
            )}
          </CardContent>
        )}
      </Card>
    </Box>
  );
};
