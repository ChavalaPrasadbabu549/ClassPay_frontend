import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Box, Card, CardContent, CircularProgress, Stack } from '@mui/material';
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf';
import RefreshIcon from '@mui/icons-material/Refresh';
import TableChartIcon from '@mui/icons-material/TableChart';
import {
  AppButton,
  AppDatePicker,
  AppTable,
  AppTabs,
  AppTextField,
  AppTypography,
  StatusChip,
  TableColumn,
} from '../../components';
import { superAdminService } from '../../services/superAdminService';
import { exportReportToPdf, exportToExcel } from '../../utils/exporters';
import { formatCurrency, formatDateDisplay } from '../../utils/formatters';

type ReportKind =
  | 'admin-wise'
  | 'class-wise'
  | 'student-wise'
  | 'collection'
  | 'pending'
  | 'unpaid'
  | 'date-wise';

interface ReportRowItem {
  id: string;
  cells: (string | number)[];
}

interface ReportMeta {
  title: string;
  description: string;
  headers: string[];
}

const REPORT_META: Record<ReportKind, ReportMeta> = {
  'admin-wise': {
    title: 'Admin-wise Report',
    description: 'Students, classes and collections per admin',
    headers: ['Admin ID', 'Admin Name', 'Classes', 'Students', 'Collected (INR)', 'Pending (INR)'],
  },
  'class-wise': {
    title: 'Class-wise Report',
    description: 'Total students and fees per class',
    headers: ['Class ID', 'Class Name', 'Academic Year', 'Total Students', 'Expected Fee', 'Collected', 'Pending'],
  },
  'student-wise': {
    title: 'Student-wise Report',
    description: 'Individual fee and payment details',
    headers: ['Student ID', 'Student Name', 'Class', 'Total Fee', 'Paid', 'Pending', 'Status'],
  },
  collection: {
    title: 'Collection Report',
    description: 'Total collected amount across verified transactions',
    headers: ['Transaction ID', 'Date', 'Student ID', 'Student Name', 'Method', 'Reference', 'Amount (INR)'],
  },
  pending: {
    title: 'Pending Fee Report',
    description: 'Outstanding fee amount across active & partial accounts',
    headers: ['Student ID', 'Student Name', 'Class', 'Due Date', 'Total Fee', 'Paid', 'Pending Amount'],
  },
  unpaid: {
    title: 'Unpaid Report',
    description: 'Students with zero successful payments',
    headers: ['Student ID', 'Student Name', 'Parent Contact', 'Class', 'Due Date', 'Unpaid Fee'],
  },
  'date-wise': {
    title: 'Date-wise Collection Report',
    description: 'Verified collections within the selected date range',
    headers: ['Date', 'Transaction ID', 'Student', 'Class', 'Method', 'Amount (INR)'],
  },
};

const CURRENCY_COLUMNS = new Set([
  'Collected (INR)',
  'Pending (INR)',
  'Expected Fee',
  'Collected',
  'Pending',
  'Total Fee',
  'Paid',
  'Amount (INR)',
  'Pending Amount',
  'Unpaid Fee',
]);

