import React from 'react';
import { Box, Card, CardContent, Chip, Stack } from '@mui/material';
import { AppTable, AppTypography, ProfileSecurityPage, TableColumn } from '../../components';

interface RbacMatrixRow {
  module: string;
  superAdmin: string;
  admin: string;
  student: string;
}

const RBAC_MATRIX: RbacMatrixRow[] = [
  { module: 'Admin Management & Passwords', superAdmin: 'Full CRUD + Safeguards', admin: 'No Access', student: 'No Access' },
  { module: 'Class Management', superAdmin: 'Full CRUD + Reassign', admin: 'Create & Manage Classes', student: 'View Enrolled Class' },
  { module: 'Student Management', superAdmin: 'View Class-wise Reports', admin: 'Full CRUD + Safeguards', student: 'Own Profile Only' },
  { module: 'Fee Structures & Installments', superAdmin: 'View & Audit', admin: 'Create, Assign & Modify', student: 'View Own Breakdown' },
  { module: 'Discounts & Penalties', superAdmin: 'Authorize & Audit', admin: 'Apply with Auth Code', student: 'View Applied Items' },
  { module: 'Payment Gateway & Links', superAdmin: 'Configure & Monitor', admin: 'Generate via Gateway API', student: 'Pay Online & View Links' },
  { module: 'Reports, Audit Logs & Backups', superAdmin: 'Full Access + PDF/Excel', admin: 'Class Invoices/Receipts', student: 'Own PDF Invoices/Receipts' },
];

export const RbacProfilePage: React.FC = () => {
  const columns: TableColumn<RbacMatrixRow>[] = [
    {
      id: 'module',
      label: 'Module',
      render: (row) => <AppTypography fontWeight={600}>{row.module}</AppTypography>,
    },
    {
      id: 'superAdmin',
      label: 'Super Admin',
      render: (row) => <Chip label={row.superAdmin} size="small" color="primary" variant="outlined" />,
    },
    {
      id: 'admin',
      label: 'Admin',
      render: (row) => <Chip label={row.admin} size="small" color="secondary" variant="outlined" />,
    },
    {
      id: 'student',
      label: 'Student',
      render: (row) => <Chip label={row.student} size="small" variant="outlined" />,
    },
  ];

  return (
    <Stack spacing={4}>
      <Box>
        <AppTypography variant="h5" gutterBottom>
          Role-Based Access Control (RBAC) Matrix
        </AppTypography>
        <AppTypography variant="body2" muted sx={{ mb: 2 }}>
          Enforced route and action permissions across Super Admin, Admin, and Student portals.
        </AppTypography>
        <Card>
          <CardContent sx={{ p: 2.5 }}>
            <AppTable columns={columns} rows={RBAC_MATRIX} rowKey={(row) => row.module} />
          </CardContent>
        </Card>
      </Box>

      <ProfileSecurityPage />
    </Stack>
  );
};
