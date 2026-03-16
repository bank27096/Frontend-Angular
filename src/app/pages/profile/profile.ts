import { TokenService } from './../../core/services/tokenService';
import { Component, OnInit, ChangeDetectorRef, NgZone } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService, SessionDto, LocationInfoDto } from '../../core/services/authService';
import { finalize } from 'rxjs';
import { Router } from '@angular/router';

type ProfileData = {
  id: string;
  username: string;
  email: string;
  status: string;
  isActive: boolean;
  department: string | null;
  departmentName: string | null;
  roles: string[];
  createdAt: string;
};

type ParsedDevice = { icon: string; name: string };

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './profile.html',
  styleUrl: './profile.scss',
})
export class Profile implements OnInit {
  profile: ProfileData | null = null;
  loading = false;

  // Email edit
  editEmail = '';
  profileError = '';
  profileSuccess = '';
  savingProfile = false;

  // Password change
  currentPassword = '';
  newPassword = '';
  confirmPassword = '';
  passwordError = '';
  passwordSuccess = '';
  savingPassword = false;
  showPasswords = false;

  //tab

  activeTab: 'info' | 'password' | 'security' | 'sessions' = 'info';
  // profileError: string | null = null;
  // profileSuccess: string | null = null;

  twoFaEnabled = false;
  twoFaLoading = false;

  // Setup flow
  setupStep: 'idle' | 'qr' | 'confirm' | 'done' = 'idle';
  qrCodeImage = '';
  qrSecret = '';
  setupCode = '';
  setupError = '';
  backupCodes: string[] = [];

  // Disable flow
  showDisableForm = false;
  disableCode = '';
  disableError = '';
  disableSuccess = '';

  // ── Sessions ──
  sessions: SessionDto[] = [];
  sessionsLoading = false;
  sessionsError = '';
  sessionsSuccess = '';
  revokingId: number | null = null;
  revokingAll = false;

  constructor(
    private authService: AuthService,
    private cdr: ChangeDetectorRef,
    private tokenService: TokenService,
    private router: Router,
    // private zone: NgZone,
  ) {}

  ngOnInit(): void {
    this.loadProfile();
  }
  // ── Load Profile ─────────────────────────────────────────────────────────
  loadProfile() {
    this.loading = true;
    this.authService.getProfile().subscribe({
      next: (data: ProfileData) => {
        this.profile = data;
        this.editEmail = data.email;
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.loading = false;
        this.profileError = 'Failed to load profile';
        this.cdr.detectChanges();
      },
    });
  }
  // ── Tab Switch ────────────────────────────────────────────────────────────

  setTab(tab: 'info' | 'password' | 'security' | 'sessions') {
    this.activeTab = tab;
    this.profileError = '';
    this.profileSuccess = '';
    this.passwordError = '';
    this.passwordSuccess = '';
    this.sessionsError = '';
    this.sessionsSuccess = '';
    this.setupStep = 'idle';
    this.showDisableForm = false;

    if (tab === 'security') this.load2FaStatus();
    if (tab === 'sessions') this.loadSessions();
  }

  saveProfile() {
    this.profileError = '';
    this.profileSuccess = '';

    const email = this.editEmail.trim();
    if (!email) {
      this.profileError = 'Email is required';
      return;
    }
    if (!email.includes('@')) {
      this.profileError = 'Invalid email format';
      return;
    }

    this.savingProfile = true;
    this.authService.updateProfile({ email }).subscribe({
      next: () => {
        this.savingProfile = false;
        this.profileSuccess = 'Email update successfully';
        if (this.profile) this.profile.email = email;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.savingProfile = false;
        this.profileError = err?.error ?? 'Update failed';
        this.cdr.detectChanges();
      },
    });
  }

