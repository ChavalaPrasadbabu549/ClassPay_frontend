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
import { ApiClass, ApiClassStudent, classService } from '../../services/classService';
import { formatCurrency } from '../../utils/formatters';

function toDateInput(value?: string): string {
  if (!value) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toISOString().slice(0, 10);
}

export const AdminClassesPage: React.FC = () => {
  const { academicYears } = useClassPay();

  const [classes, setClasses] = useState<ApiClass[]>([]);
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

  const [studentModalClass, setStudentModalClass] = useState<ApiClass | null>(null);
  const [classStudents, setClassStudents] = useState<ApiClassStudent[]>([]);
  const [studentsLoading, setStudentsLoading] = useState(false);

  const loadClasses = useCallback(async () => {
    setLoading(true);
    const res = await classService.getClasses({
      page,
      limit,
      search: search.trim() || undefined,
      status: statusFilter,
    });
    if (res.ok && res.data) {
      setClasses(res.data);
      setTotal(res.pagination?.total ?? res.data.length);
    } else {
      setFeedback({ type: 'error', text: res.message });
    }
    setLoading(false);
  }, [page, limit, search, statusFilter]);

  useEffect(() => {
    loadClasses();
  }, [loadClasses]);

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
    setFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);

    const payload = {
      name: name.trim(),
      description: description.trim(),
      academicYear,
      feeAmount: Number(feeAmount),
      startDate,
      endDate,
    };

    const res = editing
      ? await classService.updateClass(editing._id, payload)
      : await classService.createClass(payload);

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
    await loadClasses();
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
    setStudentModalClass(cls);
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

  const classColumns: TableColumn<ApiClass>[] = [
    {
      id: 'id',
      label: 'Class ID',
      render: (cls) => <AppTypography bold>{cls.classCode || cls._id}</AppTypography>,
    },
    {
      id: 'name',
      label: 'Class Name & Description',
      render: (cls) => (
        <Box>
          <AppTypography variant="body2" fontWeight={600}>
            {cls.name}
          </AppTypography>
          <AppTypography variant="caption" muted>
            {cls.description || '—'}
          </AppTypography>
        </Box>
      ),
    },
    { id: 'year', label: 'Academic Year', render: (cls) => cls.academicYear },
    {
      id: 'fee',
      label: 'Fee Amount',
      render: (cls) => <AppTypography bold>{formatCurrency(cls.feeAmount)}</AppTypography>,
    },
    {
      id: 'dates',
      label: 'Start / End Dates',
      render: (cls) => `${toDateInput(cls.startDate)} to ${toDateInput(cls.endDate)}`,
    },
    {
      id: 'admin',
      label: 'Assigned Admin',
      render: (cls) => cls.assignedAdmin?.name ?? 'Unassigned',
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
        <>
          <Tooltip title="View Students in Class">
            <IconButton size="small" onClick={() => openStudentsModal(cls)}>
              <PeopleOutlineIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="Update Class">
            <IconButton size="small" disabled={busy} onClick={() => openEdit(cls)}>
              <EditOutlinedIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="Delete (if no dependent records)">
            <IconButton size="small" color="error" disabled={busy} onClick={() => handleDelete(cls)}>
              <DeleteOutlineIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </>
      ),
    },
  ];

  const classStudentColumns: TableColumn<ApiClassStudent>[] = [
    { id: 'id', label: 'Student ID', render: (s) => s.studentId },
    { id: 'name', label: 'Name', render: (s) => s.name },
    { id: 'email', label: 'Email', render: (s) => s.email },
    { id: 'mobile', label: 'Mobile', render: (s) => s.mobile },
    { id: 'status', label: 'Status', render: (s) => <StatusChip label={s.status} /> },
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
          <AppTypography variant="h5">Class Management</AppTypography>
          <AppTypography variant="body2" muted>
            Create classes, manage fee amounts and schedules, view enrolled students, and safely delete unused classes.
          </AppTypography>
        </Box>
        <Stack direction="row" spacing={1.5}>
          <AppButton variant="outlined" startIcon={<RefreshIcon />} onClick={loadClasses} disabled={loading}>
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
              placeholder="Search classes..."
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
              emptyMessage="No matching classes found."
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
        title={editing ? `Update ${editing.name}` : 'Create Class'}
        onSubmit={handleSave}
        submitLabel={busy ? 'Saving...' : 'Save Class'}
      >
        <Stack spacing={2} sx={{ mt: 0.5 }}>
          <AppTextField label="Class Name" value={name} onChange={(e) => setName(e.target.value)} required />
          <AppTextField
            label="Class Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            multiline
            rows={2}
            required
          />
          <AppSelect
            label="Academic Year"
            value={academicYear}
            onChange={setAcademicYear}
            options={academicYearOptions}
          />
          <AppTextField
            label="Fee Amount (INR)"
            type="number"
            value={feeAmount}
            onChange={(e) => setFeeAmount(Number(e.target.value))}
            required
          />
          <Stack direction="row" spacing={2}>
            <AppDatePicker label="Start Date" value={startDate} onChange={setStartDate} />
            <AppDatePicker label="End Date" value={endDate} onChange={setEndDate} minDate={startDate} />
          </Stack>
        </Stack>
      </AppDialog>

      <AppDialog
        open={Boolean(studentModalClass)}
        onClose={() => setStudentModalClass(null)}
        maxWidth="md"
        title={`Students Inside ${studentModalClass?.name ?? ''}`}
        actions={<AppButton onClick={() => setStudentModalClass(null)}>Close</AppButton>}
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
    </Box>
  );
};