async function fetchMappedReport(
  kind: ReportKind,
  params: { page?: number; limit?: number; search?: string; fromDate?: string; toDate?: string },
): Promise<{ ok: boolean; message: string; rows: ReportRowItem[]; total: number }> {
  const cleanSearch = params.search?.trim() || undefined;
  const query = { page: params.page, limit: params.limit, search: cleanSearch };

  if (kind === 'admin-wise') {
    const res = await superAdminService.getAdminWiseReport(query);
    if (!res.ok || !res.data) return { ok: false, message: res.message, rows: [], total: 0 };
    return {
      ok: true,
      message: res.message,
      total: res.pagination?.total ?? res.data.length,
      rows: res.data.map((r) => ({
        id: r.adminId,
        cells: [r.adminCode || r.adminId, r.name, r.totalClasses, r.totalStudents, r.collectedAmount, r.pendingAmount],
      })),
    };
  }

  if (kind === 'class-wise') {
    const res = await superAdminService.getClassWiseReport(query);
    if (!res.ok || !res.data) return { ok: false, message: res.message, rows: [], total: 0 };
    return {
      ok: true,
      message: res.message,
      total: res.pagination?.total ?? res.data.length,
      rows: res.data.map((r) => ({
        id: r.classId,
        cells: [
          r.classCode || r.classId,
          r.name,
          r.academicYear,
          r.totalStudents,
          r.expectedAmount,
          r.collectedAmount,
          r.pendingAmount,
        ],
      })),
    };
  }

  if (kind === 'student-wise') {
    const res = await superAdminService.getStudentWiseReport(query);
    if (!res.ok || !res.data) return { ok: false, message: res.message, rows: [], total: 0 };
    return {
      ok: true,
      message: res.message,
      total: res.pagination?.total ?? res.data.length,
      rows: res.data.map((r) => ({
        id: r._id,
        cells: [
          r.student?.studentId ?? '—',
          r.student?.name ?? '—',
          r.classId?.name ?? '—',
          r.totalFee,
          r.paidAmount,
          r.pendingAmount,
          r.status,
        ],
      })),
    };
  }

  if (kind === 'collection') {
    const res = await superAdminService.getFeeCollectionReport(query);
    if (!res.ok || !res.data) return { ok: false, message: res.message, rows: [], total: 0 };
    return {
      ok: true,
      message: res.message,
      total: res.pagination?.total ?? res.data.length,
      rows: res.data.map((r) => ({
        id: r._id,
        cells: [
          r.transactionCode,
          formatDateDisplay(r.paidAt?.slice(0, 10)),
          r.student?.studentId ?? '—',
          r.student?.name ?? '—',
          r.method,
          r.referenceNo || '—',
          r.amount,
        ],
      })),
    };
  }

  if (kind === 'pending') {
    const res = await superAdminService.getPendingFeesReport(query);
    if (!res.ok || !res.data) return { ok: false, message: res.message, rows: [], total: 0 };
    return {
      ok: true,
      message: res.message,
      total: res.pagination?.total ?? res.data.length,
      rows: res.data.map((r) => ({
        id: r._id,
        cells: [
          r.student?.studentId ?? '—',
          r.student?.name ?? '—',
          r.classId?.name ?? '—',
          formatDateDisplay(r.dueDate?.slice(0, 10)),
          r.totalFee,
          r.paidAmount,
          r.pendingAmount,
        ],
      })),
    };
  }

  if (kind === 'unpaid') {
    const res = await superAdminService.getUnpaidFeesReport(query);
    if (!res.ok || !res.data) return { ok: false, message: res.message, rows: [], total: 0 };
    return {
      ok: true,
      message: res.message,
      total: res.pagination?.total ?? res.data.length,
      rows: res.data.map((r) => ({
        id: r._id,
        cells: [
          r.student?.studentId ?? '—',
          r.student?.name ?? '—',
          r.student?.parentMobile ?? '—',
          r.classId?.name ?? '—',
          formatDateDisplay(r.dueDate?.slice(0, 10)),
          r.totalFee,
        ],
      })),
    };
  }

  const res = await superAdminService.getFeeCollectionReport({
    ...query,
    fromDate: params.fromDate,
    toDate: params.toDate,
  });
  if (!res.ok || !res.data) return { ok: false, message: res.message, rows: [], total: 0 };
  return {
    ok: true,
    message: res.message,
    total: res.pagination?.total ?? res.data.length,
    rows: res.data.map((r) => ({
      id: r._id,
      cells: [
        formatDateDisplay(r.paidAt?.slice(0, 10)),
        r.transactionCode,
        r.student?.name ?? r.student?.studentId ?? '—',
        r.classId?.name ?? '—',
        r.method,
        r.amount,
      ],
    })),
  };
}

