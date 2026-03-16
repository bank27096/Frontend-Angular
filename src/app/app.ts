import { SessionSignalrService } from './core/services/session-signalrService';
import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AuthService } from './core/services/authService';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  protected readonly title = signal('auth-frontend');

  constructor(
    private sessionHub: SessionSignalrService,
    private auth: AuthService,
  ) {}

  ngOnInit(): void {
    console.log('[App] init. hasToken=', this.auth.hasAccessToken());
    this.sessionHub.start(); // ถ้ามี token จะ connect
  }
}
