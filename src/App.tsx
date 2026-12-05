import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { useClassPay } from './context/ClassPayContext';
import { Role } from './types';
import { PortalLayout } from './layouts/PortalLayout';
import { RbacGuard } from './components/RbacGuard';
import { ProfileSecurityPage } from './components/ProfileSecurityPage';
import { AuthPortalPage } from './pages/auth/AuthPortalPage';
import { SuperAdminDashboard } from './pages/superAdmin/SuperAdminDashboard';
import { AdminManagementPage } from './pages/superAdmin/AdminManagementPage';
import { SuperAdminClassesPage } from './pages/superAdmin/SuperAdminClassesPage';
import { ReportsPage } from './pages/superAdmin/ReportsPage';
import { AuditLogsPage } from './pages/superAdmin/AuditLogsPage';
import { AcademicYearsPage } from './pages/superAdmin/AcademicYearsPage';
import { BackupManagementPage } from './pages/superAdmin/BackupManagementPage';
import { RbacProfilePage } from './pages/superAdmin/RbacProfilePage';
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { AdminClassesPage } from './pages/admin/AdminClassesPage';
import { StudentManagementPage } from './pages/admin/StudentManagementPage';
import { FeeManagementPage } from './pages/admin/FeeManagementPage';
import { PaymentLinksPage } from './pages/admin/PaymentLinksPage';
import { InvoicesReceiptsPage } from './pages/admin/InvoicesReceiptsPage';
import { NotificationsPage } from './pages/admin/NotificationsPage';
import { StudentDashboard } from './pages/student/StudentDashboard';
import { StudentFeesPage } from './pages/student/StudentFeesPage';
import { StudentTransactionsPage } from './pages/student/StudentTransactionsPage';
import { StudentNotificationsPage } from './pages/student/StudentNotificationsPage';

function getHomePath(role: Role): string {
  if (role === 'super_admin') return '/super-admin/dashboard';
  if (role === 'admin') return '/admin/dashboard';
  return '/student/dashboard';
}

const RolePortal: React.FC<{ role: Role; children: React.ReactNode }> = ({ role, children }) => (
  <RbacGuard allowedRoles={[role]}>
    <PortalLayout>{children}</PortalLayout>
  </RbacGuard>
);

export const App: React.FC = () => {
  const { currentUser } = useClassPay();

  return (
    <Routes>
      <Route
        path="/login"
        element={currentUser ? <Navigate to={getHomePath(currentUser.role)} replace /> : <AuthPortalPage />}
      />

      {/* Super Admin Portal */}
      <Route
        path="/super-admin/dashboard"
        element={
          <RolePortal role="super_admin">
            <SuperAdminDashboard />
          </RolePortal>
        }
      />
      <Route
        path="/super-admin/admins"
        element={
          <RolePortal role="super_admin">
            <AdminManagementPage />
          </RolePortal>
        }
      />
      <Route
        path="/super-admin/classes"
        element={
          <RolePortal role="super_admin">
            <SuperAdminClassesPage />
          </RolePortal>
        }
      />
      <Route
        path="/super-admin/reports"
        element={
          <RolePortal role="super_admin">
            <ReportsPage />
          </RolePortal>
        }
      />
      <Route
        path="/super-admin/audit-logs"
        element={
          <RolePortal role="super_admin">
            <AuditLogsPage />
          </RolePortal>
        }
      />
      <Route
        path="/super-admin/academic-years"
        element={
          <RolePortal role="super_admin">
            <AcademicYearsPage />
          </RolePortal>
        }
      />
      <Route
        path="/super-admin/backups"
        element={
          <RolePortal role="super_admin">
            <BackupManagementPage />
          </RolePortal>
        }
      />
      <Route
        path="/super-admin/profile"
        element={
          <RolePortal role="super_admin">
            <RbacProfilePage />
          </RolePortal>
        }
      />

      {/* Admin Portal */}
      <Route
        path="/admin/dashboard"
        element={
          <RolePortal role="admin">
            <AdminDashboard />
          </RolePortal>
        }
      />
      <Route
        path="/admin/classes"
        element={
          <RolePortal role="admin">
            <AdminClassesPage />
          </RolePortal>
        }
      />
      <Route
        path="/admin/students"
        element={
          <RolePortal role="admin">
            <StudentManagementPage />
          </RolePortal>
        }
      />
      <Route
        path="/admin/fees"
        element={
          <RolePortal role="admin">
            <FeeManagementPage />
          </RolePortal>
        }
      />
      <Route
        path="/admin/payment-links"
        element={
          <RolePortal role="admin">
            <PaymentLinksPage />
          </RolePortal>
        }
      />
      <Route
        path="/admin/invoices"
        element={
          <RolePortal role="admin">
            <InvoicesReceiptsPage />
          </RolePortal>
        }
      />
      <Route
        path="/admin/notifications"
        element={
          <RolePortal role="admin">
            <NotificationsPage />
          </RolePortal>
        }
      />
      <Route
        path="/admin/profile"
        element={
          <RolePortal role="admin">
            <ProfileSecurityPage />
          </RolePortal>
        }
      />

      {/* Student Portal */}
      <Route
        path="/student/dashboard"
        element={
          <RolePortal role="student">
            <StudentDashboard />
          </RolePortal>
        }
      />
      <Route
        path="/student/fees"
        element={
          <RolePortal role="student">
            <StudentFeesPage />
          </RolePortal>
        }
      />
      <Route
        path="/student/transactions"
        element={
          <RolePortal role="student">
            <StudentTransactionsPage />
          </RolePortal>
        }
      />
      <Route
        path="/student/notifications"
        element={
          <RolePortal role="student">
            <StudentNotificationsPage />
          </RolePortal>
        }
      />
      <Route
        path="/student/profile"
        element={
          <RolePortal role="student">
            <ProfileSecurityPage />
          </RolePortal>
        }
      />

      <Route path="*" element={<Navigate to={currentUser ? getHomePath(currentUser.role) : '/login'} replace />} />
    </Routes>
  );
};

export default App;
