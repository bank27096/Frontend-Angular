import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService, AdminUser, ActivityLogItem } from '../../core/services/adminService';

@Component({
  selector: 'app-admin-user',
  standalone: true,
  imports: [FormsModule, CommonModule],
  templateUrl: './admin-users.html',
  styleUrls: ['./admin-users.scss'],
})
export class AdminUsers implements OnInit {
  // ── Data ──────────────────────────────────────────────────────
  users: AdminUser[] = [];
  departments: Array<{ id: number; code: string; name: string }> = [];
  roles: Array<{ id: number; code: string; name: string }> = [];

  // ── State ─────────────────────────────────────────────────────
  loading = false;
  error = '';

  // ── Pagination ────────────────────────────────────────────────
  currentPage = 1;
  pageSize = 20;
  totalUsers = 0;
  get totalPages() {
    return Math.ceil(this.totalUsers / this.pageSize);
  }

  // ── Filters ──────────────────────────────────────────────────
  filterStatus = '';
  filterSearch = '';
  filterDepartment = '';
  filterRole = '';
  filterCreatedFrom = '';
  filterCreatedTo = '';

  // ── Edit panel ───────────────────────────────────────────────
  editUser: AdminUser | null = null;
  editDepartmentCode = '';
  editRoleCodes: string[] = [];
  editStatus = '';
  editIsActive = true;

  // ── Approve panel ────────────────────────────────────────────
  selectedUser: AdminUser | null = null;
  selectedDepartmentCode = '';
  selectRoleCodes: string[] = [];

  // ── Activity panel ───────────────────────────────────────────
  activityUser: AdminUser | null = null;
  activityItems: ActivityLogItem[] = [];
  activityLoading = false;
  activityError = '';
  activityPage = 1;
  activityTotal = 0;
  activityPageSize = 20;
  activityTypeFilter: '' | 'actor' | 'target' = '';

  // ── Activity map popup ───────────────────────────────────────
  actMapItem: ActivityLogItem | null = null;
  actMapUrl: SafeResourceUrl | null = null;
  get activityTotalPages() {
    return Math.ceil(this.activityTotal / this.activityPageSize);
  }

  constructor(
    private adminService: AdminService,
    private cdr: ChangeDetectorRef,
    private sanitizer: DomSanitizer,
  ) {}

  ngOnInit(): void {
    this.load();
  }

  // ── Load users (with filters) ─────────────────────────────────
  load(page = 1) {
    this.loading = true;
    this.error = '';
    this.currentPage = page;

    this.adminService
      .getUsers({
        status: this.filterStatus || undefined,
        search: this.filterSearch || undefined,
        department: this.filterDepartment || undefined,
        role: this.filterRole || undefined,
        createdFrom: this.filterCreatedFrom || undefined,
        createdTo: this.filterCreatedTo || undefined,
        page,
        pageSize: this.pageSize,
      })
      .subscribe({
        next: (res) => {
          this.users = res.items;
          this.totalUsers = res.total;
          this.loading = false;
          this.cdr.detectChanges();
        },
        error: () => {
          this.loading = false;
          this.error = 'โหลดรายชื่อผู้ใช้ล้มเหลว';
          this.cdr.detectChanges();
        },
      });

    this.adminService.getDepartments().subscribe({ next: (d) => (this.departments = d) });
    this.adminService.getRoles().subscribe({ next: (r) => (this.roles = r) });
  }

  search() {
    this.load(1);
  }

  resetFilter() {
    this.filterStatus = '';
    this.filterSearch = '';
    this.filterDepartment = '';
    this.filterRole = '';
    this.filterCreatedFrom = '';
    this.filterCreatedTo = '';
    this.load(1);
  }

  goToPage(p: number) {
    if (p < 1 || p > this.totalPages) return;
    this.load(p);
  }

  // ── Edit ──────────────────────────────────────────────────────
  openEdit(u: AdminUser) {
    this.editUser = u;
    this.editDepartmentCode = u.department || '';
    this.editRoleCodes = [...u.roles];
    this.editStatus = u.status;
    this.editIsActive = u.isActive;
  }

  saveEdit() {
    if (!this.editUser) return;
    this.loading = true;
    this.adminService
      .updateUser(this.editUser.id, {
        departmentCode: this.editDepartmentCode,
        roles: this.editRoleCodes,
        status: this.editStatus,
        isActive: this.editIsActive,
      })
      .subscribe({
        next: () => {
          this.loading = false;
          this.editUser = null;
          this.load(this.currentPage);
        },
        error: (err: any) => {
          this.loading = false;
          this.error = err?.error ?? 'Update failed';
          this.cdr.detectChanges();
        },
      });
  }

  toggleEditRole(code: string, checked: boolean) {
    const c = code.toUpperCase();
    if (checked) {
      if (!this.editRoleCodes.includes(c)) this.editRoleCodes.push(c);
    } else {
      this.editRoleCodes = this.editRoleCodes.filter((x) => x !== c);
    }
  }

  // ── Approve ──────────────────────────────────────────────────
  openApprove(u: AdminUser) {
    this.selectedUser = u;
    this.selectedDepartmentCode = '';
    this.selectRoleCodes = [];
  }

