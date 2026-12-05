import React, { useState } from 'react';
import {
  Alert,
  Box,
  Card,
  CardContent,
  Chip,
  Divider,
  Grid,
  Paper,
  Stack,
} from '@mui/material';
import SchoolIcon from '@mui/icons-material/School';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import SupervisorAccountIcon from '@mui/icons-material/SupervisorAccount';
import LockResetIcon from '@mui/icons-material/LockReset';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { useNavigate } from 'react-router-dom';
import { AppButton, AppTextField, AppTypography } from '../../components';
import { useClassPay } from '../../context/ClassPayContext';
import { Role } from '../../types';

function getDashboardPath(role: Role): string {
  if (role === 'super_admin') return '/super-admin/dashboard';
  if (role === 'admin') return '/admin/dashboard';
  return '/student/dashboard';
}

export const AuthPortalPage: React.FC = () => {
  const { loginWithCredentials, requestPasswordReset, confirmPasswordReset } =
    useClassPay();
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showReset, setShowReset] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [resetIdentifier, setResetIdentifier] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [newResetPwd, setNewResetPwd] = useState('');

  const [feedback, setFeedback] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(
    null,
  );

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    const res = await loginWithCredentials('unified', identifier, password);
    setSubmitting(false);

    if (!res.ok || !res.role) {
      setFeedback({ type: 'error', text: res.message });
      return;
    }

    navigate(getDashboardPath(res.role), { replace: true });
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    const res = await requestPasswordReset(resetIdentifier);
    setSubmitting(false);
    if (!res.ok) {
      setFeedback({ type: 'error', text: res.message });
      return;
    }
    setOtpSent(true);
    setFeedback({ type: 'info', text: res.message });
  };

  const handleConfirmReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    const res = await confirmPasswordReset(resetIdentifier, otpCode, newResetPwd);
    setSubmitting(false);
    if (!res.ok) {
      setFeedback({ type: 'error', text: res.message });
      return;
    }
    setOtpSent(false);
    setOtpCode('');
    setNewResetPwd('');
    setShowReset(false);
    setFeedback({ type: 'success', text: res.message });
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        bgcolor: 'background.default',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        p: { xs: 2, md: 4 },
      }}
    >
      <Grid container spacing={3} sx={{ maxWidth: 1060, width: '100%' }} alignItems="stretch">
        <Grid item xs={12} md={5}>
          <Paper
            sx={{
              height: '100%',
              p: 3.5,
              borderRadius: 3.5,
              background: 'linear-gradient(155deg, #1E3A8A 0%, #1E40AF 55%, #0F766E 100%)',
              color: 'white',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            <Box>
              <Chip
                label="ClassPay RBAC Suite"
                size="small"
                sx={{ bgcolor: 'rgba(255,255,255,0.16)', color: 'white', mb: 2 }}
              />
              <AppTypography variant="h4" sx={{ color: 'white', mb: 1.5 }}>
                Fee, Invoice & Payment Control
              </AppTypography>
              <AppTypography variant="body2" sx={{ color: 'rgba(255,255,255,0.84)', mb: 3 }}>
                Single sign-in at <code>/login</code> for Super Admin, Admin, and Student accounts. Your
                dashboard opens automatically based on your verified credentials.
              </AppTypography>

              <Stack spacing={1.5}>
                <Box sx={{ p: 1.5, borderRadius: 2, bgcolor: 'rgba(255,255,255,0.12)', display: 'flex', gap: 1.5, alignItems: 'center' }}>
                  <SupervisorAccountIcon />
                  <Box>
                    <AppTypography variant="body2" sx={{ color: 'white', fontWeight: 600 }}>
                      Super Admin
                    </AppTypography>
                    <AppTypography variant="caption" sx={{ color: 'rgba(255,255,255,0.8)' }}>
                      Sign in with registered Email &amp; Password
                    </AppTypography>
                  </Box>
                </Box>
                <Box sx={{ p: 1.5, borderRadius: 2, bgcolor: 'rgba(255,255,255,0.12)', display: 'flex', gap: 1.5, alignItems: 'center' }}>
                  <AdminPanelSettingsIcon />
                  <Box>
                    <AppTypography variant="body2" sx={{ color: 'white', fontWeight: 600 }}>
                      Class Admin
                    </AppTypography>
                    <AppTypography variant="caption" sx={{ color: 'rgba(255,255,255,0.8)' }}>
                      Sign in with institutional Email &amp; Password
                    </AppTypography>
                  </Box>
                </Box>
                <Box sx={{ p: 1.5, borderRadius: 2, bgcolor: 'rgba(255,255,255,0.12)', display: 'flex', gap: 1.5, alignItems: 'center' }}>
                  <SchoolIcon />
                  <Box>
                    <AppTypography variant="body2" sx={{ color: 'white', fontWeight: 600 }}>
                      Student
                    </AppTypography>
                    <AppTypography variant="caption" sx={{ color: 'rgba(255,255,255,0.8)' }}>
                      Sign in with Student ID &amp; Password
                    </AppTypography>
                  </Box>
                </Box>
              </Stack>
            </Box>

            <AppTypography variant="caption" sx={{ color: 'rgba(255,255,255,0.75)', mt: 3 }}>
              Authenticated via <code>POST /api/v1/auth/login</code>
            </AppTypography>
          </Paper>
        </Grid>

        <Grid item xs={12} md={7}>
          <Card sx={{ height: '100%', display: 'flex', alignItems: 'center' }}>
            <CardContent sx={{ p: { xs: 3, md: 4.5 }, width: '100%' }}>
              {feedback && (
                <Alert severity={feedback.type} sx={{ mb: 2.5 }} onClose={() => setFeedback(null)}>
                  {feedback.text}
                </Alert>
              )}

              {!showReset ? (
                <Box component="form" onSubmit={handleLogin}>
                  <Chip label="Unified Sign In" size="small" color="primary" variant="outlined" sx={{ mb: 1.5 }} />
                  <AppTypography variant="h5" gutterBottom>
                    Sign In to ClassPay
                  </AppTypography>
                  <AppTypography variant="body2" muted sx={{ mb: 3 }}>
                    Enter your registered email address or Student ID and password to access your portal.
                  </AppTypography>

                  <Stack spacing={2.25}>
                    <AppTextField
                      label="Registered Email or Student ID"
                      placeholder="name@classpay.edu or STU-2026-002"
                      type="text"
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      required
                    />
                    <AppTextField
                      label="Password"
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                    <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ pt: 0.5 }}>
                      <AppButton
                        size="small"
                        onClick={() => {
                          setFeedback(null);
                          setResetIdentifier(identifier);
                          setShowReset(true);
                        }}
                      >
                        Forgot Password?
                      </AppButton>
                      <AppButton type="submit" variant="contained" size="large" disabled={submitting}>
                        {submitting ? 'Signing In...' : 'Sign In'}
                      </AppButton>
                    </Stack>
                  </Stack>
                </Box>
              ) : (
                <Box>
                  <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
                    <LockResetIcon color="primary" />
                    <AppTypography variant="h5">Forgot & Reset Password</AppTypography>
                  </Stack>
                  <AppTypography variant="body2" muted sx={{ mb: 3 }}>
                    Request an Email OTP or secure reset link to restore account access.
                  </AppTypography>

                  {!otpSent ? (
                    <Box component="form" onSubmit={handleSendOtp}>
                      <Stack spacing={2.25}>
                        <AppTextField
                          label="Registered Email or Student ID"
                          value={resetIdentifier}
                          onChange={(e) => setResetIdentifier(e.target.value)}
                          required
                        />
                        <Stack direction="row" justifyContent="space-between" alignItems="center">
                          <AppButton
                            startIcon={<ArrowBackIcon />}
                            onClick={() => {
                              setFeedback(null);
                              setShowReset(false);
                            }}
                          >
                            Back to Sign In
                          </AppButton>
                          <AppButton type="submit" variant="contained" disabled={submitting}>
                            {submitting ? 'Sending...' : 'Send Email OTP & Link'}
                          </AppButton>
                        </Stack>
                      </Stack>
                    </Box>
                  ) : (
                    <Box component="form" onSubmit={handleConfirmReset}>
                      <Stack spacing={2.25}>
                        <AppTextField
                          label="6-Digit Email OTP"
                          value={otpCode}
                          onChange={(e) => setOtpCode(e.target.value)}
                          required
                        />
                        <AppTextField
                          label="New Password"
                          type="password"
                          value={newResetPwd}
                          onChange={(e) => setNewResetPwd(e.target.value)}
                          required
                        />
                        <Divider />
                        <Stack direction="row" justifyContent="space-between" alignItems="center">
                          <AppButton
                            startIcon={<ArrowBackIcon />}
                            onClick={() => {
                              setOtpSent(false);
                              setShowReset(false);
                              setFeedback(null);
                            }}
                          >
                            Back to Sign In
                          </AppButton>
                          <Stack direction="row" spacing={1.5}>
                            <AppButton variant="outlined" onClick={() => setOtpSent(false)}>
                              Resend OTP
                            </AppButton>
                            <AppButton type="submit" variant="contained" color="success" disabled={submitting}>
                              {submitting ? 'Resetting...' : 'Confirm Reset'}
                            </AppButton>
                          </Stack>
                        </Stack>
                      </Stack>
                    </Box>
                  )}
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};
