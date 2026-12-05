import React from 'react';
import {
  Box,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TablePagination,
  TableRow,
  Typography,
} from '@mui/material';

export interface TableColumn<T> {
  id: string;
  label: string;
  align?: 'left' | 'center' | 'right';
  width?: number | string;
  render: (row: T) => React.ReactNode;
}

export interface AppTablePagination {
  page: number;
  limit: number;
  total: number;
  onPageChange: (nextPage: number) => void;
  onRowsPerPageChange?: (nextLimit: number) => void;
  rowsPerPageOptions?: number[];
}

export interface AppTableProps<T> {
  columns: TableColumn<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  emptyMessage?: string;
  size?: 'small' | 'medium';
  hover?: boolean;
  stickyHeader?: boolean;
  showHeader?: boolean;
  maxHeight?: number | string;
  pagination?: AppTablePagination;
}

export function AppTable<T>({
  columns,
  rows,
  rowKey,
  emptyMessage = 'No records found.',
  size = 'small',
  hover = true,
  stickyHeader = false,
  showHeader = true,
  maxHeight,
  pagination,
}: AppTableProps<T>): React.ReactElement {
  const safePageIndex = pagination
    ? Math.min(
        Math.max(0, pagination.page - 1),
        Math.max(0, Math.ceil(pagination.total / Math.max(1, pagination.limit)) - 1),
      )
    : 0;

  return (
    <Box sx={maxHeight ? { display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 } : undefined}>
      <Box
        sx={{
          overflowX: 'auto',
          ...(maxHeight ? { maxHeight, overflowY: 'auto', flex: 1, minHeight: 0 } : {}),
        }}
      >
        <Table size={size} stickyHeader={stickyHeader || Boolean(maxHeight)}>
          {showHeader && (
            <TableHead sx={{ whiteSpace: 'nowrap' }}>
              <TableRow>
                {columns.map((col) => (
                  <TableCell key={col.id} align={col.align ?? 'left'} sx={col.width ? { width: col.width } : undefined}>
                    {col.label}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
          )}
          <TableBody>
            {rows.map((row) => (
              <TableRow key={rowKey(row)} hover={hover}>
                {columns.map((col) => (
                  <TableCell key={col.id} align={col.align ?? 'left'}>
                    {col.render(row)}
                  </TableCell>
                ))}
              </TableRow>
            ))}
            {rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={columns.length} align="center" sx={{ py: 4 }}>
                  <Typography variant="body2" color="text.secondary">
                    {emptyMessage}
                  </Typography>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Box>

      {pagination && (
        <TablePagination
          component="div"
          count={pagination.total}
          page={safePageIndex}
          rowsPerPage={pagination.limit}
          rowsPerPageOptions={pagination.rowsPerPageOptions ?? [5, 10, 25, 50]}
          onPageChange={(_e, nextZeroBasedPage) => pagination.onPageChange(nextZeroBasedPage + 1)}
          onRowsPerPageChange={(e) => {
            const nextLimit = Number(e.target.value);
            pagination.onRowsPerPageChange?.(nextLimit);
          }}
        />
      )}
    </Box>
  );
}
