import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Divider,
  Grid,
  Link,
  Stack,
} from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import DownloadIcon from '@mui/icons-material/Download';
import LockIcon from '@mui/icons-material/Lock';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import PaymentIcon from '@mui/icons-material/Payment';
import RefreshIcon from '@mui/icons-material/Refresh';
import {
  AppButton,
  AppDialog,
  AppTable,
  AppTextField,
  AppTypography,
  StatusChip,
  TableColumn,
} from '../../components';
import {
  ApiStudentInstallment,
  ApiStudentPayment,
  ApiStudentPaymentLink,
  ApiStudentPortalData,
  loadRazorpayCheckoutScript,
  studentPortalService,
  toPdfClassRecord,
  toPdfReceiptRecord,
  toPdfStudentRecord,
} from '../../services/studentPortalService';
import { downloadReceiptPdf } from '../../utils/exporters';
import { formatCurrency, formatDateDisplay } from '../../utils/formatters';

interface RazorpaySuccessPayload {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

export const StudentFeesPage: React.FC = () => {
  const [data, setData] = useState<ApiStudentPortalData | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [payAmount, setPayAmount] = useState(0);
  const [selectedLinkId, setSelectedLinkId] = useState<string | undefined>(undefined);
  const [processing, setProcessing] = useState(false);

  const [confirmation, setConfirmation] = useState<{
    message: string;
    payment?: ApiStudentPayment;
  } | null>(null);

  const loadLedger = useCallback(async () => {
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
    loadLedger();
  }, [loadLedger]);

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
        <CircularProgress size={32} />
      </Box>
    );
  }

  if (errorMsg && !data) {
    return (
      <Alert severity="error" sx={{ mb: 2 }}>
        {errorMsg}
      </Alert>
    );
  }

  if (!data || !data.feeAccount) {
    return <Alert severity="info">Fee ledger has not been initialized yet. Contact your class admin.</Alert>;
  }

  const { student, feeAccount, paymentLinks } = data;
  const classroom = student.classId;
  const unpaidFee = feeAccount.paidAmount === 0 ? feeAccount.totalFee : 0;

  const openGatewayCheckout = (amount: number, linkId?: string) => {
    setErrorMsg(null);
    setPayAmount(Math.min(feeAccount.pendingAmount, Math.max(1, amount)));
    setSelectedLinkId(linkId);
    setCheckoutOpen(true);
  };

  const handleConfirmGatewayPayment = async () => {
    if (payAmount < 1) return;
    setProcessing(true);
    setErrorMsg(null);

    const scriptLoaded = await loadRazorpayCheckoutScript();
    if (!scriptLoaded) {
      setProcessing(false);
      setErrorMsg('Unable to load Razorpay Checkout SDK. Check your internet connection.');
      return;
    }

    const orderRes = await studentPortalService.createOrder(student._id, payAmount);
    if (!orderRes.ok || !orderRes.data) {
      setProcessing(false);
      setErrorMsg(orderRes.message || 'Unable to create Razorpay order.');
      return;
    }

    const { order, keyId } = orderRes.data;
    const RazorpayConstructor = (window as unknown as {
      Razorpay: new (options: Record<string, unknown>) => { open: () => void };
    }).Razorpay;

    setCheckoutOpen(false);

    const rzp = new RazorpayConstructor({
      key: keyId,
      amount: order.amount,
      currency: order.currency || 'INR',
      name: 'ClassPay',
      description: `${classroom?.name || 'Academic'} Fee Payment (${student.studentId})`,
      order_id: order.id,
      prefill: {
        name: student.name,
        email: student.email,
        contact: student.mobile.replace(/\s+/g, ''),
      },
      theme: { color: '#1E40AF' },
      modal: {
        ondismiss: () => {
          setProcessing(false);
        },
      },
      handler: async (response: RazorpaySuccessPayload) => {
        const verifyRes = await studentPortalService.verifyPayment({
          studentId: student._id,
          razorpay_order_id: response.razorpay_order_id,
          razorpay_payment_id: response.razorpay_payment_id,
          razorpay_signature: response.razorpay_signature,
          amount: payAmount,
          paymentLinkId: selectedLinkId,
        });
        setProcessing(false);
        if (!verifyRes.ok || !verifyRes.data) {
          setErrorMsg(verifyRes.message || 'Payment signature verification failed.');
          return;
        }
        setConfirmation({
          message: `Payment of ${formatCurrency(payAmount)} verified and recorded cleanly.`,
          payment: verifyRes.data.payment,
        });
        await loadLedger();
      },
    });

    rzp.open();
  };

  interface FeeSummaryRow {
    id: string;
    label: string;
    value: React.ReactNode;
  }

  const feeSummaryRows: FeeSummaryRow[] = [
    {
      id: 'total',
      label: 'Total Fee',
      value: (
        <AppTypography bold tabularNums>
          {formatCurrency(feeAccount.totalFee)}
        </AppTypography>
      ),
    },
    {
      id: 'paid',
      label: 'Paid Fee',
      value: (
        <AppTypography bold tabularNums color="success.main">
          {formatCurrency(feeAccount.paidAmount)}
        </AppTypography>
      ),
    },
    {
      id: 'pending',
      label: 'Pending Fee',
      value: (
        <AppTypography bold tabularNums color="warning.main">
          {formatCurrency(feeAccount.pendingAmount)}
        </AppTypography>
      ),
    },
    {
      id: 'unpaid',
      label: 'Unpaid Fee',
      value: (
        <AppTypography bold tabularNums color={unpaidFee > 0 ? 'error.main' : 'text.secondary'}>
          {formatCurrency(unpaidFee)}
        </AppTypography>
      ),
    },
    {
      id: 'due',
      label: 'Due Date',
      value: formatDateDisplay(feeAccount.dueDate?.slice(0, 10)),
    },
    {
      id: 'status',
      label: 'Status',
      value: <StatusChip label={feeAccount.status} />,
    },
  ];

  const feeSummaryColumns: TableColumn<FeeSummaryRow>[] = [
    {
      id: 'label',
      label: 'Fee Item',
      render: (row) => <AppTypography fontWeight={600}>{row.label}</AppTypography>,
    },
    {
      id: 'value',
      label: 'Details',
      align: 'right',
      render: (row) => row.value,
    },
  ];

  const installmentColumns: TableColumn<ApiStudentInstallment>[] = [
    { id: 'label', label: 'Installment', render: (ins) => ins.label },
    { id: 'dueDate', label: 'Due Date', render: (ins) => formatDateDisplay(ins.dueDate?.slice(0, 10)) },
    {
      id: 'amount',
      label: 'Amount',
      align: 'right',
      render: (ins) => formatCurrency(ins.amount),
    },
    { id: 'status', label: 'Status', render: (ins) => <StatusChip label={ins.status} /> },
    {
      id: 'action',
      label: 'Action',
      align: 'right',
      render: (ins) =>
        ins.status !== 'Paid' && feeAccount.pendingAmount > 0 ? (
          <AppButton
            size="small"
            onClick={() => openGatewayCheckout(Math.min(feeAccount.pendingAmount, ins.amount - ins.paidAmount))}
          >
            Pay
          </AppButton>
        ) : null,
    },
  ];

  const paymentLinkColumns: TableColumn<ApiStudentPaymentLink>[] = [
    { id: 'id', label: 'Link ID', render: (lnk) => <AppTypography bold>{lnk.linkCode}</AppTypography> },
    { id: 'description', label: 'Description', render: (lnk) => lnk.description || 'Fee Payment Link' },
    {
      id: 'reference',
      label: 'Gateway Reference & URL',
      render: (lnk) => (
        <Stack spacing={0.4}>
          <Stack direction="row" spacing={1} alignItems="center">
            <Chip label={lnk.gatewayProvider} size="small" variant="outlined" />
            <code>{lnk.gatewayLinkId}</code>
          </Stack>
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
    { id: 'expires', label: 'Expires', render: (lnk) => formatDateDisplay(lnk.expiresAt?.slice(0, 10)) },
    {
      id: 'amount',
      label: 'Amount',
      align: 'right',
      render: (lnk) => <AppTypography bold>{formatCurrency(lnk.amount)}</AppTypography>,
    },
    { id: 'status', label: 'Status', render: (lnk) => <StatusChip label={lnk.status} /> },
    {
      id: 'payOnline',
      label: 'Pay Online',
      align: 'right',
      render: (lnk) =>
        lnk.status === 'Pending' && feeAccount.pendingAmount > 0 ? (
          <AppButton
            size="small"
            variant="contained"
            startIcon={<PaymentIcon />}
            disabled={processing}
            onClick={() => openGatewayCheckout(lnk.amount, lnk._id)}
          >
            Pay via Razorpay
          </AppButton>
        ) : (
          <AppTypography variant="caption" muted>
            {lnk.status}
          </AppTypography>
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
          <AppTypography variant="h5">Fee Details &amp; Online Payment</AppTypography>
          <AppTypography variant="body2" muted>
            Review assigned fees, installment schedule, Razorpay payment links, and pay securely online.
          </AppTypography>
        </Box>
        <Stack direction="row" spacing={1.5}>
          <AppButton variant="outlined" startIcon={<RefreshIcon />} onClick={loadLedger} disabled={loading}>
            Refresh
          </AppButton>
          {feeAccount.pendingAmount > 0 && (
            <AppButton
              variant="contained"
              startIcon={<PaymentIcon />}
              disabled={processing}
              onClick={() => openGatewayCheckout(feeAccount.pendingAmount)}
            >
              Pay Pending Balance ({formatCurrency(feeAccount.pendingAmount)})
            </AppButton>
          )}
        </Stack>
      </Stack>

      {errorMsg && (
        <Alert severity="error" sx={{ mb: 2.5 }} onClose={() => setErrorMsg(null)}>
          {errorMsg}
        </Alert>
      )}

      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} md={6}>
          <Card sx={{ height: '100%' }}>
            <CardContent sx={{ p: 2 }}>
              <AppTypography variant="h6" gutterBottom>
                Fee Summary
              </AppTypography>
              <AppTable
                columns={feeSummaryColumns}
                rows={feeSummaryRows}
                rowKey={(row) => row.id}
                showHeader={false}
                hover={false}
              />
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={6}>
          <Card sx={{ height: '100%' }}>
            <CardContent sx={{ p: 2 }}>
              <AppTypography variant="h6" gutterBottom>
                Installment Schedule ({feeAccount.installmentFrequency || 'Standard'})
              </AppTypography>
              <AppTable
                columns={installmentColumns}
                rows={feeAccount.installments || []}
                rowKey={(ins) => ins._id || ins.label}
                emptyMessage={`Single-tranche annual billing applies (${formatCurrency(feeAccount.totalFee)}).`}
              />
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Card>
        <CardContent sx={{ p: 3 }}>
          <AppTypography variant="h6" gutterBottom>
            Available Payment Links (Razorpay Gateway API)
          </AppTypography>
          <AppTypography variant="body2" muted sx={{ mb: 2 }}>
            Payment links generated by your institution admin via the Razorpay Payment Gateway API.
          </AppTypography>
          <AppTable
            size="medium"
            columns={paymentLinkColumns}
            rows={paymentLinks}
            rowKey={(lnk) => lnk._id}
            emptyMessage='No payment links issued yet. Click "Pay Pending Balance" above to pay online.'
          />
        </CardContent>
      </Card>

      <AppDialog
        open={checkoutOpen}
        onClose={() => !processing && setCheckoutOpen(false)}
        title={
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <LockIcon color="primary" fontSize="small" />
            <span>Razorpay Gateway Checkout</span>
          </Box>
        }
        actions={
          <>
            <AppButton onClick={() => setCheckoutOpen(false)} color="inherit" disabled={processing}>
              Cancel
            </AppButton>
            <AppButton
              variant="contained"
              loading={processing}
              disabled={payAmount < 1 || (!feeAccount.allowPartial && payAmount < feeAccount.pendingAmount)}
              onClick={handleConfirmGatewayPayment}
            >
              {processing ? 'Opening Razorpay...' : `Pay Now (${formatCurrency(payAmount)})`}
            </AppButton>
          </>
        }
      >
        <Alert severity="info" sx={{ mb: 2 }}>
          Secured online payment processed via Razorpay Order API and HMAC-SHA256 backend signature verification.
        </Alert>
        <Stack spacing={2}>
          <AppTextField
            label="Payable Amount (INR)"
            type="number"
            value={payAmount}
            disabled={!feeAccount.allowPartial}
            onChange={(e) => {
              const v = Math.min(feeAccount.pendingAmount, Math.max(1, Number(e.target.value)));
              setPayAmount(v);
            }}
            helperText={
              feeAccount.allowPartial
                ? `Max payable: ${formatCurrency(feeAccount.pendingAmount)}`
                : `Partial payment is disabled; full balance ${formatCurrency(feeAccount.pendingAmount)} required.`
            }
          />
        </Stack>
      </AppDialog>

      <AppDialog
        open={Boolean(confirmation)}
        onClose={() => setConfirmation(null)}
        title={
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, color: 'success.main' }}>
            <CheckCircleIcon />
            <span>Payment Confirmed</span>
          </Box>
        }
        actions={
          <>
            <AppButton onClick={() => setConfirmation(null)} color="inherit">
              Close
            </AppButton>
            {confirmation?.payment && (
              <AppButton
                variant="contained"
                startIcon={<DownloadIcon />}
                onClick={() =>
                  downloadReceiptPdf(
                    toPdfReceiptRecord(confirmation.payment!, student.studentId),
                    toPdfStudentRecord(student),
                    toPdfClassRecord(classroom),
                  )
                }
              >
                Download Receipt PDF
              </AppButton>
            )}
          </>
        }
      >
        {confirmation && (
          <Stack spacing={1.2}>
            <AppTypography variant="body2" muted>
              {confirmation.message}
            </AppTypography>
            {confirmation.payment && (
              <>
                <Divider />
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <AppTypography variant="body2">Receipt / Txn Number</AppTypography>
                  <AppTypography variant="body2" bold>
                    {confirmation.payment.receiptNumber || confirmation.payment.transactionCode}
                  </AppTypography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <AppTypography variant="body2">Gateway Reference</AppTypography>
                  <code>{confirmation.payment.referenceNo}</code>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <AppTypography variant="body2">Amount Paid</AppTypography>
                  <AppTypography variant="body2" bold color="success.main">
                    {formatCurrency(confirmation.payment.amount)}
                  </AppTypography>
                </Box>
              </>
            )}
          </Stack>
        )}
      </AppDialog>
    </Box>
  );
};
