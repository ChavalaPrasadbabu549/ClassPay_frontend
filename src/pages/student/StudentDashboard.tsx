import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Box, Card, CardContent, Chip, CircularProgress, Divider, Grid, Stack } from '@mui/material';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import DownloadIcon from '@mui/icons-material/Download';
import HourglassBottomIcon from '@mui/icons-material/HourglassBottom';
import NotificationsActiveOutlinedIcon from '@mui/icons-material/NotificationsActiveOutlined';
import PaymentIcon from '@mui/icons-material/Payment';
import RefreshIcon from '@mui/icons-material/Refresh';
import SchoolIcon from '@mui/icons-material/School';
import { useNavigate } from 'react-router-dom';
import { AppButton, AppTable, AppTypography, StatCard, StatusChip, TableColumn } from '../../components';
import {
  ApiStudentPayment,
  ApiStudentPortalData,
  studentPortalService,
  toPdfClassRecord,
  toPdfReceiptRecord,
  toPdfStudentRecord,
} from '../../services/studentPortalService';
import { downloadReceiptPdf } from '../../utils/exporters';
import { formatCurrency, formatDateDisplay } from '../../utils/formatters';

export const StudentDashboard: React.FC = () => {
  const navigate = useNavigate();
  const [data, setData] = useState<ApiStudentPortalData | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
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
    loadDashboard();
  }, [loadDashboard]);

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
        {errorMsg || 'Unable to load student fee ledger.'}
      </Alert>
    );
  }

  const { student, feeAccount, payments, notifications = [] } = data;
  const unreadNotifications = notifications.filter((n) => !n.isRead);
  const classroom = student.classId;
  const pdfStudent = toPdfStudentRecord(student);
  const pdfClass = toPdfClassRecord(classroom);

  const txnColumns: TableColumn<ApiStudentPayment>[] = [
    {
      id: 'id',
      label: 'Txn ID',
      render: (txn) => <AppTypography fontWeight={600}>{txn.transactionCode}</AppTypography>,
    },
    { id: 'date', label: 'Date', render: (txn) => formatDateDisplay(txn.paidAt?.slice(0, 10)) },
    { id: 'method', label: 'Method', render: (txn) => txn.method },
    {
      id: 'amount',
      label: 'Amount',
      align: 'right',
      render: (txn) => <AppTypography fontWeight={600}>{formatCurrency(txn.amount)}</AppTypography>,
    },
    { id: 'status', label: 'Status', render: (txn) => <StatusChip label={txn.status} /> },
    {
      id: 'receipt',
      label: 'Receipt',
      align: 'right',
      render: (txn) => (
        <AppButton
          size="small"
          startIcon={<DownloadIcon />}
          onClick={() => downloadReceiptPdf(toPdfReceiptRecord(txn, student.studentId), pdfStudent, pdfClass)}
        >
          PDF
        </AppButton>
      ),
    },
  ];

  const totalFee = feeAccount?.totalFee ?? classroom?.feeAmount ?? 0;
  const paidAmount = feeAccount?.paidAmount ?? 0;
  const pendingAmount = feeAccount?.pendingAmount ?? 0;
  const feeStatus = feeAccount?.status ?? 'Unpaid';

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
          <AppTypography variant="h5">Welcome, {student.name}</AppTypography>
          <AppTypography variant="body2" muted>
            Student ID: {student.studentId} • {classroom?.name ?? '—'} ({classroom?.academicYear ?? '2026-2027'})
          </AppTypography>
        </Box>
        <Stack direction="row" spacing={1.5}>
          <AppButton variant="outlined" startIcon={<RefreshIcon />} onClick={loadDashboard}>
            Refresh
          </AppButton>
          {pendingAmount > 0 && (
            <AppButton variant="contained" startIcon={<PaymentIcon />} onClick={() => navigate('/student/fees')}>
              Pay Pending Fee ({formatCurrency(pendingAmount)})
            </AppButton>
          )}
        </Stack>
      </Stack>

      {unreadNotifications.length > 0 && (
        <Alert
          severity="info"
          icon={<NotificationsActiveOutlinedIcon />}
          sx={{ mb: 3 }}
          action={
            <AppButton size="small" onClick={() => navigate('/student/notifications')}>
              View Notifications
            </AppButton>
          }
        >
          You have <strong>{unreadNotifications.length}</strong> unread fee notification(s) from your admin. Latest:{' '}
          <strong>{unreadNotifications[0].subject}</strong>
        </Alert>
      )}

      <Grid container spacing={2.5} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} lg={3}>
          <StatCard
            title="Total Fee"
            value={formatCurrency(totalFee)}
            subtitle={
              feeAccount && feeAccount.discountAmount > 0
                ? `Includes ${formatCurrency(feeAccount.discountAmount)} discount`
                : 'Assigned academic fee'
            }
            icon={<AccountBalanceWalletIcon />}
            accentColor="#1E40AF"
          />
        </Grid>
        <Grid item xs={12} sm={6} lg={3}>
          <StatCard
            title="Paid Fee"
            value={formatCurrency(paidAmount)}
            subtitle={`${payments.length} successful payment(s)`}
            icon={<CheckCircleOutlineIcon />}
            accentColor="#15803D"
          />
        </Grid>
        <Grid item xs={12} sm={6} lg={3}>
          <StatCard
            title="Pending Fee"
            value={formatCurrency(pendingAmount)}
            subtitle={`Status: ${feeStatus}`}
            icon={<HourglassBottomIcon />}
            accentColor={pendingAmount > 0 ? '#B45309' : '#15803D'}
          />
        </Grid>
        <Grid item xs={12} sm={6} lg={3}>
          <StatCard
            title="Next Due Date"
            value={feeAccount?.dueDate ? formatDateDisplay(feeAccount.dueDate.slice(0, 10)) : '—'}
            subtitle={`Payment Status: ${feeStatus}`}
            icon={<CalendarTodayIcon />}
            accentColor="#0F766E"
          />
        </Grid>
      </Grid>

      <Grid container spacing={3}>
        <Grid item xs={12} md={5}>
          <Card sx={{ height: '100%' }}>
            <CardContent sx={{ p: 3 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                <SchoolIcon color="primary" />
                <AppTypography variant="h6">Student &amp; Class Details</AppTypography>
              </Box>
              <Divider sx={{ mb: 2 }} />
              <Stack spacing={1.2}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <AppTypography variant="body2" muted>
                    Student ID
                  </AppTypography>
                  <AppTypography variant="body2" bold>
                    {student.studentId}
                  </AppTypography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <AppTypography variant="body2" muted>
                    Full Name
                  </AppTypography>
                  <AppTypography variant="body2" fontWeight={600}>
                    {student.name}
                  </AppTypography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <AppTypography variant="body2" muted>
                    Class Batch
                  </AppTypography>
                  <AppTypography variant="body2" fontWeight={600}>
                    {classroom?.name ?? '—'}
                  </AppTypography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <AppTypography variant="body2" muted>
                    Academic Year
                  </AppTypography>
                  <Chip label={classroom?.academicYear ?? '2026-2027'} size="small" variant="outlined" />
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <AppTypography variant="body2" muted>
                    Parent / Guardian
                  </AppTypography>
                  <AppTypography variant="body2">{student.parentName}</AppTypography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <AppTypography variant="body2" muted>
                    Payment Status
                  </AppTypography>
                  <StatusChip label={feeStatus} />
                </Box>
              </Stack>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={7}>
          <Card sx={{ height: '100%' }}>
            <CardContent sx={{ p: 3 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <AppTypography variant="h6">Recent Transactions</AppTypography>
                <AppButton size="small" onClick={() => navigate('/student/transactions')}>
                  View All
                </AppButton>
              </Box>
              <AppTable
                columns={txnColumns}
                rows={payments.slice(0, 5)}
                rowKey={(txn) => txn._id}
                emptyMessage="No payments recorded yet. Visit Fee Details to pay online."
              />
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12}>
          <Card>
            <CardContent sx={{ p: 3 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Stack direction="row" spacing={1} alignItems="center">
                  <NotificationsActiveOutlinedIcon color="primary" />
                  <AppTypography variant="h6">Recent Notifications &amp; Fee Reminders</AppTypography>
                  {unreadNotifications.length > 0 && (
                    <Chip label={`${unreadNotifications.length} Unread`} size="small" color="warning" />
                  )}
                </Stack>
                <AppButton size="small" onClick={() => navigate('/student/notifications')}>
                  View All
                </AppButton>
              </Box>
              {notifications.length === 0 ? (
                <AppTypography variant="body2" muted>
                  No fee reminders or notifications received yet.
                </AppTypography>
              ) : (
                <Stack spacing={1.5}>
                  {notifications.slice(0, 4).map((notif) => (
                    <Box
                      key={notif._id}
                      sx={{
                        p: 1.75,
                        borderRadius: 2,
                        border: '1px solid',
                        borderColor: notif.isRead ? 'divider' : 'warning.light',
                        bgcolor: notif.isRead ? 'background.paper' : 'rgba(245, 158, 11, 0.06)',
                      }}
                    >
                      <Stack
                        direction={{ xs: 'column', sm: 'row' }}
                        justifyContent="space-between"
                        alignItems={{ sm: 'center' }}
                        spacing={1}
                        sx={{ mb: 0.5 }}
                      >
                        <Stack direction="row" spacing={1} alignItems="center">
                          <AppTypography variant="body2" fontWeight={notif.isRead ? 600 : 700}>
                            {notif.subject}
                          </AppTypography>
                          {!notif.isRead && <Chip label="New" size="small" color="warning" />}
                        </Stack>
                        <Stack direction="row" spacing={1} alignItems="center">
                          <StatusChip label={notif.channel} />
                          <AppTypography variant="caption" muted>
                            {notif.sentAt ? new Date(notif.sentAt).toLocaleString() : '—'}
                          </AppTypography>
                        </Stack>
                      </Stack>
                      <AppTypography variant="body2" muted>
                        {notif.message}
                      </AppTypography>
                    </Box>
                  ))}
                </Stack>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};
