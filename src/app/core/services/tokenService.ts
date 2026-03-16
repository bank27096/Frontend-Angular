import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class TokenService {
  saveTokens(token: string, refreshToken: string) {
    localStorage.setItem('accessToken', token);
    localStorage.setItem('refreshToken', refreshToken);
  }
  getAccessToken() {
    return localStorage.getItem('accessToken');
  }

  getRefreshToken() {
    return localStorage.getItem('refreshToken');
  }

  clear() {
    localStorage.clear();
  }

  private decodeJwtPayload(token: string): any | null {
    try {
      const parts = token.split('.');
      if (parts.length !== 3) return null;
      const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      const json = decodeURIComponent(
        atob(base64)
          .split('')
          .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
          .join(''),
      );
      return JSON.parse(json);
    } catch {
      return null;
    }
  }

  isAccessTokenExpired(offsetSeconds = 0): boolean {
    const token = this.getAccessToken();
    if (!token) return true;

    const payload = this.decodeJwtPayload(token);
    const exp = payload?.exp;
    if (!exp || typeof exp !== 'number') return true;

    const now = Math.floor(Date.now() / 1000);
    return exp <= now + offsetSeconds;
  }
}
