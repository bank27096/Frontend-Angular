import { AuthState } from './../../core/services/authState';
import { Component, OnInit } from '@angular/core';
import { RouterModule, Router } from '@angular/router';
import { TokenService } from '../../core/services/tokenService';
import { AuthService } from '../../core/services/authService';
import { CommonModule } from '@angular/common';
import { SessionSignalrService } from '../../core/services/session-signalrService';

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './app-shell.html',
  styleUrl: './app-shell.scss',
})
export class AppShell implements OnInit {
  me: any = null;

  constructor(
    private authState: AuthState,
    private tokenService: TokenService,
    private authService: AuthService,
    private router: Router,
    private sessionHub: SessionSignalrService,
  ) {}

  ngOnInit(): void {
    this.me = this.authState.snapshot;

    this.authState.loadMe().subscribe({
      next: (me) => (this.me = me),
      error: () => (this.me = null),
    });
    this.sessionHub.start();
  }
  hasRole(role: string) {
    return !!this.me?.roles?.includes(role);
  }

  logout() {
    const refreshToken = this.tokenService.getRefreshToken();
    if (refreshToken) {
      this.authService.logout(refreshToken).subscribe({ next: () => {}, error: () => [] });
    }
    this.sessionHub.stop();
    this.tokenService.clear();
    this.authState.clear();
    this.router.navigate(['/login']);
  }
}
