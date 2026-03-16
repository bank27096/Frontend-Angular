import { Injectable } from '@angular/core';
import * as signalR from '@microsoft/signalr';
import { Router } from '@angular/router';
import { AuthService } from './authService';
import { environment } from '../../../environment';
import { AuthState } from './authState';

@Injectable({ providedIn: 'root' })
export class SessionSignalrService {
  private hub?: signalR.HubConnection;
  private apiBase = environment.apiUrl.replace(/\/api\/?$/, '');

  constructor(
    private auth: AuthService,
    private router: Router,
    private authState: AuthState,
  ) {}

  start() {
    console.log('[SignalR] start() called', {
      hasToken: this.auth.hasAccessToken(),
      apiBase: this.apiBase,
    });
    if (this.hub) return;
    if (!this.auth.hasAccessToken()) return;

    this.hub = new signalR.HubConnectionBuilder()
      .withUrl(`${this.apiBase}/hubs/session`, {
        accessTokenFactory: () => this.auth.getAccessToken() ?? '',
      })
      .withAutomaticReconnect()
      .build();

    this.hub.on('sessionRevoked', (payload: any) => {
      // เด้งเฉพาะ session ที่โดน revoke
      const mySessionId = this.auth.getSessionIdFromAccessToken();
      if (payload?.sessionId && mySessionId && String(payload.sessionId) !== String(mySessionId)) {
        return; // ไม่ใช่ session นี้ ไม่ต้องเด้ง
      }

      this.auth.forceLogout();
      this.authState.clear();
      this.stop();
      this.router.navigate(['/login'], { queryParams: { reason: 'session_revoked' } });
    });

    this.hub
      .start()
      .then(() => console.log('[SignalR] connected'))
      .catch(() => {
        console.log('[SignalR] start() called', {
          hasHub: !!this.hub,
          hasToken: this.auth.hasAccessToken(),
          apiUrl: this.apiBase,
        });
      });
  }

  stop() {
    this.hub?.stop();
    this.hub = undefined;
  }
}
