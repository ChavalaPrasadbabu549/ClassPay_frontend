import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  IconButton,
  Stack,
  Switch,
  Tooltip,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import KeyOutlinedIcon from '@mui/icons-material/KeyOutlined';
import HistoryOutlinedIcon from '@mui/icons-material/HistoryOutlined';
import AssessmentOutlinedIcon from '@mui/icons-material/AssessmentOutlined';
import RefreshIcon from '@mui/icons-material/Refresh';
import {
  AppButton,
  AppDialog,
  AppMultiAutocomplete,
  AppSelect,
  AppTable,
  AppTextField,
  AppTypography,
  StatusChip,
  TableColumn,
} from '../../components';
import {
  adminService,
  ApiAdmin,
  ApiAdminWiseReportItem,
  ApiClassRecord,
  ApiLoginActivity,
} from '../../services/adminService';
import { formatCurrency } from '../../utils/formatters';

// function formatIsoDate(value?: string): string {
//   if (!value) return '—';
//   const d = new Date(value);
//   if (Number.isNaN(d.getTime())) return value;
//   return d.toISOString().slice(0, 10);
// }

function formatDateTime(value?: string): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString();
}

export const AdminManagementPage: React.FC = () => {
  const [admins, setAdmins] = useState<ApiAdmin[]>([]);
  const [classes, setClasses] = useState<ApiClassRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Active' | 'Inactive'>('All');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [total, setTotal] = useState(0);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingAdmin, setEditingAdmin] = useState<ApiAdmin | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [assignedClassIds, setAssignedClassIds] = useState<string[]>([]);

  const [resetTarget, setResetTarget] = useState<ApiAdmin | null>(null);
  const [resetPwdValue, setResetPwdValue] = useState('');

  const [activityTarget, setActivityTarget] = useState<ApiAdmin | null>(null);
  const [activityRows, setActivityRows] = useState<ApiLoginActivity[]>([]);
  const [activityLoading, setActivityLoading] = useState(false);

  const [reportTarget, setReportTarget] = useState<ApiAdmin | null>(null);
  const [reportData, setReportData] = useState<ApiAdminWiseReportItem | null>(null);
  const [reportLoading, setReportLoading] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    const [adminsRes, classesRes] = await Promise.all([
      adminService.getAdmins({
        page,
        limit,
        search: search.trim() || undefined,
        status: statusFilter,
      }),
      adminService.getClasses({ limit: 100 }),
    ]);
    if (adminsRes.ok && adminsRes.data) {
      setAdmins(adminsRes.data);
      setTotal(adminsRes.pagination?.total ?? adminsRes.data.length);
    } else {
      setFeedback({ type: 'error', text: adminsRes.message });
    }
    if (classesRes.ok && classesRes.data) {
      setClasses(classesRes.data);
    }
    setLoading(false);
  }, [page, limit, search, statusFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const classOptions = useMemo(
    () =>
      classes.map((cls) => ({
        value: cls._id,
        label: `${cls.name} (${cls.classCode})`,
        secondaryLabel: `${cls.academicYear} • ${formatCurrency(cls.feeAmount)}`,
      })),
    [classes],
  );

  const openCreate = () => {
    setEditingAdmin(null);
    setName('');
    setEmail('');
    setMobile('');
    setPassword('');
    setAssignedClassIds([]);
    setFormOpen(true);
  };

  const openEdit = (admin: ApiAdmin) => {
    setEditingAdmin(admin);
    setName(admin.name);
    setEmail(admin.email);
    setMobile(admin.mobile);
    setPassword('');
    setAssignedClassIds((admin.assignedClasses || []).map((c) => c._id));
    setFormOpen(true);
  };

  const handleSaveAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);

    const res = editingAdmin
      ? await adminService.updateAdmin(editingAdmin._id, {
        name: name.trim(),
        email: email.trim(),
        mobile: mobile.trim(),
        assignedClasses: assignedClassIds,
      })
      : await adminService.createAdmin({
        name: name.trim(),
        email: email.trim(),
        mobile: mobile.trim(),
        password,
        assignedClasses: assignedClassIds,
      });

    setBusy(false);
    if (!res.ok) {
      setFeedback({ type: 'error', text: res.message });
      return;
    }

    setFeedback({
      type: 'success',
      text: editingAdmin
        ? `Admin ${res.data?.name ?? name} updated successfully.`
        : `Admin ${res.data?.name ?? name} created successfully.`,
    });
    setFormOpen(false);
    await loadData();
  };

  const handleToggleStatus = async (admin: ApiAdmin) => {
    const nextStatus = admin.status === 'Active' ? 'Inactive' : 'Active';
    setBusy(true);
    const res = await adminService.toggleAdminStatus(admin._id, nextStatus);
    setBusy(false);
    if (!res.ok || !res.data) {
      setFeedback({ type: 'error', text: res.message });
      return;
    }
    setAdmins((prev) => prev.map((a) => (a._id === admin._id ? res.data! : a)));
    setFeedback({ type: 'success', text: `${admin.name} marked as ${nextStatus}.` });
  };

  const handleDelete = async (admin: ApiAdmin) => {
    setBusy(true);
    const res = await adminService.deleteAdmin(admin._id);
    setBusy(false);
    if (!res.ok) {
      setFeedback({ type: 'error', text: res.message });
      return;
    }
    setAdmins((prev) => prev.filter((a) => a._id !== admin._id));
    setFeedback({ type: 'success', text: res.message });
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    setBusy(true);
    const res = await adminService.resetAdminPassword(resetTarget._id, resetPwdValue);
    setBusy(false);
    setFeedback({ type: res.ok ? 'success' : 'error', text: res.message });
    if (res.ok) {
      setResetTarget(null);
      setResetPwdValue('');
    }
  };

  const openActivityDialog = async (admin: ApiAdmin) => {
    setActivityTarget(admin);
    setActivityRows(admin.loginActivity ?? []);
    setActivityLoading(true);
    const res = await adminService.getAdminLoginActivity(admin._id);
    setActivityLoading(false);
    if (res.ok && res.data) {
      setActivityRows(res.data);
    }
  };

  const openReportDialog = async (admin: ApiAdmin) => {
    setReportTarget(admin);
    setReportData(null);
    setReportLoading(true);
    const res = await adminService.getAdminWiseReport();
    setReportLoading(false);
    if (res.ok && res.data) {
      const matched = res.data.find((r) => String(r.adminId) === String(admin._id)) ?? null;
      setReportData(matched);
    } else {
      setFeedback({ type: 'error', text: res.message });
    }
  };

  const adminColumns: TableColumn<ApiAdmin>[] = [
    {
      id: 'id',
      label: 'Admin ID',
      render: (admin) => (
        <AppTypography variant="body2" bold>
          {admin.adminCode || admin._id}
        </AppTypography>
      ),
    },
    {
      id: 'name',
      label: 'Name & Contact',
      render: (admin) => (
        <Box>
          <AppTypography variant="body2" fontWeight={600}>
            {admin.name}
          </AppTypography>
          <AppTypography variant="caption" muted display="block">
            {admin.email} • {admin.mobile}
          </AppTypography>
        </Box>
      ),
    },
    // {
    //   id: 'security',
    //   label: 'Password',
    //   render: () => <Chip label="Protected (bcrypt)" size="small" variant="outlined" />,
    // },
    {
      id: 'classes',
      label: 'Assigned Classes',
      render: (admin) => (
        <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
          {(admin.assignedClasses || []).length === 0 ? (
            <AppTypography variant="caption" muted>
              None assigned
            </AppTypography>
          ) : (
            admin.assignedClasses.map((cls) => (
              <Chip
                key={cls._id}
                label={cls.classCode ? `${cls.classCode} — ${cls.name}` : cls.name}
                size="small"
                color="primary"
                variant="outlined"
              />
            ))
          )}
        </Stack>
      ),
    },
    {
      id: 'status',
      label: 'Status',
      render: (admin) => (
        <Stack direction="row" spacing={1} alignItems="center">
          <Switch
            size="small"
            checked={admin.status === 'Active'}
            disabled={busy}
            onChange={() => handleToggleStatus(admin)}
          />
          <StatusChip label={admin.status} />
        </Stack>
      ),
    },
    // {
    //   id: 'dates',
    //   label: 'Created / Updated',
    //   render: (admin) => (
    //     <Box>
    //       <AppTypography variant="caption" display="block">
    //         Created: {formatIsoDate(admin.createdAt)}
    //       </AppTypography>
    //       <AppTypography variant="caption" muted>
    //         Updated: {formatIsoDate(admin.updatedAt)}
    //       </AppTypography>
    //     </Box>
    //   ),
    // },
    {
      id: 'actions',
      label: 'Actions',
      align: 'center',
      render: (admin) => (
        <Stack direction="row" spacing={0.5} justifyContent="flex-end">
          <Tooltip title="Edit & Assign Classes">
            <IconButton size="small" disabled={busy} onClick={() => openEdit(admin)}>
              <EditOutlinedIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="Reset Password">
            <IconButton size="small" disabled={busy} onClick={() => setResetTarget(admin)}>
              <KeyOutlinedIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="Login Activity">
            <IconButton size="small" onClick={() => openActivityDialog(admin)}>
              <HistoryOutlinedIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="Admin Report">
            <IconButton size="small" color="primary" onClick={() => openReportDialog(admin)}>
              <AssessmentOutlinedIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="Delete Admin (Safeguarded)">
            <IconButton size="small" color="error" disabled={busy} onClick={() => handleDelete(admin)}>
              <DeleteOutlineIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Stack>
      ),
    },
  ];

  const activityColumns: TableColumn<ApiLoginActivity>[] = [
    { id: 'timestamp', label: 'Timestamp', render: (act) => formatDateTime(act.timestamp) },
    { id: 'device', label: 'Device', render: (act) => act.device || '—' },
    { id: 'ip', label: 'IP Address', render: (act) => act.ipAddress || '—' },
    { id: 'status', label: 'Status', render: (act) => <StatusChip label={act.status} /> },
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
          <AppTypography variant="h5">Admin Management</AppTypography>
          <AppTypography variant="body2" muted>
            Create class admins, assign classes, inspect login activity, and enforce deletion safeguards.
          </AppTypography>
        </Box>
        <Stack direction="row" spacing={1.5}>
          <AppButton variant="outlined" startIcon={<RefreshIcon />} onClick={loadData} disabled={loading}>
            Refresh
          </AppButton>
          <AppButton variant="contained" startIcon={<AddIcon />} onClick={openCreate}>
            Create Admin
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
              placeholder="Search by Admin ID, name, or email..."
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
                { label: 'Active', value: 'Active' },
                { label: 'Inactive', value: 'Inactive' },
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
              columns={adminColumns}
              rows={admins}
              rowKey={(admin) => admin._id}
              emptyMessage="No matching admins found."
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
        title={editingAdmin ? `Update ${editingAdmin.name}` : 'Create New Admin'}
        onSubmit={handleSaveAdmin}
        submitLabel={busy ? 'Saving...' : editingAdmin ? 'Save Changes' : 'Create Admin'}
      >
        <Stack spacing={2} sx={{ mt: 0.5 }}>
          <AppTextField label="Full Name" value={name} onChange={(e) => setName(e.target.value)} required />
          <AppTextField
            label="Email Address"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <AppTextField label="Mobile Number" value={mobile} onChange={(e) => setMobile(e.target.value)} required />
          {!editingAdmin && (
            <AppTextField
              label="Initial Password (min 6 chars, stored hashed)"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          )}
          <AppMultiAutocomplete
            label="Assign Classes"
            placeholder="Select classes..."
            options={classOptions}
            value={assignedClassIds}
            onChange={setAssignedClassIds}
          />
        </Stack>
      </AppDialog>

      <AppDialog
        open={Boolean(resetTarget)}
        onClose={() => !busy && setResetTarget(null)}
        title={`Reset Password — ${resetTarget?.name ?? ''}`}
        onSubmit={handleResetPassword}
        submitLabel={busy ? 'Resetting...' : 'Reset Password'}
        submitColor="warning"
      >
        <AppTextField
          label="New Password (min 6 chars)"
          type="password"
          value={resetPwdValue}
          onChange={(e) => setResetPwdValue(e.target.value)}
          required
          sx={{ mt: 0.5 }}
        />
      </AppDialog>

      <AppDialog
        open={Boolean(activityTarget)}
        onClose={() => setActivityTarget(null)}
        maxWidth="md"
        title={`Login Activity — ${activityTarget?.name ?? ''}`}
        actions={<AppButton onClick={() => setActivityTarget(null)}>Close</AppButton>}
      >
        {activityLoading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
            <CircularProgress size={26} />
          </Box>
        ) : (
          <AppTable
            columns={activityColumns}
            rows={activityRows}
            rowKey={(act) => act._id || `${act.timestamp}-${act.device || ''}-${act.status}`}
            emptyMessage="No login activity recorded yet."
          />
        )}
      </AppDialog>

      <AppDialog
        open={Boolean(reportTarget)}
        onClose={() => setReportTarget(null)}
        maxWidth="sm"
        title={`Admin-Specific Report — ${reportTarget?.name ?? ''}`}
        actions={<AppButton onClick={() => setReportTarget(null)}>Close</AppButton>}
      >
        {reportLoading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
            <CircularProgress size={26} />
          </Box>
        ) : (
          <Stack spacing={2} sx={{ mt: 0.5 }}>
            <Alert severity="info">
              Classes Assigned: <strong>{reportData?.totalClasses ?? reportTarget?.assignedClasses.length ?? 0}</strong>{' '}
              | Students: <strong>{reportData?.totalStudents ?? 0}</strong>
            </Alert>
            <Stack direction="row" spacing={2}>
              <Card variant="outlined" sx={{ flex: 1, p: 2 }}>
                <AppTypography variant="caption" muted>
                  Collected
                </AppTypography>
                <AppTypography variant="h6" color="success.main" tabularNums>
                  {formatCurrency(reportData?.collectedAmount ?? 0)}
                </AppTypography>
              </Card>
              <Card variant="outlined" sx={{ flex: 1, p: 2 }}>
                <AppTypography variant="caption" muted>
                  Pending / Unpaid
                </AppTypography>
                <AppTypography variant="h6" color="warning.main" tabularNums>
                  {formatCurrency(reportData?.pendingAmount ?? 0)}
                </AppTypography>
              </Card>
            </Stack>
            <AppTypography variant="subtitle2">Assigned Classes</AppTypography>
            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
              {(reportTarget?.assignedClasses || []).length === 0 ? (
                <AppTypography variant="caption" muted>
                  No classes assigned yet.
                </AppTypography>
              ) : (
                reportTarget?.assignedClasses.map((c) => (
                  <Chip key={c._id} label={`${c.name} (${c.classCode})`} variant="outlined" />
                ))
              )}
            </Stack>
          </Stack>
        )}
      </AppDialog>
    </Box>
  );
};
