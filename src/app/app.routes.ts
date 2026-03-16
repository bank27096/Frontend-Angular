import { Routes } from '@angular/router';
import { Login } from './features/auth/login/login';
import { Register } from './features/auth/register/register';
import { Dashboard } from './pages/dashboard/dashboard';
import { authGuard } from './core/guards/auth-guard';
import { AdminService } from './core/services/adminService';
import { AdminUsers } from './pages/admin-users/admin-users';
import { roleGuard } from './core/guards/role-guard';
import { PendingApproval } from './pages/pending-approval/pending-approval';
import { employeeGuard } from './core/guards/employee-guard';
import { AppShell } from './layout/app-shell/app-shell';
import { AdminDepartments } from './pages/admin-departments/admin-departments';
import { AdminRoles } from './pages/admin-roles/admin-roles';
import { Profile } from './pages/profile/profile';
import { AdminAudit } from './pages/admin-audit/admin-audit';
import { VerifyEmail } from './features/auth/verify-email/verify-email';
import { ForgotPassword } from './features/forgot-password/forgot-password';

export const routes: Routes = [
  // { path: '', redirectTo: 'login', pathMatch: 'full' },
  {
    path: '',
    component: AppShell,
    canActivate: [authGuard],
    children: [
      // { path: '**', redirectTo: 'dashboard' },
      { path: 'pending-approval', component: PendingApproval },
      { path: 'profile', component: Profile },
      { path: 'admin/audit-logs', component: AdminAudit, canActivate: [roleGuard(['ITADMIN'])] },
      { path: 'dashboard', component: Dashboard, canActivate: [employeeGuard] },
      { path: 'admin/users', component: AdminUsers, canActivate: [roleGuard(['ITADMIN'])] },
      {path: 'admin/departments',component: AdminDepartments, canActivate: [roleGuard(['ITADMIN'])]},
      {
        path: 'admin/roles',
        component: AdminRoles,
        canActivate: [roleGuard(['ITADMIN'])],
      },
    ],
  },
  { path: 'login', component: Login },
  { path: 'register', component: Register },
  { path: 'verify-email', component: VerifyEmail },
  { path: 'forgot-password', component: ForgotPassword },
  { path: '**', redirectTo: 'login' },
];
