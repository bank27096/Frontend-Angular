import { SessionSignalrService } from './../../../core/services/session-signalrService';
import { TokenService } from './../../../core/services/tokenService';
import { AuthService } from './../../../core/services/authService';
import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { FormBuilder, Validator, ReactiveFormsModule, Validators, FormGroup } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthState } from '../../../core/services/authState';

type LoginStep = 'credentials' | 'totp';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './login.html',
  styleUrl: './login.scss',
})
export class Login implements OnInit {
  step: LoginStep = 'credentials';
  tempToken = '';

  form!: FormGroup;
  totpForm!: FormGroup;

  loading = false;
  errorMessage = '';
  revokedMessage = '';
  showPass = false;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private tokenService: TokenService,
    private authState: AuthState,
    private router: Router,
    private route: ActivatedRoute,
    private cdr: ChangeDetectorRef,
    private sessionHub: SessionSignalrService,
  ) {}

  ngOnInit(): void {
    this.form = this.fb.group({
      username: ['', Validators.required],
      password: ['', Validators.required],
    });

    this.totpForm = this.fb.group({
      code: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(9)]],
    });
    this.route.queryParamMap.subscribe((params) => {
      const reason = params.get('reason');
      if (reason === 'session_revoked') {
        this.revokedMessage = 'Your session was revoked. Please log in again.';
      } else if (reason === 'session_expired') {
        this.revokedMessage = 'Your session has expired. Please log in again.';
      }
    });
  }
  //

  get f() {
    return this.form.controls;
  }
  get tf() {
    return this.totpForm.controls;
  }

  // console.log('submit clicked', this.loginForm.value, this.loginForm.valid);

  onSubmit() {
    console.log('submit clicked', this.form.value, this.form.valid);
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    this.loading = true;
    this.errorMessage = '';

    this.authService.login(this.form.value).subscribe({
      next: (res: any) => {
        this.loading = false;

        // ★ Backend ตอบ requiresTwoFactor = true → ไป step 2
        if (res.requiresTwoFactor) {
          this.tempToken = res.tempToken;
          this.step = 'totp';
          this.cdr.detectChanges();
          return;
        }

        this.finishLogin(res.token, res.refreshToken);
      },
      error: (err) => {
        this.loading = false;
        this.handleLoginError(err);
        this.cdr.detectChanges();
      },
    });
  }
  onSubmitTotp() {
    this.totpForm.markAllAsTouched();
    if (this.totpForm.invalid) return;

    this.loading = true;
    this.errorMessage = '';

    const code = this.totpForm.value.code.replace(/\s/g, '');

    this.authService.verifyTwoFactor(this.tempToken, code).subscribe({
      next: (res: any) => {
        this.loading = false;
        this.finishLogin(res.token, res.refreshToken);
      },
      error: (err) => {
        this.loading = false;
        const body = err?.error;
        this.errorMessage = body?.message ?? 'Invalid code. Please try again.';
        this.cdr.detectChanges();
      },
    });
  }
  backToLogin() {
    this.step = 'credentials';
    this.tempToken = '';
    this.errorMessage = '';
    this.totpForm.reset();
    this.cdr.detectChanges();
  }
  private finishLogin(token: string, refreshToken: string) {
    this.tokenService.saveTokens(token, refreshToken);
    this.authState.loadMe().subscribe({
      next: (me) => {
        this.loading = false;
        if (me.status === 'Guest') {
          this.router.navigate(['/pending-approval']);
        } else {
          this.sessionHub.start();
          this.router.navigate(['/dashboard']);
        }
        this.cdr.detectChanges();
      },
      error: () => {
        this.loading = false;
        this.router.navigate(['/dashboard']);
        this.cdr.detectChanges();
      },
    });
  }
  private handleLoginError(err: any) {
    const status = err?.status;
    const body = err?.error;

    if (status === 429) {
      this.errorMessage = 'Too many login attempts. Please wait a minute and try again.';
    } else if (status === 401 && body?.code === 'EMAIL_NOT_VERIFIED') {
      this.router.navigate(['/verify-email'], {
        queryParams: { userId: body.userId },
      });
      return;
    } else if (status === 401) {
      this.errorMessage = typeof body === 'string' ? body : 'Invalid username or password';
    } else {
      this.errorMessage = `Login failed (${status ?? 'unknown error'})`;
    }
    this.cdr.detectChanges();
  }
}
