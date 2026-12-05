import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Box, Card, CardContent, Chip, CircularProgress, Stack } from '@mui/material';
import DoneAllIcon from '@mui/icons-material/DoneAll';
import MarkEmailReadOutlinedIcon from '@mui/icons-material/MarkEmailReadOutlined';
import NotificationsActiveOutlinedIcon from '@mui/icons-material/NotificationsActiveOutlined';
import PaymentIcon from '@mui/icons-material/Payment';
import RefreshIcon from '@mui/icons-material/Refresh';
import { useNavigate } from 'react-router-dom';
import {
  AppButton,
  AppSelect,
  AppTable,
  AppTextField,
  AppTypography,
  StatusChip,
  TableColumn,
} from '../../components';
import { ApiReminderLog, feeService } from '../../services/feeService';

function formatSentAt(value?: string): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString();
}

export const StudentNotificationsPage: React.FC = () => {
  const navigate = useNavigate();
  const [rows, setRows] = useState<ApiReminderLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [markingId, setMarkingId] = useState<string | null>(null);
  const [markingAll, setMarkingAll] = useState(false);

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [total, setTotal] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);
  const [search, setSearch] = useState('');
  const [channel, setChannel] = useState<'All' | 'Email' | 'SMS' | 'Email & SMS'>('All');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    const res = await feeService.getReminders({
      page,
      limit,
      search: search.trim() || undefined,
      channel,
    });
    if (res.ok && res.data) {
      setRows(res.data);
      setTotal(res.pagination?.total ?? res.data.length);
      setUnreadCount(
        typeof res.unreadCount === 'number'
          ? res.unreadCount
          : res.data.filter((item) => !item.isRead).length,
      );
    } else {
      setFeedback({ type: 'error', text: res.message });
    }
    setLoading(false);
  }, [page, limit, search, channel]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const notifyBadgeRefresh = () => {
    window.dispatchEvent(new Event('student-notifications-updated'));
  };

  const handleMarkRead = async (id: string) => {
    setMarkingId(id);
    const res = await feeService.markReminderAsRead(id);
    if (res.ok) {
      setRows((prev) => prev.map((r) => (r._id === id ? { ...r, isRead: true } : r)));
      setUnreadCount((prev) => Math.max(0, prev - 1));
      notifyBadgeRefresh();
    } else {
      setFeedback({ type: 'error', text: res.message });
    }
    setMarkingId(null);
  };

  const handleMarkAllRead = async () => {
    setMarkingAll(true);
    const res = await feeService.markAllRemindersAsRead();
    if (res.ok) {
      setRows((prev) => prev.map((r) => ({ ...r, isRead: true })));
      setUnreadCount(0);
      setFeedback({ type: 'success', text: res.message || 'All notifications marked as read.' });
      notifyBadgeRefresh();
    } else {
      setFeedback({ type: 'error', text: res.message });
    }
    setMarkingAll(false);
  };

  const columns: TableColumn<ApiReminderLog>[] = [
    {
      id: 'status',
      label: 'Status',
      render: (row) => (
        <Chip
          size="small"
          label={row.isRead ? 'Read' : 'Unread'}
          color={row.isRead ? 'default' : 'warning'}
          variant={row.isRead ? 'outlined' : 'filled'}
        />
      ),
    },
    {
      id: 'sentAt',
      label: 'Received',
      render: (row) => <AppTypography variant="body2">{formatSentAt(row.sentAt)}</AppTypography>,
    },
    {
      id: 'channel',
      label: 'Channel',
      render: (row) => <StatusChip label={row.channel} />,
    },
    {
      id: 'subject',
      label: 'Subject & Message',
      render: (row) => (
        <Box>
          <AppTypography variant="body2" fontWeight={row.isRead ? 500 : 700}>
            {row.subject}
          </AppTypography>
          <AppTypography variant="caption" muted>
            {row.message}
          </AppTypography>
        </Box>
      ),
    },
    {
      id: 'sentBy',
      label: 'Sent By',
      render: (row) => row.sentBy || 'Admin',
    },
    {
      id: 'actions',
      label: 'Action',
      align: 'right',
      render: (row) =>
        row.isRead ? (
          <AppTypography variant="caption" muted>
            Acknowledged
          </AppTypography>
        ) : (
          <AppButton
            size="small"
            variant="outlined"
            startIcon={<MarkEmailReadOutlinedIcon />}
            disabled={markingId === row._id}
            onClick={() => handleMarkRead(row._id)}
          >
            Mark Read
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
          <Stack direction="row" spacing={1} alignItems="center">
            <NotificationsActiveOutlinedIcon color="primary" />
            <AppTypography variant="h5">My Notifications</AppTypography>
            {unreadCount > 0 && <Chip label={`${unreadCount} Unread`} size="small" color="warning" />}
          </Stack>
          <AppTypography variant="body2" muted>
            Fee payment reminders and alerts sent by your class admin.
          </AppTypography>
        </Box>

        <Stack direction="row" spacing={1.5} flexWrap="wrap">
          <AppButton variant="outlined" startIcon={<RefreshIcon />} onClick={loadNotifications} disabled={loading}>
            Refresh
          </AppButton>
          {unreadCount > 0 && (
            <AppButton
              variant="outlined"
              startIcon={<DoneAllIcon />}
              onClick={handleMarkAllRead}
              disabled={markingAll}
            >
              Mark All Read
            </AppButton>
          )}
          <AppButton variant="contained" startIcon={<PaymentIcon />} onClick={() => navigate('/student/fees')}>
            Go to Fee Details
          </AppButton>
        </Stack>
      </Stack>

      {feedback && (
        <Alert severity={feedback.type} sx={{ mb: 2.5 }} onClose={() => setFeedback(null)}>
          {feedback.text}
        </Alert>
      )}

      <Card>
        <CardContent sx={{ p: 3 }}>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={2}
            justifyContent="space-between"
            alignItems={{ sm: 'center' }}
            sx={{ mb: 2.5 }}
          >
            <AppTextField
              placeholder="Search subject, message, or code..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              sx={{ width: { xs: '100%', sm: 320 } }}
            />
            <AppSelect
              label="Channel"
              value={channel}
              onChange={(value) => {
                setChannel(value as 'All' | 'Email' | 'SMS' | 'Email & SMS');
                setPage(1);
              }}
              options={[
                { value: 'All', label: 'All Channels' },
                { value: 'Email', label: 'Email' },
                { value: 'SMS', label: 'SMS' },
                { value: 'Email & SMS', label: 'Email & SMS' },
              ]}
              sx={{ minWidth: 180 }}
            />
          </Stack>

          {loading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
              <CircularProgress size={28} />
            </Box>
          ) : (
            <AppTable
              columns={columns}
              rows={rows}
              rowKey={(row) => row._id}
              emptyMessage="You have no notifications yet."
              pagination={{
                page,
                limit,
                total,
                onPageChange: setPage,
                onRowsPerPageChange: (nextLimit: number) => {
                  setLimit(nextLimit);
                  setPage(1);
                },
              }}
            />
          )}
        </CardContent>
      </Card>
    </Box>
  );
};