export const ReportsPage: React.FC = () => {
  const [reportKind, setReportKind] = useState<ReportKind>('admin-wise');
  const [fromDate, setFromDate] = useState('2026-06-01');
  const [toDate, setToDate] = useState('2026-12-31');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const [rows, setRows] = useState<ReportRowItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const reportMeta = useMemo(() => {
    const base = REPORT_META[reportKind];
    if (reportKind === 'date-wise') {
      return {
        ...base,
        description: `Collections from ${formatDateDisplay(fromDate)} to ${formatDateDisplay(toDate)}`,
      };
    }
    return base;
  }, [reportKind, fromDate, toDate]);

  const loadReport = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    const result = await fetchMappedReport(reportKind, {
      page,
      limit,
      search,
      fromDate,
      toDate,
    });
    if (result.ok) {
      setRows(result.rows);
      setTotal(result.total);
    } else {
      setRows([]);
      setTotal(0);
      setErrorMsg(result.message);
    }
    setLoading(false);
  }, [reportKind, page, limit, search, fromDate, toDate]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const handleTabChange = (nextKind: ReportKind) => {
    setReportKind(nextKind);
    setPage(1);
  };

  const handleExportPdf = async () => {
    setExporting(true);
    setErrorMsg(null);
    const result = await fetchMappedReport(reportKind, { search, fromDate, toDate });
    if (result.ok) {
      exportReportToPdf(
        reportMeta.title,
        reportMeta.description,
        reportMeta.headers,
        result.rows.map((r) => r.cells),
        `classpay-${reportKind}.pdf`,
      );
    } else {
      setErrorMsg(result.message);
    }
    setExporting(false);
  };

  const handleExportExcel = async () => {
    setExporting(true);
    setErrorMsg(null);
    const result = await fetchMappedReport(reportKind, { search, fromDate, toDate });
    if (result.ok) {
      const objectRows = result.rows.map((r) => {
        const rec: Record<string, unknown> = {};
        reportMeta.headers.forEach((h, idx) => {
          rec[h] = r.cells[idx];
        });
        return rec;
      });
      exportToExcel(`classpay-${reportKind}.xlsx`, reportMeta.title, objectRows);
    } else {
      setErrorMsg(result.message);
    }
    setExporting(false);
  };

  const columns: TableColumn<ReportRowItem>[] = reportMeta.headers.map((header, idx) => ({
    id: `${reportKind}-${idx}`,
    label: header,
    render: (row) => {
      const cell = row.cells[idx];
      if (header === 'Status') {
        return <StatusChip label={String(cell)} />;
      }
      if (CURRENCY_COLUMNS.has(header) && typeof cell === 'number') {
        return (
          <AppTypography fontWeight={600} tabularNums>
            {formatCurrency(cell)}
          </AppTypography>
        );
      }
      return cell;
    },
  }));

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
          <AppTypography variant="h5">Reports &amp; Data Export</AppTypography>
          <AppTypography variant="body2" muted>
            Generate institutional reports from live database records and export to PDF or Excel (.xlsx).
          </AppTypography>
        </Box>
        <Stack direction="row" spacing={1} flexWrap="wrap">
          <AppButton variant="outlined" startIcon={<RefreshIcon />} onClick={loadReport} disabled={loading}>
            Refresh
          </AppButton>
          <AppButton
            variant="outlined"
            color="error"
            startIcon={<PictureAsPdfIcon />}
            onClick={handleExportPdf}
            disabled={loading || exporting}
          >
            Export PDF
          </AppButton>
          <AppButton
            variant="contained"
            color="success"
            startIcon={<TableChartIcon />}
            onClick={handleExportExcel}
            disabled={loading || exporting}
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
        <AppTabs<ReportKind>
          value={reportKind}
          onChange={handleTabChange}
          sx={{ px: 2 }}
          tabs={[
            { label: 'Admin-wise', value: 'admin-wise' },
            { label: 'Class-wise', value: 'class-wise' },
            { label: 'Student-wise', value: 'student-wise' },
            { label: 'Collection', value: 'collection' },
            { label: 'Pending', value: 'pending' },
            { label: 'Unpaid', value: 'unpaid' },
            { label: 'Date-wise', value: 'date-wise' },
          ]}
        />

        <CardContent sx={{ p: 2.5 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2, alignItems: 'center' }}>
            <Box>
              <AppTypography variant="h6">{reportMeta.title}</AppTypography>
              <AppTypography variant="body2" muted>
                {reportMeta.description} • {total} record(s)
              </AppTypography>
            </Box>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }}>
              <AppTextField
                size="small"
                placeholder="Search report records..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                sx={{ minWidth: { xs: '100%', sm: 240 } }}
              />
              {reportKind === 'date-wise' && (
                <Stack direction="row" spacing={2}>
                  <AppDatePicker
                    size="small"
                    fullWidth={false}
                    label="From Date"
                    value={fromDate}
                    onChange={(next) => {
                      setFromDate(next);
                      setPage(1);
                    }}
                  />
                  <AppDatePicker
                    size="small"
                    fullWidth={false}
                    label="To Date"
                    value={toDate}
                    onChange={(next) => {
                      setToDate(next);
                      setPage(1);
                    }}
                    minDate={fromDate}
                  />
                </Stack>
              )}
            </Stack>
          </Box>
        </CardContent>
      </Card>

      <Card>
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
            <CircularProgress size={28} />
          </Box>
        ) : (
          <AppTable
            size="medium"
            columns={columns}
            rows={rows}
            rowKey={(r) => r.id}
            emptyMessage="No matching records for the selected report criteria."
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
