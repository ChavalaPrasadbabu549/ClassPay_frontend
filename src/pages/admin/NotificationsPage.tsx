import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Box, Card, CardContent, CircularProgress, Grid, Stack } from '@mui/material';
import RefreshIcon from '@mui/icons-material/Refresh';
import SendOutlinedIcon from '@mui/icons-material/SendOutlined';
import {
  AppButton,
  AppMultiAutocomplete,
  AppSelect,
  AppTable,
  AppTextField,
  AppTypography,
  StatusChip,
  TableColumn,
} from '../../components';
import { ApiReminderLog, ApiStudentFeeRow, feeService } from '../../services/feeService';
import { formatCurrency } from '../../utils/formatters';

function formatSentAt(value?: string): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString();
}

export const NotificationsPage: React.FC = () => {
  const [feeAccounts, setFeeAccounts] = useState<ApiStudentFeeRow[]>([]);
  const [reminders, setReminders] = useState<ApiReminderLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');

  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [channel, setChannel] = useState<'Email' | 'SMS' | 'Email & SMS'>('Email & SMS');
  const [subject, setSubject] = useState('Fee Due Reminder — Action Required');
  const [message, setMessage] = useState(
    'Dear Parent/Student, kindly clear your pending class fee before the due date.',
  );
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadStudents = useCallback(async () => {
    const res = await feeService.getFeeAccounts({ limit: 200 });
    if (res.ok && res.data) {
      setFeeAccounts(res.data);
      setSelectedStudentIds((prev) => {
        if (prev.length > 0) return prev;
        const firstPending = res.data!.find((a) => a.student && a.pendingAmount > 0)?.student?._id;
        return firstPending ? [firstPending] : [];
      });
    }
  }, []);

  const loadReminders = useCallback(async () => {
    setLoading(true);
    const res = await feeService.getReminders({
      page,
      limit,
      search: search.trim() || undefined,
    });
    if (res.ok && res.data) {
      setReminders(res.data);
      setTotal(res.pagination?.total ?? res.data.length);
    } else {
      setFeedback({ type: 'error', text: res.message });
    }
    setLoading(false);
  }, [page, limit, search]);

  useEffect(() => {
    loadStudents();
  }, [loadStudents]);

  useEffect(() => {
    loadReminders();
  }, [loadReminders]);

  const studentOptions = useMemo(
    () =>
      feeAccounts
        .filter((acc) => acc.student)
        .map((acc) => ({
          value: acc.student!._id,
          label: `${acc.student!.name} (${acc.student!.studentId})`,
          secondaryLabel: `${acc.classId?.name ?? ''} • Pending: ${formatCurrency(acc.pendingAmount)}`,
        })),
    [feeAccounts],
  );

  const pendingStudentIds = useMemo(
    () =>
      feeAccounts
        .filter((acc) => acc.student && acc.pendingAmount > 0)
        .map((acc) => acc.student!._id),
    [feeAccounts],
  );

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedStudentIds.length === 0) return;

    setSending(true);
    setFeedback(null);

    if (selectedStudentIds.length === 1) {
      const res = await feeService.sendReminder({
        studentId: selectedStudentIds[0],
        channel,
        subject: subject.trim(),
        message: message.trim(),
      });
      setSending(false);
      setFeedback({ type: res.ok ? 'success' : 'error', text: res.message });
      if (res.ok) await loadReminders();
      return;
    }

    const res = await feeService.sendBulkReminders({
      studentIds: selectedStudentIds,
      channel,
      subject: subject.trim(),
      message: message.trim(),
    });
    setSending(false);
    if (!res.ok) {
      setFeedback({ type: 'error', text: res.message });
      return;
    }

    const firstFailure = res.data?.failed?.[0];
    setFeedback({
      type: res.data?.failed?.length ? 'error' : 'success',
      text: firstFailure ? `${res.message} (${firstFailure.studentId}: ${firstFailure.reason})` : res.message,
    });
    await loadReminders();
  };

  const logColumns: TableColumn<ApiReminderLog>[] = [
    {
      id: 'sentAt',
      label: 'Sent At',
      render: (n) => <Box sx={{ whiteSpace: 'nowrap' }}>{formatSentAt(n.sentAt)}</Box>,
    },
    {
      id: 'student',
      label: 'Student',
      render: (n) => (
        <Box>
          <AppTypography variant="body2" fontWeight={600}>
            {n.student?.name ?? 'Unknown Student'}
          </AppTypography>
          <AppTypography variant="caption" muted>
            {n.student?.studentId ?? ''}
          </AppTypography>
        </Box>
      ),
    },
    { id: 'channel', label: 'Channel', render: (n) => n.channel },
    { id: 'subject', label: 'Subject', render: (n) => n.subject },
    { id: 'status', label: 'Status', render: () => <StatusChip label="Delivered" /> },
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
          <AppTypography variant="h5">Notifications &amp; Fee Reminders</AppTypography>
          <AppTypography variant="body2" muted>
            Dispatch automated Email and SMS fee reminders to one student or multiple selected students.
          </AppTypography>
        </Box>
        <AppButton variant="outlined" startIcon={<RefreshIcon />} onClick={loadReminders} disabled={loading}>
          Refresh
        </AppButton>
      </Stack>

      {feedback && (
        <Alert severity={feedback.type} sx={{ mb: 2.5 }} onClose={() => setFeedback(null)}>
          {feedback.text}
        </Alert>
      )}

      <Grid container spacing={3}>
        <Grid item xs={12} md={5}>
          <Card sx={{ height: { xs: 'auto', md: 500 }, display: 'flex', flexDirection: 'column' }}>
            <CardContent sx={{ p: 3, display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
              <AppTypography variant="h6" gutterBottom>
                Send Payment Reminder
              </AppTypography>
              <Box
                component="form"
                onSubmit={handleSend}
                sx={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}
              >
                <Box sx={{ flex: 1, minHeight: 0, overflowY: 'auto', pr: 0.5 }}>
                  <Stack spacing={2}>
                    <Box>
                      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 0.75 }}>
                        <AppTypography variant="caption" muted>
                          {selectedStudentIds.length} recipient(s) selected
                        </AppTypography>
                        <Stack direction="row" spacing={0.5}>
                          <AppButton
                            size="small"
                            onClick={() => setSelectedStudentIds(pendingStudentIds)}
                            disabled={pendingStudentIds.length === 0}
                          >
                            Select All Pending ({pendingStudentIds.length})
                          </AppButton>
                          {selectedStudentIds.length > 0 && (
                            <AppButton size="small" color="inherit" onClick={() => setSelectedStudentIds([])}>
                              Clear
                            </AppButton>
                          )}
                        </Stack>
                      </Stack>

                      <AppMultiAutocomplete
                        size="small"
                        label="Recipient Student(s)"
                        placeholder="Select one or more students..."
                        options={studentOptions}
                        value={selectedStudentIds}
                        onChange={setSelectedStudentIds}
                      />
                    </Box>

                    <AppSelect
                      size="small"
                      label="Channel"
                      value={channel}
                      onChange={setChannel}
                      options={[
                        { label: 'Email', value: 'Email' },
                        { label: 'SMS', value: 'SMS' },
                        { label: 'Email & SMS', value: 'Email & SMS' },
                      ]}
                    />
                    <AppTextField
                      size="small"
                      label="Subject"
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      required
                    />
                    <AppTextField
                      size="small"
                      label="Reminder Message"
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      multiline
                      rows={3}
                      required
                    />
                  </Stack>
                </Box>
                <Box sx={{ pt: 2 }}>
                  <AppButton
                    type="submit"
                    fullWidth
                    variant="contained"
                    startIcon={<SendOutlinedIcon />}
                    disabled={selectedStudentIds.length === 0 || sending}
                    loading={sending}
                  >
                    {sending
                      ? 'Sending...'
                      : selectedStudentIds.length > 1
                        ? `Send to ${selectedStudentIds.length} Students`
                        : 'Send Reminder'}
                  </AppButton>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={7}>
          <Card sx={{ height: { xs: 'auto', md: 500 }, display: 'flex', flexDirection: 'column' }}>
            <CardContent sx={{ p: 3, display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
              <Stack
                direction={{ xs: 'column', sm: 'row' }}
                justifyContent="space-between"
                alignItems={{ sm: 'center' }}
                spacing={2}
                sx={{ mb: 2 }}
              >
                <AppTypography variant="h6">Sent Reminder Log ({total})</AppTypography>
                <AppTextField
                  size="small"
                  fullWidth={false}
                  placeholder="Search student or subject..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  sx={{ minWidth: 220 }}
                />
              </Stack>

              {loading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', py: 5, flex: 1, alignItems: 'center' }}>
                  <CircularProgress size={28} />
                </Box>
              ) : (
                <AppTable
                  columns={logColumns}
                  rows={reminders}
                  rowKey={(n) => n._id}
                  emptyMessage="No notifications sent yet."
                  stickyHeader
                  maxHeight="100%"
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
        </Grid>
      </Grid>
    </Box>
  );
};
