import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Card,
  CardContent,
  CircularProgress,
  IconButton,
  Stack,
  Switch,
  Tooltip,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import PeopleOutlineIcon from '@mui/icons-material/PeopleOutline';
import AssessmentOutlinedIcon from '@mui/icons-material/AssessmentOutlined';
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
import { useClassPay } from '../../context/ClassPayContext';
import { adminService, ApiAdmin } from '../../services/adminService';
import {
  ApiClass,
  ApiClassFeeReport,
  ApiClassFeeRow,
  ApiClassStudent,
  ApiClassWiseReportItem,
  classService,
} from '../../services/classService';
import { formatCurrency } from '../../utils/formatters';

function toDateInput(value?: string): string {
  if (!value) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toISOString().slice(0, 10);
}

export const SuperAdminClassesPage: React.FC = () => {
  const { academicYears } = useClassPay();

  const [classes, setClasses] = useState<ApiClass[]>([]);
  const [admins, setAdmins] = useState<ApiAdmin[]>([]);
  const [reportMap, setReportMap] = useState<Record<string, ApiClassWiseReportItem>>({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Active' | 'Inactive'>('All');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [total, setTotal] = useState(0);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ApiClass | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [academicYear, setAcademicYear] = useState('2026-2027');
  const [feeAmount, setFeeAmount] = useState(20000);
  const [startDate, setStartDate] = useState('2026-06-01');
  const [endDate, setEndDate] = useState('2027-03-31');
  const [assignedAdminId, setAssignedAdminId] = useState<string>('');

  const [viewStudentsClass, setViewStudentsClass] = useState<ApiClass | null>(null);
  const [classStudents, setClassStudents] = useState<ApiClassStudent[]>([]);
  const [studentsLoading, setStudentsLoading] = useState(false);

  const [viewFeeClass, setViewFeeClass] = useState<ApiClass | null>(null);
  const [classFeeReport, setClassFeeReport] = useState<ApiClassFeeReport | null>(null);
  const [feeLoading, setFeeLoading] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    const [classesRes, adminsRes, reportRes] = await Promise.all([
      classService.getClasses({
        page,
        limit,
        search: search.trim() || undefined,
        status: statusFilter,
      }),
      adminService.getAdmins({ limit: 100 }),
      classService.getClassWiseReport(),
    ]);

    if (classesRes.ok && classesRes.data) {
      setClasses(classesRes.data);
      setTotal(classesRes.pagination?.total ?? classesRes.data.length);
    } else {
      setFeedback({ type: 'error', text: classesRes.message });
    }

    if (adminsRes.ok && adminsRes.data) {
      setAdmins(adminsRes.data);
    }

    if (reportRes.ok && reportRes.data) {
      const nextMap: Record<string, ApiClassWiseReportItem> = {};
      for (const item of reportRes.data) {
        nextMap[String(item.classId)] = item;
      }
      setReportMap(nextMap);
    }

    setLoading(false);
  }, [page, limit, search, statusFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const academicYearOptions = useMemo(() => {
    const labels = new Set<string>(['2025-2026', '2026-2027', '2027-2028']);
    academicYears.forEach((ay) => labels.add(ay.label));
    classes.forEach((c) => {
      if (c.academicYear) labels.add(c.academicYear);
    });
    return Array.from(labels)
      .sort()
      .map((label) => ({ label, value: label }));
  }, [academicYears, classes]);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setDescription('');
    setAcademicYear('2026-2027');
    setFeeAmount(20000);
    setStartDate('2026-06-01');
    setEndDate('2027-03-31');
    setAssignedAdminId('');
    setFormOpen(true);
  };

  const openEdit = (cls: ApiClass) => {
    setEditing(cls);
    setName(cls.name);
    setDescription(cls.description || '');
    setAcademicYear(cls.academicYear);
    setFeeAmount(cls.feeAmount);
    setStartDate(toDateInput(cls.startDate));
    setEndDate(toDateInput(cls.endDate));
    setAssignedAdminId(cls.assignedAdmin?._id ?? '');
    setFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);

    const res = editing
      ? await classService.updateClass(editing._id, {
          name: name.trim(),
          description: description.trim(),
          academicYear,
          feeAmount: Number(feeAmount),
          startDate,
          endDate,
          assignedAdmin: assignedAdminId || null,
        })
      : await classService.createClass({
          name: name.trim(),
          description: description.trim(),
          academicYear,
          feeAmount: Number(feeAmount),
          startDate,
          endDate,
          ...(assignedAdminId ? { assignedAdmin: assignedAdminId } : {}),
        });

    setBusy(false);
    if (!res.ok) {
      setFeedback({ type: 'error', text: res.message });
      return;
    }

    setFeedback({
      type: 'success',
      text: editing
        ? `Class ${res.data?.name ?? name} updated successfully.`
        : `Class ${res.data?.name ?? name} (${res.data?.classCode ?? ''}) created successfully.`,
    });
    setFormOpen(false);
    await loadData();
  };

  const handleToggleStatus = async (cls: ApiClass) => {
    const nextStatus = cls.status === 'Active' ? 'Inactive' : 'Active';
    setBusy(true);
    const res = await classService.toggleClassStatus(cls._id, nextStatus);
    setBusy(false);
    if (!res.ok || !res.data) {
      setFeedback({ type: 'error', text: res.message });
      return;
    }
    setClasses((prev) => prev.map((c) => (c._id === cls._id ? res.data! : c)));
    setFeedback({ type: 'success', text: `Class ${cls.name} marked as ${nextStatus}.` });
  };

  const handleDelete = async (cls: ApiClass) => {
    setBusy(true);
    const res = await classService.deleteClass(cls._id);
    setBusy(false);
    if (!res.ok) {
      setFeedback({ type: 'error', text: res.message });
      return;
    }
    setClasses((prev) => prev.filter((c) => c._id !== cls._id));
    setFeedback({ type: 'success', text: res.message });
  };

  const openStudentsModal = async (cls: ApiClass) => {
    setViewStudentsClass(cls);
    setClassStudents([]);
    setStudentsLoading(true);
    const res = await classService.getStudentsInClass(cls._id);
    setStudentsLoading(false);
    if (res.ok && res.data) {
      setClassStudents(res.data);
    } else {
      setFeedback({ type: 'error', text: res.message });
    }
  };

  const openFeeReportModal = async (cls: ApiClass) => {
    setViewFeeClass(cls);
    setClassFeeReport(null);
    setFeeLoading(true);
    const res = await classService.getClassFeeReport(cls._id);
    setFeeLoading(false);
    if (res.ok && res.data) {
      setClassFeeReport(res.data);
    } else {
      setFeedback({ type: 'error', text: res.message });
    }
  };

  const classColumns: TableColumn<ApiClass>[] = [
    {
      id: 'id',
      label: 'Class ID',
      render: (cls) => <AppTypography bold>{cls.classCode || cls._id}</AppTypography>,
    },
    {
      id: 'name',
      label: 'Class Name',
      render: (cls) => (
        <Box>
          <AppTypography variant="body2" fontWeight={600}>
            {cls.name}
          </AppTypography>
          <AppTypography variant="caption" muted>
            {toDateInput(cls.startDate)} to {toDateInput(cls.endDate)}
          </AppTypography>
        </Box>
      ),
    },
    { id: 'year', label: 'Academic Year', render: (cls) => cls.academicYear },
    {
      id: 'fee',
      label: 'Fee Amount',
      render: (cls) => <AppTypography fontWeight={600}>{formatCurrency(cls.feeAmount)}</AppTypography>,
    },
    {
      id: 'admin',
      label: 'Assigned Admin',
      render: (cls) => cls.assignedAdmin?.name ?? 'Unassigned',
    },
    {
      id: 'students',
      label: 'Students',
      render: (cls) => reportMap[cls._id]?.totalStudents ?? 0,
    },
    {
      id: 'status',
      label: 'Status',
      render: (cls) => (
        <Stack direction="row" spacing={1} alignItems="center">
          <Switch
            size="small"
            checked={cls.status === 'Active'}
            disabled={busy}
            onChange={() => handleToggleStatus(cls)}
          />
          <StatusChip label={cls.status} />
        </Stack>
      ),
    },
    {
      id: 'actions',
      label: 'Actions',
      align: 'right',
      render: (cls) => (
        <Stack direction="row" spacing={0.5} justifyContent="flex-end">
          <Tooltip title="View Students">
            <IconButton size="small" onClick={() => openStudentsModal(cls)}>
              <PeopleOutlineIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="Class Fee Report">
            <IconButton size="small" color="primary" onClick={() => openFeeReportModal(cls)}>
              <AssessmentOutlinedIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="Update Class">
            <IconButton size="small" disabled={busy} onClick={() => openEdit(cls)}>
              <EditOutlinedIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="Delete Class (Safe Only)">
            <IconButton size="small" color="error" disabled={busy} onClick={() => handleDelete(cls)}>
              <DeleteOutlineIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Stack>
      ),
    },
  ];

  const classStudentColumns: TableColumn<ApiClassStudent>[] = [
    { id: 'id', label: 'Student ID', render: (s) => s.studentId },
    { id: 'name', label: 'Name', render: (s) => s.name },
    { id: 'mobile', label: 'Mobile', render: (s) => s.mobile },
    { id: 'status', label: 'Status', render: (s) => <StatusChip label={s.status} /> },
  ];

  const classFeeColumns: TableColumn<ApiClassFeeRow>[] = [
    {
      id: 'studentId',
      label: 'Student',
      render: (acc) =>
        acc.student ? `${acc.student.studentId} — ${acc.student.name}` : acc._id,
    },
    { id: 'totalFee', label: 'Total Fee', render: (acc) => formatCurrency(acc.totalFee) },
    { id: 'paid', label: 'Paid', render: (acc) => formatCurrency(acc.paidAmount) },
    { id: 'pending', label: 'Pending', render: (acc) => formatCurrency(acc.pendingAmount) },
    { id: 'status', label: 'Status', render: (acc) => <StatusChip label={acc.status} /> },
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
          <AppTypography variant="h5">Class Management (Institution-Wide)</AppTypography>
          <AppTypography variant="body2" muted>
            Manage classes, assign admins, inspect class-wise enrollments, and view class fee reports.
          </AppTypography>
        </Box>
        <Stack direction="row" spacing={1.5}>
          <AppButton variant="outlined" startIcon={<RefreshIcon />} onClick={loadData} disabled={loading}>
            Refresh
          </AppButton>
          <AppButton variant="contained" startIcon={<AddIcon />} onClick={openCreate}>
            Create Class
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
              placeholder="Search classes by name or ID..."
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
              columns={classColumns}
              rows={classes}
              rowKey={(cls) => cls._id}
              emptyMessage="No classes match your search."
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
        title={editing ? `Edit ${editing.name}` : 'Create New Class'}
        onSubmit={handleSubmit}
        submitLabel={busy ? 'Saving...' : editing ? 'Update Class' : 'Create Class'}
      >
        <Stack spacing={2} sx={{ mt: 0.5 }}>
          <AppTextField label="Class Name" value={name} onChange={(e) => setName(e.target.value)} required />
          <AppTextField
            label="Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            multiline
            rows={2}
          />
          <AppSelect
            label="Academic Year"
            value={academicYear}
            onChange={setAcademicYear}
            options={academicYearOptions}
          />
          <AppTextField
            label="Class Fee Amount (INR)"
            type="number"
            value={feeAmount}
            onChange={(e) => setFeeAmount(Number(e.target.value))}
            required
          />
          <Stack direction="row" spacing={2}>
            <AppDatePicker label="Start Date" value={startDate} onChange={setStartDate} />
            <AppDatePicker label="End Date" value={endDate} onChange={setEndDate} minDate={startDate} />
          </Stack>
          <AppSelect
            label="Assign Admin"
            value={assignedAdminId}
            onChange={setAssignedAdminId}
            options={[
              { label: 'Unassigned', value: '' },
              ...admins.map((a) => ({
                label: `${a.name} (${a.adminCode || a._id})`,
                value: a._id,
              })),
            ]}
          />
        </Stack>
      </AppDialog>

      <AppDialog
        open={Boolean(viewStudentsClass)}
        onClose={() => setViewStudentsClass(null)}
        maxWidth="md"
        title={`Students in ${viewStudentsClass?.name ?? ''}`}
        actions={<AppButton onClick={() => setViewStudentsClass(null)}>Close</AppButton>}
      >
        {studentsLoading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
            <CircularProgress size={26} />
          </Box>
        ) : (
          <AppTable
            columns={classStudentColumns}
            rows={classStudents}
            rowKey={(s) => s._id}
            emptyMessage="No students enrolled in this class."
          />
        )}
      </AppDialog>

      <AppDialog
        open={Boolean(viewFeeClass)}
        onClose={() => setViewFeeClass(null)}
        maxWidth="md"
        title={`Class-Wise Fee Report — ${viewFeeClass?.name ?? ''}`}
        actions={<AppButton onClick={() => setViewFeeClass(null)}>Close</AppButton>}
      >
        {feeLoading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
            <CircularProgress size={26} />
          </Box>
        ) : (
          classFeeReport && (
            <Stack spacing={2} sx={{ mt: 0.5 }}>
              <Stack direction="row" spacing={2}>
                <Card variant="outlined" sx={{ flex: 1, p: 2 }}>
                  <AppTypography variant="caption">Expected</AppTypography>
                  <AppTypography variant="h6" tabularNums>
                    {formatCurrency(classFeeReport.expected)}
                  </AppTypography>
                </Card>
                <Card variant="outlined" sx={{ flex: 1, p: 2 }}>
                  <AppTypography variant="caption">Collected</AppTypography>
                  <AppTypography variant="h6" color="success.main" tabularNums>
                    {formatCurrency(classFeeReport.collected)}
                  </AppTypography>
                </Card>
                <Card variant="outlined" sx={{ flex: 1, p: 2 }}>
                  <AppTypography variant="caption">Pending / Unpaid</AppTypography>
                  <AppTypography variant="h6" color="warning.main" tabularNums>
                    {formatCurrency(classFeeReport.pending)}
                  </AppTypography>
                </Card>
              </Stack>
              <AppTable
                columns={classFeeColumns}
                rows={classFeeReport.rows}
                rowKey={(acc) => acc._id}
                emptyMessage="No student fee accounts in this class."
              />
            </Stack>
          )
        )}
      </AppDialog>
    </Box>
  );
};
