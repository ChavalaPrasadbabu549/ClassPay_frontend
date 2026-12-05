import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Divider,
  Grid,
  Stack,
} from '@mui/material';
import DevicesIcon from '@mui/icons-material/Devices';
import KeyIcon from '@mui/icons-material/Key';
import LogoutIcon from '@mui/icons-material/Logout';
import RefreshIcon from '@mui/icons-material/Refresh';
import SaveIcon from '@mui/icons-material/Save';
import SecurityIcon from '@mui/icons-material/Security';
import { useNavigate } from 'react-router-dom';
import { useClassPay } from '../context/ClassPayContext';
import { ApiSessionToken, authService } from '../services/authService';
import { AppButton, AppTable, AppTextField, AppTypography, TableColumn } from './common';

function formatTimestamp(value?: string): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString();
}

export const ProfileSecurityPage: React.FC = () => {
  const { currentUser, refreshProfile, updateProfile, changePassword, logout } = useClassPay();
  const navigate = useNavigate();

  const [name, setName] = useState(currentUser?.name ?? '');
  const [email, setEmail] = useState(currentUser?.email ?? '');
  const [mobile, setMobile] = useState(currentUser?.mobile ?? '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  const [currentPwd, setCurrentPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [savingPwd, setSavingPwd] = useState(false);
  const [pwdFeedback, setPwdFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  const [sessions, setSessions] = useState<ApiSessionToken[]>([]);
  const [sessionsLoading, setSessionsLoading] = useState(true);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [sessionPage, setSessionPage] = useState(1);
  const [sessionLimit, setSessionLimit] = useState(10);
  const [sessionTotal, setSessionTotal] = useState(0);
  const [sessionSearch, setSessionSearch] = useState('');
  const [sessionFeedback, setSessionFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  const loadSessions = useCallback(async () => {
    setSessionsLoading(true);
    const res = await authService.getSessions({
      page: sessionPage,
      limit: sessionLimit,
      search: sessionSearch,
    });
    if (res.ok && res.data) {
      setSessions(res.data);
      setSessionTotal(res.pagination?.total ?? res.data.length);
    } else {
      setSessionFeedback({ ok: false, msg: res.message });
    }
    setSessionsLoading(false);
  }, [sessionPage, sessionLimit, sessionSearch]);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  useEffect(() => {
    if (!currentUser) return;
    setName(currentUser.name);
    setEmail(currentUser.email);
    setMobile(currentUser.mobile);
  }, [currentUser]);

  if (!currentUser) return null;

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileFeedback(null);
    const res = await updateProfile(name, email, mobile);
    setSavingProfile(false);
    setProfileFeedback({ ok: res.ok, msg: res.message });
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPwd !== confirmPwd) {
      setPwdFeedback({ ok: false, msg: 'New password and confirmation do not match.' });
      return;
    }
    setSavingPwd(true);
    setPwdFeedback(null);
    const res = await changePassword(currentPwd, newPwd);
    setSavingPwd(false);
    setPwdFeedback({ ok: res.ok, msg: res.message });
    if (res.ok) {
      setCurrentPwd('');
      setNewPwd('');
      setConfirmPwd('');
      await loadSessions();
    }
  };

  const handleRevokeSession = async (session: ApiSessionToken) => {
    setRevokingId(session._id);
    setSessionFeedback(null);
    const res = await authService.revokeSession(session._id);
    setRevokingId(null);
    setSessionFeedback({ ok: res.ok, msg: res.message });
    if (res.ok) {
      await loadSessions();
    }
  };

  const sessionColumns: TableColumn<ApiSessionToken>[] = [
    {
      id: 'id',
      label: 'Session ID',
      render: (s) => (
        <AppTypography variant="body2" fontWeight={600}>
          {s.sessionCode}
        </AppTypography>
      ),
    },
    {
      id: 'user',
      label: 'User / Role',
      render: (s) => `${s.userCode} (${s.role})`,
    },
    {
      id: 'device',
      label: 'Device & Browser',
      render: (s) => (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <AppTypography variant="body2" fontWeight={600}>
            {s.device}
          </AppTypography>
          {s.current && <Chip label="Current" size="small" color="success" />}
        </Box>
      ),
    },
    { id: 'ip', label: 'IP Address', render: (s) => s.ipAddress },
    { id: 'issuedAt', label: 'Issued At', render: (s) => formatTimestamp(s.issuedAt) },
    { id: 'expiresAt', label: 'Expires At', render: (s) => formatTimestamp(s.expiresAt) },
    {
      id: 'action',
      label: 'Action',
      align: 'right',
      render: (s) => (
        <AppButton
          size="small"
          color="error"
          disabled={s.current || revokingId === s._id}
          onClick={() => handleRevokeSession(s)}
        >
          {s.current ? 'Active' : revokingId === s._id ? 'Revoking...' : 'Revoke Token'}
        </AppButton>
      ),
    },
  ];

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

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
          <AppTypography variant="h5">Profile &amp; Session Security</AppTypography>
          <AppTypography variant="body2" muted>
            Manage account details, rotate credentials, and inspect active authentication sessions.
          </AppTypography>
        </Box>
        <AppButton variant="outlined" color="error" startIcon={<LogoutIcon />} onClick={handleLogout}>
          Logout Session
        </AppButton>
      </Stack>

      <Grid container spacing={3}>
        <Grid item xs={12} md={6}>
          <Card sx={{ height: '100%' }}>
            <CardContent sx={{ p: 3 }}>
              <AppTypography variant="h6" gutterBottom>
                Account Details
              </AppTypography>
              <AppTypography variant="body2" muted sx={{ mb: 2.5 }}>
                Role: <strong>{currentUser.role.replace('_', ' ').toUpperCase()}</strong> • ID:{' '}
                <strong>{currentUser.id}</strong>
              </AppTypography>
              {profileFeedback && (
                <Alert
                  severity={profileFeedback.ok ? 'success' : 'error'}
                  sx={{ mb: 2 }}
                  onClose={() => setProfileFeedback(null)}
                >
                  {profileFeedback.msg}
                </Alert>
              )}
              <Stack component="form" spacing={2} onSubmit={handleSaveProfile}>
                <AppTextField label="Full Name" value={name} onChange={(e) => setName(e.target.value)} required />
                <AppTextField
                  label="Email Address"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
                <AppTextField label="Mobile Number" value={mobile} onChange={(e) => setMobile(e.target.value)} required />
                <Box>
                  <AppButton type="submit" variant="contained" startIcon={<SaveIcon />} disabled={savingProfile}>
                    {savingProfile ? 'Updating...' : 'Update Profile'}
                  </AppButton>
                </Box>
              </Stack>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={6}>
          <Card sx={{ height: '100%' }}>
            <CardContent sx={{ p: 3 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                <KeyIcon color="primary" fontSize="small" />
                <AppTypography variant="h6">Change Password</AppTypography>
              </Box>
              <AppTypography variant="body2" muted sx={{ mb: 2.5 }}>
                Updating your password invalidates older session tokens across other devices.
              </AppTypography>
              {pwdFeedback && (
                <Alert severity={pwdFeedback.ok ? 'success' : 'error'} sx={{ mb: 2 }}>
                  {pwdFeedback.msg}
                </Alert>
              )}
              <Stack component="form" spacing={2} onSubmit={handleChangePassword}>
                <AppTextField
                  label="Current Password"
                  type="password"
                  value={currentPwd}
                  onChange={(e) => setCurrentPwd(e.target.value)}
                  required
                />
                <AppTextField
                  label="New Password"
                  type="password"
                  value={newPwd}
                  onChange={(e) => setNewPwd(e.target.value)}
                  required
                />
                <AppTextField
                  label="Confirm New Password"
                  type="password"
                  value={confirmPwd}
                  onChange={(e) => setConfirmPwd(e.target.value)}
                  required
                />
                <Box>
                  <AppButton type="submit" variant="contained" color="secondary" startIcon={<SecurityIcon />} disabled={savingPwd}>
                    {savingPwd ? 'Updating...' : 'Change Password'}
                  </AppButton>
                </Box>
              </Stack>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12}>
          <Card>
            <CardContent sx={{ p: 3 }}>
              <Stack
                direction={{ xs: 'column', sm: 'row' }}
                justifyContent="space-between"
                alignItems={{ sm: 'center' }}
                spacing={2}
                sx={{ mb: 1.5 }}
              >
                <Box>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                    <DevicesIcon color="primary" fontSize="small" />
                    <AppTypography variant="h6">Session &amp; Token Management ({sessionTotal})</AppTypography>
                  </Box>
                  <AppTypography variant="body2" muted>
                    {currentUser.role === 'super_admin'
                      ? 'Active sessions issued across portals. Revoke unfamiliar devices immediately.'
                      : 'Active sessions issued for your account. Revoke unfamiliar devices immediately.'}
                  </AppTypography>
                </Box>
                <Stack direction="row" spacing={1.5} alignItems="center">
                  <AppTextField
                    size="small"
                    fullWidth={false}
                    placeholder="Search user, device, IP..."
                    value={sessionSearch}
                    onChange={(e) => {
                      setSessionSearch(e.target.value);
                      setSessionPage(1);
                    }}
                    sx={{ minWidth: 220 }}
                  />
                  <AppButton
                    variant="outlined"
                    size="small"
                    startIcon={<RefreshIcon />}
                    onClick={loadSessions}
                    disabled={sessionsLoading}
                  >
                    Refresh
                  </AppButton>
                </Stack>
              </Stack>

              {sessionFeedback && (
                <Alert
                  severity={sessionFeedback.ok ? 'success' : 'error'}
                  sx={{ mb: 2 }}
                  onClose={() => setSessionFeedback(null)}
                >
                  {sessionFeedback.msg}
                </Alert>
              )}

              <Divider sx={{ mb: 2 }} />
              {sessionsLoading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', py: 5 }}>
                  <CircularProgress size={28} />
                </Box>
              ) : (
                <AppTable
                  columns={sessionColumns}
                  rows={sessions}
                  rowKey={(s) => s._id}
                  emptyMessage="No active sessions found."
                  pagination={{
                    page: sessionPage,
                    limit: sessionLimit,
                    total: sessionTotal,
                    onPageChange: setSessionPage,
                    onRowsPerPageChange: (nextLimit) => {
                      setSessionLimit(nextLimit);
                      setSessionPage(1);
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
