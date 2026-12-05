import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Box, Card, CardContent, CircularProgress, Stack } from '@mui/material';
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf';
import RefreshIcon from '@mui/icons-material/Refresh';
import SearchIcon from '@mui/icons-material/Search';
import TableChartIcon from '@mui/icons-material/TableChart';
import {
  AppButton,
  AppSelect,
  AppTable,
  AppTextField,
  AppTypography,
  StatusChip,
  TableColumn,
} from '../../components';
import { ApiAuditLog, superAdminService } from '../../services/superAdminService';
import { exportReportToPdf, exportToExcel } from '../../utils/exporters';

function formatTimestamp(value?: string): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString();
}

export const AuditLogsPage: React.FC = () => {
  const [auditLogs, setAuditLogs] = useState<ApiAuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [severity, setSeverity] = useState<'ALL' | 'info' | 'warning' | 'critical'>('ALL');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [total, setTotal] = useState(0);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    const res = await superAdminService.getAuditLogs({
      page,
      limit,
      severity,
      search: search.trim() || undefined,
    });
    if (res.ok && res.data) {
      setAuditLogs(res.data);
      setTotal(res.pagination?.total ?? res.data.length);
    } else {
      setErrorMsg(res.message);
    }
    setLoading(false);
  }, [page, limit, severity, search]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  const handleExportPdf = async () => {
    const res = await superAdminService.getAuditLogs({
      page: 1,
      limit: 200,
      severity,
      search: search.trim() || undefined,
    });
    const exportRows = (res.ok && res.data ? res.data : auditLogs).map((l) => [
      formatTimestamp(l.createdAt),
      `${l.actorName} (${l.actorId})`,
      l.actorRole,
      l.module,
      l.action,
      l.targetId,
      l.severity,
      l.ipAddress,
    ]);
    exportReportToPdf(
      'Audit Logs',
      'System security & compliance trail',
      headers,
      exportRows,
      'classpay-audit-logs.pdf',
    );
  };

  const headers = ['Timestamp', 'Actor', 'Role', 'Module', 'Action', 'Target', 'Severity', 'IP Address'];

  const handleExcel = async () => {
    const res = await superAdminService.getAuditLogs({
      page: 1,
      limit: 200,
      severity,
      search: search.trim() || undefined,
    });
    const source = res.ok && res.data ? res.data : auditLogs;
    exportToExcel(
      'classpay-audit-logs.xlsx',
      'Audit Logs',
      source.map((l) => ({
        Timestamp: formatTimestamp(l.createdAt),
        Actor: `${l.actorName} (${l.actorId})`,
        Role: l.actorRole,
        Module: l.module,
        Action: l.action,
        Target: l.targetId,
        Severity: l.severity,
        IP: l.ipAddress,
        Details: l.details,
      })),
    );
  };

  const columns: TableColumn<ApiAuditLog>[] = [
    {
      id: 'timestamp',
      label: 'Timestamp',
      render: (log) => <Box sx={{ whiteSpace: 'nowrap' }}>{formatTimestamp(log.createdAt)}</Box>,
    },
    {
      id: 'actor',
      label: 'Actor',
      render: (log) => (
        <Box>
          <AppTypography variant="body2" fontWeight={600}>
            {log.actorName}
          </AppTypography>
          <AppTypography variant="caption" muted>
            {log.actorRole} • {log.actorId}
          </AppTypography>
        </Box>
      ),
    },
    { id: 'module', label: 'Module', render: (log) => log.module },
    {
      id: 'action',
      label: 'Action & Details',
      render: (log) => (
        <Box>
          <AppTypography variant="body2" fontWeight={600}>
            {log.action}
          </AppTypography>
          <AppTypography variant="caption" muted>
            {log.details}
          </AppTypography>
        </Box>
      ),
    },
    { id: 'target', label: 'Target', render: (log) => log.targetId },
    { id: 'severity', label: 'Severity', render: (log) => <StatusChip label={log.severity} /> },
    { id: 'ip', label: 'IP', render: (log) => log.ipAddress },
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
          <AppTypography variant="h5">Audit Logs</AppTypography>
          <AppTypography variant="body2" muted>
            Immutable trail of sensitive user actions, discount authorizations, password resets, and fee modifications.
          </AppTypography>
        </Box>
        <Stack direction="row" spacing={1}>
          <AppButton variant="outlined" startIcon={<RefreshIcon />} onClick={loadLogs} disabled={loading}>
            Refresh
          </AppButton>
          <AppButton
            variant="outlined"
            color="error"
            startIcon={<PictureAsPdfIcon />}
            disabled={auditLogs.length === 0}
            onClick={handleExportPdf}
          >
            Export PDF
          </AppButton>
          <AppButton
            variant="contained"
            color="success"
            startIcon={<TableChartIcon />}
            disabled={auditLogs.length === 0}
            onClick={handleExcel}
          >
            Export Excel
          </AppButton>
        </Stack>
      </Stack>

      {errorMsg && (
        <Alert severity="error" sx={{ mb: 2.5 }} onClose={() => setErrorMsg(null)}>
          {errorMsg}
        </Alert>
      )}

      <Card sx={{ mb: 3 }}>
        <CardContent sx={{ p: 2.5 }}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <AppTextField
              size="small"
              fullWidth={false}
              placeholder="Search actor, action, module, target..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              startAdornment={<SearchIcon fontSize="small" color="action" />}
              sx={{ minWidth: { xs: '100%', sm: 340 } }}
            />
            <AppSelect
              size="small"
              fullWidth={false}
              label="Severity"
              value={severity}
              onChange={(val) => {
                setSeverity(val);
                setPage(1);
              }}
              options={[
                { label: 'All Levels', value: 'ALL' },
                { label: 'Info', value: 'info' },
                { label: 'Warning', value: 'warning' },
                { label: 'Critical', value: 'critical' },
              ]}
              sx={{ minWidth: 160 }}
            />
          </Stack>
        </CardContent>
      </Card>

      <Card>
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 5 }}>
            <CircularProgress size={28} />
          </Box>
        ) : (
          <AppTable
            columns={columns}
            rows={auditLogs}
            rowKey={(log) => log._id}
            emptyMessage="No audit logs match the selected filters."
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
      </Card>
    </Box>
  );
};
