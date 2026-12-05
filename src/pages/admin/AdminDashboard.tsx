import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Box, Card, CardContent, CircularProgress, Grid, Stack } from '@mui/material';
import AccountBalanceWalletOutlinedIcon from '@mui/icons-material/AccountBalanceWalletOutlined';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import ClassOutlinedIcon from '@mui/icons-material/ClassOutlined';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import HourglassBottomOutlinedIcon from '@mui/icons-material/HourglassBottomOutlined';
import PaymentsOutlinedIcon from '@mui/icons-material/PaymentsOutlined';
import PeopleOutlineIcon from '@mui/icons-material/PeopleOutline';
import PersonOffOutlinedIcon from '@mui/icons-material/PersonOffOutlined';
import RefreshIcon from '@mui/icons-material/Refresh';
import { AppButton, AppTable, AppTypography, StatCard, StatusChip, TableColumn } from '../../components';
import { useClassPay } from '../../context/ClassPayContext';
import { ApiAdminDashboardData, feeService } from '../../services/feeService';
import { formatCurrency, formatDateDisplay } from '../../utils/formatters';

type RecentPaymentRow = ApiAdminDashboardData['recentPayments'][number];
type RecentRegistrationRow = ApiAdminDashboardData['recentRegistrations'][number];

export const AdminDashboard: React.FC = () => {
  const { currentUser } = useClassPay();
  const [data, setData] = useState<ApiAdminDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    const res = await feeService.getAdminDashboard();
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

  const paymentColumns: TableColumn<RecentPaymentRow>[] = [
    {
      id: 'student',
      label: 'Student',
      render: (txn) => (
        <Box>
          <AppTypography variant="body2" fontWeight={600}>
            {txn.student?.name ?? '—'}
          </AppTypography>
          <AppTypography variant="caption" muted>
            {txn.transactionCode} {txn.student?.studentId ? `• ${txn.student.studentId}` : ''}
          </AppTypography>
        </Box>
      ),
    },
    { id: 'method', label: 'Method', render: (txn) => txn.method },
    { id: 'date', label: 'Date', render: (txn) => formatDateDisplay(txn.paidAt?.slice(0, 10)) },
    {
      id: 'amount',
      label: 'Amount',
      align: 'right',
      render: (txn) => <AppTypography fontWeight={600}>{formatCurrency(txn.amount)}</AppTypography>,
    },
    { id: 'status', label: 'Status', render: (txn) => <StatusChip status={txn.status} /> },
  ];

  const registrationColumns: TableColumn<RecentRegistrationRow>[] = [
    {
      id: 'id',
      label: 'Student ID',
      render: (st) => <AppTypography bold>{st.studentId}</AppTypography>,
    },
    { id: 'name', label: 'Name', render: (st) => st.name },
    { id: 'classId', label: 'Class', render: (st) => st.classId?.name ?? st.classId?.classCode ?? '—' },
    {
      id: 'admissionDate',
      label: 'Admission Date',
      render: (st) => formatDateDisplay(st.admissionDate?.slice(0, 10)),
    },
    { id: 'status', label: 'Status', render: (st) => <StatusChip status={st.status} /> },
  ];

  const summary = data?.summary ?? {
    assignedClassCount: 0,
    totalStudents: 0,
    activeStudents: 0,
    inactiveStudents: 0,
    expectedFees: 0,
    collectedFees: 0,
    pendingFees: 0,
    unpaidFees: 0,
  };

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
          <AppTypography variant="h4" gutterBottom>
            Admin Dashboard
          </AppTypography>
          <AppTypography variant="body2" muted>
            Welcome back, {currentUser?.name}. Overview of your assigned classes, students, and fee collections.
          </AppTypography>
        </Box>
        <AppButton variant="outlined" startIcon={<RefreshIcon />} onClick={loadDashboard} disabled={loading}>
          Refresh
        </AppButton>
      </Stack>

      {errorMsg && (
        <Alert severity="error" sx={{ mb: 2.5 }} onClose={() => setErrorMsg(null)}>
          {errorMsg}
        </Alert>
      )}

      {loading && !data ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
          <CircularProgress size={32} />
        </Box>
      ) : (
        <>
          <Grid container spacing={2.5} sx={{ mb: 3 }}>
            <Grid item xs={12} sm={6} lg={3}>
              <StatCard
                title="Total Assigned Classes"
                value={summary.assignedClassCount}
                subtitle="Batches under your management"
                icon={<ClassOutlinedIcon />}
                color="#1E40AF"
              />
            </Grid>
            <Grid item xs={12} sm={6} lg={3}>
              <StatCard
                title="Total Students"
                value={summary.totalStudents}
                subtitle="Enrolled across assigned classes"
                icon={<PeopleOutlineIcon />}
                color="#4338CA"
              />
            </Grid>
            <Grid item xs={12} sm={6} lg={3}>
              <StatCard
                title="Active Students"
                value={summary.activeStudents}
                subtitle="Currently active accounts"
                icon={<CheckCircleOutlineIcon />}
                color="#15803D"
              />
            </Grid>
            <Grid item xs={12} sm={6} lg={3}>
              <StatCard
                title="Inactive Students"
                value={summary.inactiveStudents}
                subtitle="Suspended or archived"
                icon={<PersonOffOutlinedIcon />}
                color="#B91C1C"
              />
            </Grid>
            <Grid item xs={12} sm={6} lg={3}>
              <StatCard
                title="Total Expected Fees"
                value={formatCurrency(summary.expectedFees)}
                subtitle="Net fee after discounts & penalties"
                icon={<AccountBalanceWalletOutlinedIcon />}
                color="#0F766E"
              />
            </Grid>
            <Grid item xs={12} sm={6} lg={3}>
              <StatCard
                title="Total Fees Collected"
                value={formatCurrency(summary.collectedFees)}
                subtitle="Gateway + Offline receipts"
                icon={<PaymentsOutlinedIcon />}
                color="#15803D"
              />
            </Grid>
            <Grid item xs={12} sm={6} lg={3}>
              <StatCard
                title="Total Pending Fees"
                value={formatCurrency(summary.pendingFees)}
                subtitle="Due balances across students"
                icon={<HourglassBottomOutlinedIcon />}
                color="#B45309"
              />
            </Grid>
            <Grid item xs={12} sm={6} lg={3}>
              <StatCard
                title="Total Unpaid Fees"
                value={formatCurrency(summary.unpaidFees)}
                subtitle="Students with zero payments"
                icon={<ErrorOutlineIcon />}
                color="#B91C1C"
              />
            </Grid>
          </Grid>

          <Grid container spacing={3}>
            <Grid item xs={12} lg={6}>
              <Card sx={{ height: { xs: 'auto', lg: 440 }, display: 'flex', flexDirection: 'column' }}>
                <CardContent sx={{ p: 3, display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
                  <AppTypography variant="h6" gutterBottom>
                    Recent Payments
                  </AppTypography>
                  <AppTable
                    columns={paymentColumns}
                    rows={data?.recentPayments ?? []}
                    rowKey={(txn) => txn._id}
                    emptyMessage="No recent payments recorded."
                    stickyHeader
                    maxHeight="100%"
                  />
                </CardContent>
              </Card>
            </Grid>

            <Grid item xs={12} lg={6}>
              <Card sx={{ height: { xs: 'auto', lg: 440 }, display: 'flex', flexDirection: 'column' }}>
                <CardContent sx={{ p: 3, display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
                  <AppTypography variant="h6" gutterBottom>
                    Recent Student Registrations
                  </AppTypography>
                  <AppTable
                    columns={registrationColumns}
                    rows={data?.recentRegistrations ?? []}
                    rowKey={(st) => st._id}
                    emptyMessage="No recent registrations."
                    stickyHeader
                    maxHeight="100%"
                  />
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        </>
      )}
    </Box>
  );
};
