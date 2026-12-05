import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Card,
  CardContent,
  CircularProgress,
  Grid,
  ToggleButton,
  ToggleButtonGroup,
} from '@mui/material';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import ClassIcon from '@mui/icons-material/Class';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import HourglassBottomIcon from '@mui/icons-material/HourglassBottom';
import PauseCircleOutlineIcon from '@mui/icons-material/PauseCircleOutline';
import PeopleIcon from '@mui/icons-material/People';
import {
  AppTable,
  AppTypography,
  SimpleBarChart,
  StatCard,
  StatusChip,
  TableColumn,
} from '../../components';
import { adminService, ApiAdminWiseReportItem } from '../../services/adminService';
import { ApiClass, ApiClassWiseReportItem, classService } from '../../services/classService';
import { ApiStudent, studentService } from '../../services/studentService';
import { formatCurrency } from '../../utils/formatters';

export const SuperAdminDashboard: React.FC = () => {
  const [adminReport, setAdminReport] = useState<ApiAdminWiseReportItem[]>([]);
  const [classReport, setClassReport] = useState<ApiClassWiseReportItem[]>([]);
  const [classes, setClasses] = useState<ApiClass[]>([]);
  const [students, setStudents] = useState<ApiStudent[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [chartMode, setChartMode] = useState<'monthly' | 'yearly'>('monthly');

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      adminService.getAdminWiseReport(),
      classService.getClassWiseReport(),
      classService.getClasses({ limit: 200 }),
      studentService.getStudents({ limit: 200 }),
    ]).then(([adminRes, classRepRes, clsRes, stuRes]) => {
      if (!active) return;
      if (adminRes.ok && adminRes.data) setAdminReport(adminRes.data);
      else setErrorMsg(adminRes.message);
      if (classRepRes.ok && classRepRes.data) setClassReport(classRepRes.data);
      if (clsRes.ok && clsRes.data) setClasses(clsRes.data);
      if (stuRes.ok && stuRes.data) setStudents(stuRes.data);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const kpis = useMemo(() => {
    const activeAdmins = adminReport.filter((a) => a.status === 'Active').length;
    const inactiveAdmins = adminReport.filter((a) => a.status === 'Inactive').length;
    const totalCollection = adminReport.reduce((sum, r) => sum + r.collectedAmount, 0);
    const pendingAmount = adminReport.reduce((sum, r) => sum + r.pendingAmount, 0);
    const unpaidAmount = students
      .filter((s) => s.feeAccount && s.feeAccount.paidAmount === 0)
      .reduce((sum, s) => sum + (s.feeAccount?.totalFee ?? 0), 0);

    return {
      totalAdmins: adminReport.length,
      activeAdmins,
      inactiveAdmins,
      totalClasses: classes.length,
      activeClasses: classes.filter((c) => c.status === 'Active').length,
      totalStudents: students.length,
      activeStudents: students.filter((s) => s.status === 'Active').length,
      totalCollection,
      pendingAmount,
      unpaidAmount,
    };
  }, [adminReport, classes, students]);

  const chartData = useMemo(() => {
    if (chartMode === 'monthly') {
      return classReport.map((c) => ({
        label: c.classCode,
        primary: c.collectedAmount,
        secondary: c.pendingAmount,
      }));
    }

    const byYear = new Map<string, { collected: number; expected: number }>();
    for (const c of classReport) {
      const yr = c.academicYear || '2026-2027';
      const current = byYear.get(yr) ?? { collected: 0, expected: 0 };
      current.collected += c.collectedAmount;
      current.expected += c.expectedAmount;
      byYear.set(yr, current);
    }

    return Array.from(byYear.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([year, totals]) => ({
        label: year,
        primary: totals.collected,
        secondary: Math.max(0, totals.expected - totals.collected),
      }));
  }, [chartMode, classReport]);

  const collectionColumns: TableColumn<ApiAdminWiseReportItem>[] = [
    {
      id: 'admin',
      label: 'Admin',
      render: (row) => (
        <Box>
          <AppTypography variant="body2" fontWeight={600}>
            {row.name}
          </AppTypography>
          <AppTypography variant="caption" muted>
            {row.adminCode || row.adminId}
          </AppTypography>
        </Box>
      ),
    },
    { id: 'status', label: 'Status', render: (row) => <StatusChip label={row.status} /> },
    {
      id: 'collected',
      label: 'Collected',
      align: 'right',
      render: (row) => (
        <AppTypography fontWeight={600} color="success.main" tabularNums>
          {formatCurrency(row.collectedAmount)}
        </AppTypography>
      ),
    },
    {
      id: 'pending',
      label: 'Pending',
      align: 'right',
      render: (row) => (
        <AppTypography fontWeight={600} color="warning.main" tabularNums>
          {formatCurrency(row.pendingAmount)}
        </AppTypography>
      ),
    },
  ];

  const studentReportColumns: TableColumn<ApiAdminWiseReportItem>[] = [
    {
      id: 'admin',
      label: 'Admin',
      render: (row) => (
        <Box>
          <AppTypography variant="body2" fontWeight={600}>
            {row.name}
          </AppTypography>
          <AppTypography variant="caption" muted>
            {row.email}
          </AppTypography>
        </Box>
      ),
    },
    { id: 'classes', label: 'Classes', align: 'right', render: (row) => row.totalClasses },
    {
      id: 'totalStudents',
      label: 'Total Students',
      align: 'right',
      render: (row) => <AppTypography fontWeight={600}>{row.totalStudents}</AppTypography>,
    },
    {
      id: 'status',
      label: 'Status',
      align: 'right',
      render: (row) => <StatusChip label={row.status} />,
    },
  ];

  return (
    <Box>
      <Box sx={{ mb: 3 }}>
        <AppTypography variant="h5">Super Admin Dashboard</AppTypography>
        <AppTypography variant="body2" muted>
          Institution-wide visibility across admins, classes, student enrollments, and fee collections.
        </AppTypography>
      </Box>

      {errorMsg && (
        <Alert severity="error" sx={{ mb: 2.5 }} onClose={() => setErrorMsg(null)}>
          {errorMsg}
        </Alert>
      )}

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
          <CircularProgress size={32} />
        </Box>
      ) : (
        <>
          <Grid container spacing={2.5} sx={{ mb: 3 }}>
            <Grid item xs={12} sm={6} lg={3}>
              <StatCard
                title="Total Admins"
                value={kpis.totalAdmins}
                subtitle={`${kpis.activeAdmins} Active • ${kpis.inactiveAdmins} Inactive`}
                icon={<AdminPanelSettingsIcon />}
                accentColor="#1E40AF"
              />
            </Grid>
            <Grid item xs={12} sm={6} lg={3}>
              <StatCard
                title="Active Admins"
                value={kpis.activeAdmins}
                subtitle="Authorized to manage classes"
                icon={<CheckCircleOutlineIcon />}
                accentColor="#15803D"
              />
            </Grid>
            <Grid item xs={12} sm={6} lg={3}>
              <StatCard
                title="Inactive Admins"
                value={kpis.inactiveAdmins}
                subtitle="Suspended or archived"
                icon={<PauseCircleOutlineIcon />}
                accentColor="#B91C1C"
              />
            </Grid>
            <Grid item xs={12} sm={6} lg={3}>
              <StatCard
                title="Total Classes"
                value={kpis.totalClasses}
                subtitle={`${kpis.activeClasses} Active batches`}
                icon={<ClassIcon />}
                accentColor="#0F766E"
              />
            </Grid>
            <Grid item xs={12} sm={6} lg={3}>
              <StatCard
                title="Total Students"
                value={kpis.totalStudents}
                subtitle={`${kpis.activeStudents} Active enrollments`}
                icon={<PeopleIcon />}
                accentColor="#4338CA"
              />
            </Grid>
            <Grid item xs={12} sm={6} lg={3}>
              <StatCard
                title="Total Fee Collection"
                value={formatCurrency(kpis.totalCollection)}
                subtitle="Verified online & offline receipts"
                icon={<AccountBalanceWalletIcon />}
                accentColor="#15803D"
              />
            </Grid>
            <Grid item xs={12} sm={6} lg={3}>
              <StatCard
                title="Pending Fee Amount"
                value={formatCurrency(kpis.pendingAmount)}
                subtitle="Remaining balance across students"
                icon={<HourglassBottomIcon />}
                accentColor="#B45309"
              />
            </Grid>
            <Grid item xs={12} sm={6} lg={3}>
              <StatCard
                title="Unpaid Fee Amount"
                value={formatCurrency(kpis.unpaidAmount)}
                subtitle="Students with zero payments"
                icon={<ErrorOutlineIcon />}
                accentColor="#B91C1C"
              />
            </Grid>
          </Grid>

          <Grid container spacing={3} sx={{ mb: 3 }}>
            <Grid item xs={12}>
              <Card>
                <CardContent sx={{ p: 3 }}>
                  <Box
                    sx={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      mb: 2,
                      flexWrap: 'wrap',
                      gap: 1,
                    }}
                  >
                    <Box>
                      <AppTypography variant="h6">
                        {chartMode === 'monthly' ? 'Class-wise Fee Collection Chart' : 'Academic Year Fee Collection Chart'}
                      </AppTypography>
                      <AppTypography variant="body2" muted>
                        Collected vs. pending fee volume from live database ledgers
                      </AppTypography>
                    </Box>
                    <ToggleButtonGroup
                      size="small"
                      exclusive
                      value={chartMode}
                      onChange={(_, val) => val && setChartMode(val)}
                    >
                      <ToggleButton value="monthly">By Class</ToggleButton>
                      <ToggleButton value="yearly">By Year</ToggleButton>
                    </ToggleButtonGroup>
                  </Box>
                  <SimpleBarChart
                    data={chartData}
                    primaryLabel="Collected"
                    secondaryLabel={chartMode === 'monthly' ? 'Pending' : 'Remaining'}
                  />
                </CardContent>
              </Card>
            </Grid>
          </Grid>

          <Grid container spacing={3}>
            <Grid item xs={12} lg={6}>
              <Card>
                <CardContent sx={{ p: 3 }}>
                  <AppTypography variant="h6" gutterBottom>
                    Admin-wise Collection Reports
                  </AppTypography>
                  <AppTable
                    columns={collectionColumns}
                    rows={adminReport}
                    rowKey={(row) => String(row.adminId)}
                  />
                </CardContent>
              </Card>
            </Grid>

            <Grid item xs={12} lg={6}>
              <Card>
                <CardContent sx={{ p: 3 }}>
                  <AppTypography variant="h6" gutterBottom>
                    Admin-wise Student Reports
                  </AppTypography>
                  <AppTable
                    columns={studentReportColumns}
                    rows={adminReport}
                    rowKey={(row) => String(row.adminId)}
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
