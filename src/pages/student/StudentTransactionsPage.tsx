import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Box, Card, CircularProgress, Divider, Stack } from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import DownloadIcon from '@mui/icons-material/Download';
import RefreshIcon from '@mui/icons-material/Refresh';
import VisibilityIcon from '@mui/icons-material/Visibility';
import {
  AppButton,
  AppDialog,
  AppTable,
  AppTabs,
  AppTypography,
  StatusChip,
  TableColumn,
} from '../../components';
import {
  ApiStudentInvoice,
  ApiStudentPayment,
  ApiStudentPortalData,
  studentPortalService,
  toPdfClassRecord,
  toPdfInvoiceRecord,
  toPdfReceiptRecord,
  toPdfStudentRecord,
} from '../../services/studentPortalService';
import { downloadInvoicePdf, downloadReceiptPdf } from '../../utils/exporters';
import { formatCurrency, formatDateDisplay } from '../../utils/formatters';

export const StudentTransactionsPage: React.FC = () => {
  const [data, setData] = useState<ApiStudentPortalData | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [tab, setTab] = useState<'transactions' | 'invoices'>('transactions');
  const [confirmTxn, setConfirmTxn] = useState<ApiStudentPayment | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    const res = await studentPortalService.getMyFeeLedger();
    if (res.ok && res.data) {
      setData(res.data);
    } else {
      setErrorMsg(res.message);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
        <CircularProgress size={32} />
      </Box>
    );
  }

  if (errorMsg || !data) {
    return (
      <Alert severity="error" sx={{ mb: 2 }}>
        {errorMsg || 'Unable to load payment transactions and invoices.'}
      </Alert>
    );
  }

  const { student, payments, invoices } = data;
  const pdfStudent = toPdfStudentRecord(student);
  const pdfClass = toPdfClassRecord(student.classId);

  const txnColumns: TableColumn<ApiStudentPayment>[] = [
    {
      id: 'id',
      label: 'Transaction ID',
      render: (txn) => <AppTypography bold>{txn.transactionCode}</AppTypography>,
    },
    { id: 'date', label: 'Date', render: (txn) => formatDateDisplay(txn.paidAt?.slice(0, 10)) },
    { id: 'method', label: 'Method', render: (txn) => txn.method },
    { id: 'ref', label: 'Reference No.', render: (txn) => <code>{txn.referenceNo}</code> },
    {
      id: 'amount',
      label: 'Amount',
      align: 'right',
      render: (txn) => <AppTypography bold>{formatCurrency(txn.amount)}</AppTypography>,
    },
    { id: 'status', label: 'Status', render: (txn) => <StatusChip label={txn.status} /> },
    {
      id: 'actions',
      label: 'Actions',
      align: 'right',
      render: (txn) => (
        <Stack direction="row" spacing={1} justifyContent="flex-end">
          <AppButton size="small" startIcon={<VisibilityIcon />} onClick={() => setConfirmTxn(txn)}>
            Confirmation
          </AppButton>
          <AppButton
            size="small"
            variant="outlined"
            startIcon={<DownloadIcon />}
            onClick={() => downloadReceiptPdf(toPdfReceiptRecord(txn, student.studentId), pdfStudent, pdfClass)}
          >
            Receipt PDF
          </AppButton>
        </Stack>
      ),
    },
  ];

  const invoiceColumns: TableColumn<ApiStudentInvoice>[] = [
    {
      id: 'id',
      label: 'Invoice ID',
      render: (inv) => <AppTypography bold>{inv.invoiceNumber}</AppTypography>,
    },
    { id: 'issued', label: 'Issued Date', render: (inv) => formatDateDisplay(inv.issuedDate?.slice(0, 10)) },
    { id: 'due', label: 'Due Date', render: (inv) => formatDateDisplay(inv.dueDate?.slice(0, 10)) },
    {
      id: 'total',
      label: 'Total Amount',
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
      render: (inv) => (
        <AppButton
          size="small"
          variant="outlined"
          startIcon={<DownloadIcon />}
          onClick={() => downloadInvoicePdf(toPdfInvoiceRecord(inv, student), pdfStudent, pdfClass)}
        >
          Download Invoice PDF
        </AppButton>
      ),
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
          <AppTypography variant="h5">Transactions, Receipts &amp; Invoices</AppTypography>
          <AppTypography variant="body2" muted>
            Inspect your payment history, view payment confirmations, and download official PDF receipts &amp; invoices.
          </AppTypography>
        </Box>
        <AppButton variant="outlined" startIcon={<RefreshIcon />} onClick={loadData} disabled={loading}>
          Refresh
        </AppButton>
      </Stack>

      <Card>
        <AppTabs
          value={tab}
          onChange={setTab}
          sx={{ px: 2 }}
          tabs={[
            { label: `Transaction History (${payments.length})`, value: 'transactions' },
            { label: `My Invoices (${invoices.length})`, value: 'invoices' },
          ]}
        />

        {tab === 'transactions' ? (
          <AppTable
            size="medium"
            columns={txnColumns}
            rows={payments}
            rowKey={(txn) => txn._id}
            emptyMessage="No transactions recorded yet."
          />
        ) : (
          <AppTable
            size="medium"
            columns={invoiceColumns}
            rows={invoices}
            rowKey={(inv) => inv._id}
            emptyMessage="No invoices issued yet."
          />
        )}
      </Card>

      <AppDialog
        open={Boolean(confirmTxn)}
        onClose={() => setConfirmTxn(null)}
        title={
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, color: 'success.main' }}>
            <CheckCircleIcon />
            <span>Payment Confirmation</span>
          </Box>
        }
        actions={<AppButton onClick={() => setConfirmTxn(null)}>Close</AppButton>}
      >
        {confirmTxn && (
          <Stack spacing={1.2}>
            <Divider />
            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
              <AppTypography variant="body2">Transaction ID</AppTypography>
              <AppTypography variant="body2" bold>
                {confirmTxn.transactionCode}
              </AppTypography>
            </Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
              <AppTypography variant="body2">Date</AppTypography>
              <AppTypography variant="body2">{formatDateDisplay(confirmTxn.paidAt?.slice(0, 10))}</AppTypography>
            </Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
              <AppTypography variant="body2">Payment Method</AppTypography>
              <AppTypography variant="body2">{confirmTxn.method}</AppTypography>
            </Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
              <AppTypography variant="body2">Reference</AppTypography>
              <code>{confirmTxn.referenceNo}</code>
            </Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
              <AppTypography variant="body2">Amount</AppTypography>
              <AppTypography variant="body2" bold color="success.main">
                {formatCurrency(confirmTxn.amount)}
              </AppTypography>
            </Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
              <AppTypography variant="body2">Recorded By</AppTypography>
              <AppTypography variant="body2">{confirmTxn.recordedBy}</AppTypography>
            </Box>
          </Stack>
        )}
      </AppDialog>
    </Box>
  );
};
