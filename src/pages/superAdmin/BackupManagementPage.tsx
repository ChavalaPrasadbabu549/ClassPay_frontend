import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Box, Card, CardContent, CircularProgress, Stack } from '@mui/material';
import BackupOutlinedIcon from '@mui/icons-material/BackupOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import DownloadOutlinedIcon from '@mui/icons-material/DownloadOutlined';
import RefreshIcon from '@mui/icons-material/Refresh';
import RestoreOutlinedIcon from '@mui/icons-material/RestoreOutlined';
import {
  AppButton,
  AppDialog,
  AppTable,
  AppTextField,
  AppTypography,
  StatusChip,
  TableColumn,
} from '../../components';
import { ApiBackupRecord, superAdminService } from '../../services/superAdminService';

function formatDateTime(value?: string): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString();
}

export const BackupManagementPage: React.FC = () => {
  const [backups, setBackups] = useState<ApiBackupRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [restoreTarget, setRestoreTarget] = useState<ApiBackupRecord | null>(null);

  const [label, setLabel] = useState('Manual Pre-Audit Backup');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [total, setTotal] = useState(0);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadBackups = useCallback(async () => {
    setLoading(true);
    const res = await superAdminService.getBackups({
      page,
      limit,
      search: search.trim() || undefined,
    });
    if (res.ok && res.data) {
      setBackups(res.data);
      setTotal(res.pagination?.total ?? res.data.length);
    } else {
      setFeedback({ type: 'error', text: res.message });
    }
    setLoading(false);
  }, [page, limit, search]);

  useEffect(() => {
    loadBackups();
  }, [loadBackups]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setFeedback(null);
    const res = await superAdminService.createBackup(label.trim() || 'Manual Pre-Audit Backup');
    setCreating(false);
    if (res.ok) {
      setFeedback({ type: 'success', text: res.message });
      setPage(1);
      await loadBackups();
    } else {
      setFeedback({ type: 'error', text: res.message });
    }
  };

  const handleConfirmRestore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!restoreTarget) return;
    setRestoring(true);
    setFeedback(null);
    const res = await superAdminService.restoreBackup(restoreTarget._id);
    setRestoring(false);
    setRestoreTarget(null);
    if (res.ok) {
      setFeedback({ type: 'success', text: res.message });
      await loadBackups();
    } else {
      setFeedback({ type: 'error', text: res.message });
    }
  };

  const handleDownload = async (backup: ApiBackupRecord) => {
    const res = await superAdminService.downloadBackup(backup._id, backup.snapshotFile);
    if (!res.ok) {
      setFeedback({ type: 'error', text: res.message || 'Unable to download backup.' });
    }
  };

  const handleDelete = async (backup: ApiBackupRecord) => {
    setDeletingId(backup._id);
    setFeedback(null);
    const res = await superAdminService.deleteBackup(backup._id);
    setDeletingId(null);
    if (res.ok) {
      setFeedback({ type: 'success', text: res.message });
      await loadBackups();
    } else {
      setFeedback({ type: 'error', text: res.message });
    }
  };

  const columns: TableColumn<ApiBackupRecord>[] = [
    { id: 'id', label: 'Backup ID', render: (b) => <AppTypography bold>{b.backupCode}</AppTypography> },
    {
      id: 'label',
      label: 'Label',
      render: (b) => (
        <Box>
          <AppTypography variant="body2" fontWeight={600}>
            {b.label}
          </AppTypography>
          <AppTypography variant="caption" muted>
            {b.totalDocuments} document(s)
          </AppTypography>
        </Box>
      ),
    },
    { id: 'type', label: 'Type', render: (b) => b.type },
    { id: 'size', label: 'Size', render: (b) => `${b.sizeMb.toFixed(2)} MB` },
    { id: 'createdAt', label: 'Created At', render: (b) => formatDateTime(b.createdAt) },
    { id: 'createdBy', label: 'Created By', render: (b) => b.createdBy },
    { id: 'status', label: 'Status', render: (b) => <StatusChip label={b.status} /> },
    {
      id: 'recovery',
      label: 'Actions',
      align: 'right',
      render: (b) => (
        <Stack direction="row" spacing={1} justifyContent="flex-end">
          <AppButton
            size="small"
            variant="outlined"
            startIcon={<DownloadOutlinedIcon />}
            onClick={() => handleDownload(b)}
          >
            JSON
          </AppButton>
          <AppButton
            size="small"
            variant="outlined"
            color="warning"
            startIcon={<RestoreOutlinedIcon />}
            onClick={() => setRestoreTarget(b)}
          >
            Restore
          </AppButton>
          <AppButton
            size="small"
            variant="outlined"
            color="error"
            startIcon={<DeleteOutlineIcon />}
            disabled={deletingId === b._id}
            onClick={() => handleDelete(b)}
          >
            Delete
          </AppButton>
        </Stack>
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
          <AppTypography variant="h5" gutterBottom>
            Database Backup &amp; Recovery Management
          </AppTypography>
          <AppTypography variant="body2" muted>
            Trigger on-demand MongoDB snapshots, download backups, and execute point-in-time recovery.
          </AppTypography>
        </Box>
        <AppButton variant="outlined" startIcon={<RefreshIcon />} onClick={loadBackups} disabled={loading}>
          Refresh
        </AppButton>
      </Stack>

      {feedback && (
        <Alert severity={feedback.type} sx={{ mb: 2.5 }} onClose={() => setFeedback(null)}>
          {feedback.text}
        </Alert>
      )}

      <Card sx={{ mb: 3 }}>
        <CardContent sx={{ p: 2.5 }}>
          <Stack
            component="form"
            onSubmit={handleCreate}
            direction={{ xs: 'column', sm: 'row' }}
            spacing={2}
            alignItems={{ sm: 'center' }}
            justifyContent="space-between"
          >
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }}>
              <AppTextField
                size="small"
                fullWidth={false}
                label="Snapshot Label"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                required
                sx={{ minWidth: 280 }}
              />
              <AppButton
                type="submit"
                variant="contained"
                startIcon={<BackupOutlinedIcon />}
                disabled={creating}
                loading={creating}
              >
                {creating ? 'Creating Snapshot...' : 'Create Manual Backup Now'}
              </AppButton>
            </Stack>
            <AppTextField
              size="small"
              fullWidth={false}
              placeholder="Search backup ID or label..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              sx={{ minWidth: 230 }}
            />
          </Stack>
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          {loading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
              <CircularProgress size={28} />
            </Box>
          ) : (
            <AppTable
              columns={columns}
              rows={backups}
              rowKey={(b) => b._id}
              emptyMessage="No database backups found. Create your first manual snapshot above."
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
        open={Boolean(restoreTarget)}
        title="Confirm Database Restore"
        subtitle="Point-in-time recovery overwrites current database collections with this snapshot."
        onClose={() => (!restoring ? setRestoreTarget(null) : undefined)}
        onSubmit={handleConfirmRestore}
        submitLabel={restoring ? 'Restoring...' : 'Restore Snapshot'}
        submitColor="warning"
        loading={restoring}
      >
        {restoreTarget && (
          <Alert severity="warning">
            Restore snapshot <strong>{restoreTarget.backupCode}</strong> ({restoreTarget.label}) containing{' '}
            <strong>{restoreTarget.totalDocuments}</strong> documents? Your active Super Admin session will remain
            signed in.
          </Alert>
        )}
      </AppDialog>
    </Box>
  );
};