  toggleRole(code: string, checked: boolean) {
    const c = code.toUpperCase();
    if (checked) {
      if (!this.selectRoleCodes.includes(c)) this.selectRoleCodes.push(c);
    } else {
      this.selectRoleCodes = this.selectRoleCodes.filter((x) => x !== c);
    }
  }

  approve() {
    if (!this.selectedUser) return;
    if (!this.selectedDepartmentCode) {
      this.error = 'กรุณาเลือก Department';
      return;
    }
    this.loading = true;
    this.adminService
      .approveUser(this.selectedUser.id, {
        departmentCode: this.selectedDepartmentCode,
        roles: this.selectRoleCodes,
      })
      .subscribe({
        next: () => {
          this.loading = false;
          this.selectedUser = null;
          this.load(this.currentPage);
        },
        error: (err) => {
          this.loading = false;
          this.error = err?.error ?? 'Approve failed';
          this.cdr.detectChanges();
        },
      });
  }

  // ── Activity panel ───────────────────────────────────────────
  openActivity(u: AdminUser) {
    this.activityUser = u;
    this.activityItems = [];
    this.activityPage = 1;
    this.activityTypeFilter = '';
    this.loadActivity(1);
  }

  closeActivity() {
    this.activityUser = null;
  }

  loadActivity(page = 1) {
    if (!this.activityUser) return;
    this.activityLoading = true;
    this.activityError = '';
    this.activityPage = page;

    this.adminService
      .getUserActivity(this.activityUser.id, {
        type: this.activityTypeFilter || undefined,
        page,
        pageSize: this.activityPageSize,
      })
      .subscribe({
        next: (res) => {
          this.activityItems = res.items;
          this.activityTotal = res.total;
          this.activityLoading = false;
          this.cdr.detectChanges();
        },
        error: () => {
          this.activityLoading = false;
          this.activityError = 'โหลด activity ล้มเหลว';
          this.cdr.detectChanges();
        },
      });
  }

  onActivityTypeChange() {
    this.loadActivity(1);
  }

  goActivityPage(p: number) {
    if (p < 1 || p > this.activityTotalPages) return;
    this.loadActivity(p);
  }

  // ── Helpers ───────────────────────────────────────────────────
  joinRoles(roles: string[]): string {
    return roles.join(', ');
  }

  actionIcon(action: string): string {
    const map: Record<string, string> = {
      Login: '🔐',
      LoginFailed: '❌',
      Logout: '🚪',
      ApproveUser: '✅',
      UpdateUser: '✏️',
      DisableUser: '🚫',
      EnableUser: '♻️',
      ChangePassword: '🔑',
      RevokeSession: '🔒',
    };
    return map[action] ?? '📋';
  }

  // ── Location helpers ─────────────────────────────────────────
  parseGeo(locJson: string | null): any | null {
    if (!locJson) return null;
    try {
      return JSON.parse(locJson);
    } catch {
      return null;
    }
  }

  locationLabel(item: ActivityLogItem): string {
    const g = this.parseGeo(item.locationInfo);
    if (!g) return item.ipAddress ?? '';
    const city = g.City ?? g.StateProv;
    const flag = g.CountryEmoji ?? '';
    const country = g.CountryName;
    if (city && country) return `${flag} ${city}, ${country}`;
    if (country) return `${flag} ${country}`;
    return item.ipAddress ?? '';
  }

  hasMap(item: ActivityLogItem): boolean {
    const g = this.parseGeo(item.locationInfo);
    return !!(g?.Latitude && g?.Longitude);
  }

  openActMap(item: ActivityLogItem): void {
    const g = this.parseGeo(item.locationInfo);
    if (!g?.Latitude || !g?.Longitude) return;
    this.actMapItem = item;
    const url =
      `https://www.openstreetmap.org/export/embed.html` +
      `?bbox=${g.Longitude - 0.15},${g.Latitude - 0.15},${g.Longitude + 0.15},${g.Latitude + 0.15}` +
      `&layer=mapnik&marker=${g.Latitude},${g.Longitude}`;
    this.actMapUrl = this.sanitizer.bypassSecurityTrustResourceUrl(url);
  }

  closeActMap(): void {
    this.actMapItem = null;
    this.actMapUrl = null;
  }

  actionLabel(item: ActivityLogItem): string {
    if (item.perspective === 'actor') return item.action;
    return `${item.action} (ถูกกระทำ)`;
  }
  // ✅ แสดง location ล่าสุดของ user ในตาราง User Management
  lastLoginLabel(user: AdminUser): string {
    const ip = user.lastLoginIp ?? '';
    const g = this.parseGeo(user.lastLoginLocation);

    if (ip === '::1' || ip === '127.0.0.1') return '🏠 Local';
    if (!g) return ip || '';

    const flag = g.CountryEmoji ?? '';
    const city = g.City ?? g.StateProv ?? '';
    const country = g.CountryName ?? '';

    if (city && country) return `${flag} ${city}, ${country}`;
    if (country) return `${flag} ${country}`;
    return ip;
  }
}
