import React, { useCallback, useEffect, useState } from 'react';
import {
  AppBar,
  Avatar,
  Badge,
  Box,
  Chip,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Stack,
  Toolbar,
  Tooltip,
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import LogoutIcon from '@mui/icons-material/Logout';
import DashboardOutlinedIcon from '@mui/icons-material/DashboardOutlined';
import SupervisorAccountOutlinedIcon from '@mui/icons-material/SupervisorAccountOutlined';
import ClassOutlinedIcon from '@mui/icons-material/ClassOutlined';
import AssessmentOutlinedIcon from '@mui/icons-material/AssessmentOutlined';
import HistoryOutlinedIcon from '@mui/icons-material/HistoryOutlined';
import PeopleOutlineIcon from '@mui/icons-material/PeopleOutline';
import PaymentsOutlinedIcon from '@mui/icons-material/PaymentsOutlined';
import LinkOutlinedIcon from '@mui/icons-material/LinkOutlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import CalendarMonthOutlinedIcon from '@mui/icons-material/CalendarMonthOutlined';
import BackupOutlinedIcon from '@mui/icons-material/BackupOutlined';
import NotificationsActiveOutlinedIcon from '@mui/icons-material/NotificationsActiveOutlined';
import ManageAccountsOutlinedIcon from '@mui/icons-material/ManageAccountsOutlined';
import AccountBalanceWalletOutlinedIcon from '@mui/icons-material/AccountBalanceWalletOutlined';
import SecurityOutlinedIcon from '@mui/icons-material/SecurityOutlined';
import { useLocation, useNavigate } from 'react-router-dom';
import { AppTypography } from '../components';
import { useClassPay } from '../context/ClassPayContext';
import { feeService } from '../services/feeService';
import { Role } from '../types';

const DRAWER_WIDTH = 268;

interface NavItem {
  label: string;
  path: string;
  icon: React.ReactNode;
}

const ROLE_MENUS: Record<Role, NavItem[]> = {
  super_admin: [
    { label: 'Dashboard', path: '/super-admin/dashboard', icon: <DashboardOutlinedIcon /> },
    { label: 'Admin Management', path: '/super-admin/admins', icon: <SupervisorAccountOutlinedIcon /> },
    { label: 'Class Management', path: '/super-admin/classes', icon: <ClassOutlinedIcon /> },
    { label: 'Reports & Export', path: '/super-admin/reports', icon: <AssessmentOutlinedIcon /> },
    { label: 'Audit Logs', path: '/super-admin/audit-logs', icon: <HistoryOutlinedIcon /> },
    { label: 'Academic Years', path: '/super-admin/academic-years', icon: <CalendarMonthOutlinedIcon /> },
    { label: 'Backup & Recovery', path: '/super-admin/backups', icon: <BackupOutlinedIcon /> },
    { label: 'RBAC & Profile', path: '/super-admin/profile', icon: <SecurityOutlinedIcon /> },
  ],
  admin: [
    { label: 'Dashboard', path: '/admin/dashboard', icon: <DashboardOutlinedIcon /> },
    { label: 'Class Management', path: '/admin/classes', icon: <ClassOutlinedIcon /> },
    { label: 'Student Management', path: '/admin/students', icon: <PeopleOutlineIcon /> },
    { label: 'Fee Management', path: '/admin/fees', icon: <PaymentsOutlinedIcon /> },
    { label: 'Payment Links', path: '/admin/payment-links', icon: <LinkOutlinedIcon /> },
    { label: 'Invoices & Receipts', path: '/admin/invoices', icon: <ReceiptLongOutlinedIcon /> },
    { label: 'Notifications', path: '/admin/notifications', icon: <NotificationsActiveOutlinedIcon /> },
    { label: 'Profile & Security', path: '/admin/profile', icon: <ManageAccountsOutlinedIcon /> },
  ],
  student: [
    { label: 'Dashboard', path: '/student/dashboard', icon: <DashboardOutlinedIcon /> },
    { label: 'Fee Details & Pay', path: '/student/fees', icon: <AccountBalanceWalletOutlinedIcon /> },
    { label: 'Transactions & Receipts', path: '/student/transactions', icon: <ReceiptLongOutlinedIcon /> },
    { label: 'Notifications', path: '/student/notifications', icon: <NotificationsActiveOutlinedIcon /> },
    { label: 'Profile & Password', path: '/student/profile', icon: <ManageAccountsOutlinedIcon /> },
  ],
};

const ROLE_LABELS: Record<Role, string> = {
  super_admin: 'Super Admin',
  admin: 'Class Admin',
  student: 'Student Portal',
};

export const PortalLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { currentUser, academicYears, logout } = useClassPay();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const navigate = useNavigate();
  const location = useLocation();

  const refreshUnreadNotifications = useCallback(async () => {
    if (currentUser?.role !== 'student') {
      setUnreadNotifications(0);
      return;
    }
    const res = await feeService.getReminders({ page: 1, limit: 1 });
    if (res.ok) {
      setUnreadNotifications(res.unreadCount ?? 0);
    }
  }, [currentUser?.role]);

  useEffect(() => {
    refreshUnreadNotifications();
  }, [refreshUnreadNotifications, location.pathname]);

  useEffect(() => {
    const handler = () => {
      refreshUnreadNotifications();
    };
    window.addEventListener('student-notifications-updated', handler);
    return () => window.removeEventListener('student-notifications-updated', handler);
  }, [refreshUnreadNotifications]);

  if (!currentUser) return null;

  const menuItems = ROLE_MENUS[currentUser.role];
  const currentYear = academicYears.find((y) => y.isCurrent)?.label ?? '2026-2027';

  const handleSignOut = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const drawerContent = (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <Box sx={{ px: 2.5, py: 2.25, display: 'flex', alignItems: 'center', gap: 1.5 }}>
        <Box
          sx={{
            width: 38,
            height: 38,
            borderRadius: 2.5,
            background: 'linear-gradient(135deg, #1E40AF 0%, #0F766E 100%)',
            color: 'white',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: 800,
            fontSize: '1.1rem',
          }}
        >
          ₹
        </Box>
        <Box>
          <AppTypography variant="subtitle1" fontWeight={800} lineHeight={1.1}>
            ClassPay
          </AppTypography>
          <AppTypography variant="caption" muted>
            {ROLE_LABELS[currentUser.role]}
          </AppTypography>
        </Box>
      </Box>
      <Divider />
      <List sx={{ px: 1.5, py: 1.5, flexGrow: 1 }}>
        {menuItems.map((item) => {
          const active = location.pathname === item.path;
          return (
            <ListItemButton
              key={item.path}
              selected={active}
              onClick={() => {
                navigate(item.path);
                setMobileOpen(false);
              }}
              sx={{
                borderRadius: 2.25,
                mb: 0.5,
                '&.Mui-selected': {
                  bgcolor: 'primary.main',
                  color: 'white',
                  '& .MuiListItemIcon-root': { color: 'white' },
                  '&:hover': { bgcolor: 'primary.dark' },
                },
              }}
            >
              <ListItemIcon sx={{ minWidth: 38 }}>
                {item.path === '/student/notifications' && unreadNotifications > 0 ? (
                  <Badge max={99}>
                    {item.icon}
                  </Badge>
                ) : (
                  item.icon
                )}
              </ListItemIcon>
              <ListItemText
                primary={item.label}
                primaryTypographyProps={{ fontSize: '0.88rem', fontWeight: active ? 700 : 500 }}
              />
            </ListItemButton>
          );
        })}
      </List>
      <Divider />
      <Box sx={{ p: 2 }}>
        <Stack direction="row" spacing={1.5} alignItems="center">
          <Avatar sx={{ bgcolor: 'secondary.main', width: 36, height: 36, fontSize: '0.85rem' }}>
            {currentUser.avatarInitials}
          </Avatar>
          <Box sx={{ minWidth: 0, flexGrow: 1 }}>
            <AppTypography variant="body2" bold noWrap>
              {currentUser.name}
            </AppTypography>
            <AppTypography variant="caption" muted noWrap display="block">
              {currentUser.id}
            </AppTypography>
          </Box>
          <Tooltip title="Logout">
            <IconButton size="small" color="error" onClick={handleSignOut}>
              <LogoutIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Stack>
      </Box>
    </Box>
  );

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: 'background.default' }}>
      <AppBar
        position="fixed"
        color="inherit"
        elevation={0}
        sx={{
          width: { md: `calc(100% - ${DRAWER_WIDTH}px)` },
          ml: { md: `${DRAWER_WIDTH}px` },
          borderBottom: '1px solid',
          borderColor: 'divider',
          bgcolor: 'rgba(255,255,255,0.92)',
          backdropFilter: 'blur(8px)',
        }}
      >
        <Toolbar sx={{ justifyContent: 'space-between', gap: 2 }}>
          <Stack direction="row" spacing={1.5} alignItems="center">
            <IconButton
              edge="start"
              onClick={() => setMobileOpen(!mobileOpen)}
              sx={{ display: { md: 'none' } }}
            >
              <MenuIcon />
            </IconButton>
            <Chip label={`AY ${currentYear}`} size="small" color="primary" variant="outlined" />
            <AppTypography variant="body2" muted sx={{ display: { xs: 'none', sm: 'block' } }}>
              Authenticated Session • Role-Based Access Active
            </AppTypography>
          </Stack>

          <Stack direction="row" spacing={1.5} alignItems="center">
            {currentUser.role === 'student' && (
              <Tooltip title="Notifications">
                <IconButton
                  color={unreadNotifications > 0 ? 'primary' : 'default'}
                  onClick={() => navigate('/student/notifications')}
                  size="small"
                >
                  <Badge badgeContent={unreadNotifications} color="error" max={99}>
                    <NotificationsActiveOutlinedIcon fontSize="small" />
                  </Badge>
                </IconButton>
              </Tooltip>
            )}
            <Chip
              label={ROLE_LABELS[currentUser.role]}
              size="small"
              color="primary"
              variant="filled"
            />
            <Tooltip title="Sign Out">
              <IconButton color="default" onClick={handleSignOut} size="small">
                <LogoutIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          </Stack>
        </Toolbar>
      </AppBar>

      <Box component="nav" sx={{ width: { md: DRAWER_WIDTH }, flexShrink: { md: 0 } }}>
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={() => setMobileOpen(false)}
          ModalProps={{ keepMounted: true }}
          sx={{
            display: { xs: 'block', md: 'none' },
            '& .MuiDrawer-paper': { boxSizing: 'border-box', width: DRAWER_WIDTH },
          }}
        >
          {drawerContent}
        </Drawer>
        <Drawer
          variant="permanent"
          open
          sx={{
            display: { xs: 'none', md: 'block' },
            '& .MuiDrawer-paper': {
              boxSizing: 'border-box',
              width: DRAWER_WIDTH,
              borderRight: '1px solid',
              borderColor: 'divider',
            },
          }}
        >
          {drawerContent}
        </Drawer>
      </Box>

      <Box
        component="main"
        sx={{
          flexGrow: 1,
          p: { xs: 2, sm: 3 },
          mt: 8,
          width: { md: `calc(100% - ${DRAWER_WIDTH}px)` },
          maxWidth: '100%',
        }}
      >
        {children}
      </Box>
    </Box>
  );
};