  changePassword() {
    this.passwordError = '';
    this.passwordSuccess = '';

    if (!this.currentPassword) {
      this.passwordError = 'Current password is required';
      return;
    }
    if (!this.newPassword || this.newPassword.length < 8) {
      this.passwordError = 'New password must be at least 8 characters';
      return;
    }
    if (this.newPassword !== this.confirmPassword) {
      this.passwordError = 'New password and confirm password do not match';
      return;
    }

    if (this.currentPassword === this.newPassword) {
      this.passwordError = 'New password must be different from current password';
      return;
    }

    this.savingPassword = true;
    this.authService
      .changePassword({
        currentPassword: this.currentPassword,
        newPassword: this.newPassword,
      })
      .subscribe({
        next: () => {
          this.savingPassword = false;
          this.passwordSuccess =
            'Password changed suucessfully. Other seccions have been logged out';
          this.currentPassword = '';
          this.newPassword = '';
          this.confirmPassword = '';
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.savingPassword = false;
          this.passwordError = err?.error ?? 'Password change failed';
          this.cdr.detectChanges();
        },
      });
  }

  load2FaStatus() {
    this.twoFaLoading = true;
    this.authService.getTwoFactorStatus().subscribe({
      next: (res) => {
        this.twoFaEnabled = res.isTwoFactorEnabled;
        this.twoFaLoading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.twoFaLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  startSetup() {
    this.setupError = '';
    this.setupStep = 'qr';
    this.twoFaLoading = true;

    this.authService.getTwoFactorSetup().subscribe({
      next: (res) => {
        this.qrCodeImage = res.qrCodeImage;
        this.qrSecret = res.secret;
        this.twoFaLoading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.setupStep = 'idle';
        this.setupError = err?.error?.message ?? 'Failed to start setup';
        this.twoFaLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  confirmSetup() {
    if (!this.setupCode || this.setupCode.length < 6) {
      this.setupError = 'Please enter the 6-digit code from your app';
      return;
    }
    this.setupError = '';
    this.twoFaLoading = true;

    this.authService.confirmTwoFactorSetup(this.setupCode.trim()).subscribe({
      next: (res) => {
        this.backupCodes = res.backupCodes;
        this.setupStep = 'done';
        this.twoFaEnabled = true;
        this.twoFaLoading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.setupError = err?.error?.message ?? 'Invalid code. Please try again.';
        this.twoFaLoading = false;
        this.cdr.detectChanges();
      },
    });
  }
  // ── Sessions ──────────────────────────────────────────────────────────────

  loadSessions() {
    this.sessionsLoading = true;
    this.sessionsError = '';
    this.authService.getSessions().subscribe({
      next: (data) => {
        this.sessions = data;
        this.sessionsLoading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.sessionsLoading = false;
        this.sessionsError = 'Failed to load sessions';
        this.cdr.detectChanges();
      },
    });
  }

  revokeSession(id: number) {
    if (this.revokingId !== null) return;
    this.revokingId = id;
    this.sessionsError = '';

    const isCurrentSession = this.sessions.find((s) => s.id === id)?.isCurrent;
    this.authService.revokeSession(id).subscribe({
      next: () => {
        this.revokingId = null;
        if (isCurrentSession) {
          this.tokenService.clear();
          this.router.navigate(['/login']);
        } else {
          this.loadSessions();
        }
      },
      error: () => {
        this.revokingId = null;
        this.sessionsError = 'Failed to revoke session. Please try again.';
        this.cdr.detectChanges();
      },
    });
  }

  revokeOtherSessions() {
    this.sessionsError = '';
    this.sessionsSuccess = '';
    this.revokingAll = true;
    this.authService.revokeOtherSessions().subscribe({
      next: (res: any) => {
        this.revokingAll = false;
        this.sessionsSuccess = res?.message ?? 'Other sessions revoked.';
        this.loadSessions();
      },
      error: () => {
        this.revokingAll = false;
        this.sessionsError = 'Failed to revoke other sessions. Please try again.';
        this.cdr.detectChanges();
      },
    });
  }

  finishSetup() {
    this.setupStep = 'idle';
    this.setupCode = '';
    this.backupCodes = [];
    this.cdr.detectChanges();
  }

  // ─── 2FA: Disable ──────────────────────────────────────────────────────────
  openDisable() {
    this.showDisableForm = true;
    this.disableCode = '';
    this.disableError = '';
    this.disableSuccess = '';
  }

  confirmDisable() {
    if (!this.disableCode) {
      this.disableError = 'Please enter your code';
      return;
    }
    this.twoFaLoading = true;
    this.disableError = '';

    this.authService.disableTwoFactor(this.disableCode.trim()).subscribe({
      next: () => {
        this.twoFaEnabled = false;
        this.showDisableForm = false;
        this.twoFaLoading = false;
        this.disableSuccess = '2FA has been disabled.';
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.disableError = err?.error?.message ?? 'Invalid code.';
        this.twoFaLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  parseDevice(ua: string | null): ParsedDevice {
    if (!ua) return { icon: '🖥', name: 'Unknown Device' };
    const u = ua.toLowerCase();

    // Icon
    const isMobile = u.includes('mobile') || u.includes('android') || u.includes('iphone');
    const isTablet = u.includes('ipad') || (u.includes('android') && !u.includes('mobile'));
    const icon = isMobile || isTablet ? '📱' : '🖥';

    // Browser
    let browser = 'Unknown Browser';
    if (u.includes('edg/') || u.includes('edga/')) browser = 'Edge';
    else if (u.includes('chrome')) browser = 'Chrome';
    else if (u.includes('firefox')) browser = 'Firefox';
    else if (u.includes('safari')) browser = 'Safari';
    else if (u.includes('opera') || u.includes('opr')) browser = 'Opera';

    // OS
    let os = '';
    if (u.includes('windows nt 10')) os = 'Windows 10/11';
    else if (u.includes('windows')) os = 'Windows';
    else if (u.includes('macintosh')) os = 'macOS';
    else if (u.includes('iphone')) os = 'iPhone';
    else if (u.includes('ipad')) os = 'iPad';
    else if (u.includes('android')) os = 'Android';
    else if (u.includes('linux')) os = 'Linux';

    return { icon, name: os ? `${browser} on ${os}` : browser };
  }

  getStatusBadgeStyle(status: string): string {
    switch (status) {
      case 'Employee':
        return 'status-employee';
      case 'Guest':
        return 'status-guest';
      case 'Disabled':
        return 'status-disabled';
      default:
        return 'status-default';
    }
  }

  // ✅ ใช้ PascalCase ตรงกับ JSON ที่ serialize จาก C# GeoLocationInfo record
  parseLocation(locationInfoJson: string | null): LocationInfoDto | null {
    if (!locationInfoJson) return null;
    try {
      return JSON.parse(locationInfoJson) as LocationInfoDto;
    } catch {
      return null;
    }
  }

  // ✅ แสดง flag + เมือง + ประเทศ (PascalCase properties)
  getLocationLabel(locationInfoJson: string | null): string | null {
    const ip = this.getSessionIp(locationInfoJson);
    const loc = this.parseLocation(locationInfoJson);

    if (!loc) return null;

    const flag = loc.countryEmoji ?? '';
    const city = loc.city?.trim() ?? loc.stateProv?.trim();
    const country = loc.countryName?.trim();

    if (city && country) return `${flag} ${city}, ${country}`.trim();
    if (country) return `${flag} ${country}`.trim();
    return null;
  }

  // helper: extract IP from a session (called separately in template if needed)
  getSessionIp(locationInfoJson: string | null): string | null {
    return null; // IP is stored directly on SessionDto.ipAddress
  }

  cancelSetup() {
    this.setupStep = 'idle';
    this.setupCode = '';
    this.setupError = '';
    // ล้าง pending secret ใน DB ด้วย เพื่อให้ครั้งถัดไปได้ QR ใหม่
    this.authService.resetPendingTwoFactorSecret().subscribe();
  }
}
