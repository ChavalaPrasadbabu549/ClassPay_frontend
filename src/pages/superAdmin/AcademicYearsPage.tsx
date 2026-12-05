import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Box, Card, CardContent, Chip, CircularProgress, Stack } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import RefreshIcon from '@mui/icons-material/Refresh';
import {
  AppButton,
  AppDatePicker,
  AppDialog,
  AppSelect,
  AppTable,
  AppTypography,
  StatusChip,
  TableColumn,
} from '../../components';
import { ApiAcademicYear, superAdminService } from '../../services/superAdminService';

const ACADEMIC_YEAR_OPTIONS = [
  '2026-2027',
  '2027-2028',
  '2028-2029',
  '2029-2030',
  '2030-2031',
  '2031-2032',
  '2032-2033',
  '2033-2034',
  '2034-2035',
  '2035-2036',
].map((yr) => ({ label: yr, value: yr }));

function toDateInput(value?: string): string {
  if (!value) return '—';
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toISOString().slice(0, 10);
}

export const AcademicYearsPage: React.FC = () => {
  const [academicYears, setAcademicYears] = useState<ApiAcademicYear[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [total, setTotal] = useState(0);

  const [open, setOpen] = useState(false);
  const [label, setLabel] = useState('2027-2028');
  const [startDate, setStartDate] = useState('2027-06-01');
  const [endDate, setEndDate] = useState('2028-04-30');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadAcademicYears = useCallback(async () => {
    setLoading(true);
    const res = await superAdminService.getAcademicYears({ page, limit });
    if (res.ok && res.data) {
      setAcademicYears(res.data);
      setTotal(res.pagination?.total ?? res.data.length);
    } else {
      setFeedback({ type: 'error', text: res.message });
    }
    setLoading(false);
  }, [page, limit]);

  useEffect(() => {
    loadAcademicYears();
  }, [loadAcademicYears]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    const res = await superAdminService.createAcademicYear({
      label: label.trim(),
      startDate,
      endDate,
    });
    setBusy(false);

    if (!res.ok) {
      setFeedback({ type: 'error', text: res.message });
      return;
    }

    setFeedback({ type: 'success', text: `Academic year ${res.data?.label ?? label} added.` });
    setOpen(false);
    await loadAcademicYears();
  };

  const handleSetCurrent = async (ay: ApiAcademicYear) => {
    setBusy(true);
    setFeedback(null);
    const res = await superAdminService.setCurrentAcademicYear(ay._id);
    setBusy(false);

    if (!res.ok) {
      setFeedback({ type: 'error', text: res.message });
      return;
    }

    setFeedback({ type: 'success', text: `Switched active academic year to ${ay.label}.` });
    await loadAcademicYears();
  };

  const columns: TableColumn<ApiAcademicYear>[] = [
    { id: 'id', label: 'ID', render: (ay) => ay.yearCode || ay._id },
    { id: 'label', label: 'Academic Year', render: (ay) => <AppTypography bold>{ay.label}</AppTypography> },
    { id: 'start', label: 'Start Date', render: (ay) => toDateInput(ay.startDate) },
    { id: 'end', label: 'End Date', render: (ay) => toDateInput(ay.endDate) },
    { id: 'status', label: 'Status', render: (ay) => <StatusChip label={ay.status} /> },
    {
      id: 'active',
      label: 'Active Session',
      align: 'right',
      render: (ay) =>
        ay.isCurrent ? (
          <Chip label="Current Active Year" color="primary" size="small" />
        ) : (
          <AppButton
            size="small"
            variant="outlined"
            disabled={busy}
            onClick={() => handleSetCurrent(ay)}
          >
            Set as Current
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
          <AppTypography variant="h5">Academic Year Management</AppTypography>
          <AppTypography variant="body2" muted>
            Maintain multi-year billing cycles and switch the active academic session.
          </AppTypography>
        </Box>
        <Stack direction="row" spacing={1.5}>
          <AppButton variant="outlined" startIcon={<RefreshIcon />} onClick={loadAcademicYears} disabled={loading}>
            Refresh
          </AppButton>
          <AppButton variant="contained" startIcon={<AddIcon />} onClick={() => setOpen(true)}>
            Add Academic Year
          </AppButton>
        </Stack>
      </Stack>

      {feedback && (
        <Alert severity={feedback.type} sx={{ mb: 2 }} onClose={() => setFeedback(null)}>
          {feedback.text}
        </Alert>
      )}

      <Card>
        <CardContent>
          {loading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 5 }}>
              <CircularProgress size={28} />
            </Box>
          ) : (
            <AppTable
              columns={columns}
              rows={academicYears}
              rowKey={(ay) => ay._id}
              emptyMessage="No academic years configured."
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
        onClose={() => !busy && setOpen(false)}
        title="New Academic Year"
        onSubmit={handleAdd}
        submitLabel={busy ? 'Creating...' : 'Create'}
      >
        <Stack spacing={2} sx={{ mt: 0.5 }}>
          <AppSelect
            label="Academic Year"
            value={label}
            onChange={(nextLabel) => {
              setLabel(nextLabel);
              const [startYr, endYr] = nextLabel.split('-');
              if (startYr && endYr) {
                setStartDate(`${startYr}-06-01`);
                setEndDate(`${endYr}-04-30`);
              }
            }}
            options={ACADEMIC_YEAR_OPTIONS}
          />
          <AppDatePicker label="Start Date" value={startDate} onChange={setStartDate} required />
          <AppDatePicker label="End Date" value={endDate} onChange={setEndDate} minDate={startDate} required />
        </Stack>
      </AppDialog>
    </Box>
  );
};
