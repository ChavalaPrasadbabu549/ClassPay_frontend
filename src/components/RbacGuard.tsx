import React from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Alert, Box, Card, CardContent } from '@mui/material';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import { useClassPay } from '../context/ClassPayContext';
import { Role } from '../types';
import { AppButton, AppTypography } from './common';

interface RbacGuardProps {
  allowedRoles: Role[];
  children: React.ReactNode;
}

function getDashboardPath(role: Role): string {
  if (role === 'super_admin') return '/super-admin/dashboard';
  if (role === 'admin') return '/admin/dashboard';
  return '/student/dashboard';
}

export const RbacGuard: React.FC<RbacGuardProps> = ({ allowedRoles, children }) => {
  const { currentUser } = useClassPay();
  const navigate = useNavigate();

  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }

  if (!allowedRoles.includes(currentUser.role)) {
    return (
      <Card sx={{ maxWidth: 560, mx: 'auto', mt: 6 }}>
        <CardContent sx={{ p: 4, textAlign: 'center' }}>
          <Box
            sx={{
              width: 56,
              height: 56,
              borderRadius: '50%',
              bgcolor: 'error.light',
              color: 'white',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              mb: 2,
            }}
          >
            <LockOutlinedIcon />
          </Box>
          <AppTypography variant="h6" gutterBottom>
            Access Restricted (RBAC Policy)
          </AppTypography>
          <Alert severity="warning" sx={{ mb: 2.5, textAlign: 'left' }}>
            Your current role (<strong>{currentUser.role.replace('_', ' ').toUpperCase()}</strong>)
            does not have permission to view this module.
          </Alert>
          <AppButton variant="contained" onClick={() => navigate(getDashboardPath(currentUser.role), { replace: true })}>
            Go to My Dashboard
          </AppButton>
        </CardContent>
      </Card>
    );
  }

  return <>{children}</>;
};
