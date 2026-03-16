import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environment';
import { Observable } from 'rxjs';

export type LocationInfoDto = {
  city: string | null;
  stateProv: string | null;
  countryName: string | null;
  countryCode: string | null; // "TH", "US" ฯลฯ
  countryEmoji: string | null; // "🇹🇭" ฯลฯ
  Latitude: number | null;
  Longitude: number | null;
};

export type SessionDto = {
  id: number;
  deviceInfo: string | null;
  ipAddress: string | null;
  createdAt: string;
  lastUsedAt: string | null;
  expiresAt: string;
  isCurrent: boolean;
  locationInfo: string | null;
};

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private apiUrl = `${environment.apiUrl}/Auth`;
  private twoFaUrl = `${environment.apiUrl}/TwoFactor`;
  private forgotPwUrl = `${environment.apiUrl}/ForgotPassword`;

  constructor(private http: HttpClient) {}

  login(data: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/login`, data);
  }

  register(data: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/register`, data);
  }

  refresh(refreshToken: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/refresh`, { refreshToken });
  }

  logout(refreshToken: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/logout`, { refreshToken });
  }

  me() {
    return this.http.get<any>(`${this.apiUrl}/me`);
  }

  getProfile() {
    return this.http.get<any>(`${this.apiUrl}/profile`);
  }

  updateProfile(payload: { email: string }) {
    return this.http.put<any>(`${this.apiUrl}/profile`, payload);
  }

  changePassword(payload: { currentPassword: string; newPassword: string }) {
    return this.http.put<any>(`${this.apiUrl}/change-password`, payload);
  }
  verifyEmail(payload: { userId: string; otpCode: string }) {
    return this.http.post<any>(`${this.apiUrl}/verify-email`, payload);
  }

  resendOtp(userId: string) {
    return this.http.post<any>(`${this.apiUrl}/resend-otp`, { userId });
  }
  // ====================================================================
  // ---------> Two-Factor Authentication <--------------
  // ====================================================================
  /** Step 2: ยืนยัน TOTP code หลัง login → คืน JWT จริง */
  verifyTwoFactor(tempToken: string, totpCode: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/verify-2fa`, { tempToken, totpCode });
  }

  /** ดึง QR Code + secret สำหรับ Setup 2FA (ต้อง login ก่อน) */
  getTwoFactorSetup(): Observable<any> {
    return this.http.get(`${this.twoFaUrl}/setup`);
  }

  /** ยืนยัน code ครั้งแรก → เปิดใช้งาน 2FA */
  confirmTwoFactorSetup(totpCode: string): Observable<any> {
    return this.http.post(`${this.twoFaUrl}/confirm-setup`, { totpCode });
  }

  /** ปิด 2FA (ต้องยืนยัน TOTP หรือ Backup Code) */
  disableTwoFactor(totpCodeOrBackupCode: string): Observable<any> {
    return this.http.post(`${this.twoFaUrl}/disable`, { totpCodeOrBackupCode });
  }

  /** ตรวจสอบว่า user เปิด 2FA ไว้หรือไม่ */
  getTwoFactorStatus(): Observable<{ isTwoFactorEnabled: boolean }> {
    return this.http.get<any>(`${this.twoFaUrl}/status`);
  }
  // ====================================================================
  // ─── Forgot Password ──────────────────────────────────────────────────────
  // ====================================================================
  /** Step 1: ขอ OTP ไปที่ email */
  forgotPasswordRequest(email: string): Observable<any> {
    return this.http.post(`${this.forgotPwUrl}/request`, { email });
  }

  /** Step 2: ตรวจสอบว่า OTP ถูกต้องหรือไม่ */
  forgotPasswordVerifyOtp(email: string, otpCode: string): Observable<any> {
    return this.http.post(`${this.forgotPwUrl}/verify-otp`, { email, otpCode });
  }

  /** Step 3: Reset password จริง */
  forgotPasswordReset(email: string, otpCode: string, newPassword: string): Observable<any> {
    return this.http.post(`${this.forgotPwUrl}/reset`, { email, otpCode, newPassword });
  }
  // ====================================================================
  // ── Session Management ─────────────────────────────────────────────────────
  // ====================================================================
  /** Get all active sessions for the current user */
  getSessions(): Observable<SessionDto[]> {
    return this.http.get<SessionDto[]>(`${this.apiUrl}/sessions`);
  }

  /** Revoke a specific session by its RefreshToken ID */
  revokeSession(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/sessions/${id}`);
  }

  /** Revoke all sessions except the current one */
  revokeOtherSessions(): Observable<any> {
    return this.http.delete(`${this.apiUrl}/sessions/others`);
  }

  validateSession(): Observable<any> {
    return this.http.get(`${this.apiUrl}/validate-session`);
  }

  resetPendingTwoFactorSecret(): Observable<any> {
    return this.http.post(`${this.twoFaUrl}/reset-pending-secret`, {});
  }
  hasAccessToken(): boolean {
    // ✅ ใช้ key เดียวกับ TokenService.saveTokens()
    return !!localStorage.getItem('accessToken');
  }

  getAccessToken(): string | null {
    // ✅ ใช้ key เดียวกับ TokenService.saveTokens()
    return localStorage.getItem('accessToken');
  }
  forceLogout() {
    // ✅ ล้าง token ด้วย key ที่ถูกต้อง (ตรงกับ TokenService.saveTokens)
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    // หมายเหตุ: AuthState.clear() ต้องเรียกจาก SessionSignalrService
    // เพื่อหลีกเลี่ยง circular dependency (AuthState → AuthService → AuthState)
  }

  getSessionIdFromAccessToken(): string | null {
    const token = this.getAccessToken();
    if (!token) return null;

    const parts = token.split('.');
    if (parts.length !== 3) return null;

    try {
      const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
      return payload?.sessionId ? String(payload.sessionId) : null;
    } catch {
      return null;
    }
  }
}
