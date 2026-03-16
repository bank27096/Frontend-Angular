import { Component, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../core/services/authService';

type Step = 'email' | 'otp' | 'newpass' | 'done';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './forgot-password.html',
  styleUrl: './forgot-password.scss',
})
export class ForgotPassword implements OnDestroy {
  step: Step = 'email';

  // Forms
  emailForm!: FormGroup;
  otpForm!: FormGroup;
  newPassForm!: FormGroup;

  // State
  loading = false;
  error = '';
  submittedEmail = '';

  // Resend cooldown
  resendCooldown = 0;
  resendLoading = false;
  private timer?: ReturnType<typeof setInterval>;

  // Password visibility
  showPassword = false;
  showConfirm = false;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router,
    private cdr: ChangeDetectorRef,
  ) {
    this.emailForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
    });

    this.otpForm = this.fb.group({
      otp: [
        '',
        [
          Validators.required,
          Validators.minLength(6),
          Validators.maxLength(6),
          Validators.pattern(/^\d{6}$/),
        ],
      ],
    });

    this.newPassForm = this.fb.group({
      newPassword: ['', [Validators.required, Validators.minLength(8)]],
      confirmPassword: ['', Validators.required],
    });
  }

  ngOnDestroy(): void {
    if (this.timer) clearInterval(this.timer);
  }

  get ef() {
    return this.emailForm.controls;
  }
  get of() {
    return this.otpForm.controls;
  }
  get npf() {
    return this.newPassForm.controls;
  }

  get otpDigits(): string[] {
    const val = this.of['otp'].value ?? '';
    return Array.from({ length: 6 }, (_, i) => val[i] ?? '');
  }

  // ─── Step 1: ส่ง Email ──────────────────────────────────────────────────────
  submitEmail() {
    this.emailForm.markAllAsTouched();
    if (this.emailForm.invalid) return;

    this.loading = true;
    this.error = '';

    const email = this.emailForm.value.email.trim();

    this.authService.forgotPasswordRequest(email).subscribe({
      next: () => {
        this.loading = false;
        this.submittedEmail = email;
        this.step = 'otp';
        this.startCooldown(60);
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.loading = false;
        this.error = err?.error ?? 'Failed to send OTP. Please try again.';
        this.cdr.detectChanges();
      },
    });
  }

  // ─── Step 2: ยืนยัน OTP ────────────────────────────────────────────────────
  submitOtp() {
    this.otpForm.markAllAsTouched();
    if (this.otpForm.invalid) return;

    this.loading = true;
    this.error = '';

    this.authService
      .forgotPasswordVerifyOtp(this.submittedEmail, this.otpForm.value.otp)
      .subscribe({
        next: () => {
          this.loading = false;
          this.step = 'newpass';
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.loading = false;
          this.error =
            typeof err?.error === 'string'
              ? err.error
              : (err?.error?.message ?? 'Invalid or expired OTP.');
          this.cdr.detectChanges();
        },
      });
  }

  // ─── Resend OTP ─────────────────────────────────────────────────────────────
  resendOtp() {
    if (this.resendCooldown > 0) return;
    this.resendLoading = true;
    this.error = '';

    this.authService.forgotPasswordRequest(this.submittedEmail).subscribe({
      next: () => {
        this.resendLoading = false;
        this.startCooldown(60);
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.resendLoading = false;
        const msg = typeof err?.error === 'string' ? err.error : 'Failed to resend OTP.';
        this.error = msg;
        const match = msg.match(/wait\s+(\d+)\s+second/i);
        if (match) this.startCooldown(parseInt(match[1], 10));
        this.cdr.detectChanges();
      },
    });
  }

  // ─── Step 3: ตั้ง Password ใหม่ ─────────────────────────────────────────────
  submitNewPassword() {
    this.newPassForm.markAllAsTouched();
    if (this.newPassForm.invalid) return;

    const { newPassword, confirmPassword } = this.newPassForm.value;

    if (newPassword !== confirmPassword) {
      this.error = 'Passwords do not match.';
      return;
    }

    this.loading = true;
    this.error = '';

    this.authService
      .forgotPasswordReset(this.submittedEmail, this.otpForm.value.otp, newPassword)
      .subscribe({
        next: () => {
          this.loading = false;
          this.step = 'done';
          this.cdr.detectChanges();
          setTimeout(() => this.router.navigate(['/login']), 3000);
        },
        error: (err) => {
          this.loading = false;
          this.error =
            typeof err?.error === 'string'
              ? err.error
              : (err?.error?.message ?? 'Failed to reset password. Please try again.');
          this.cdr.detectChanges();
        },
      });
  }

  // ─── Helpers ────────────────────────────────────────────────────────────────
  private startCooldown(seconds: number) {
    if (this.timer) clearInterval(this.timer);
    this.resendCooldown = seconds;
    this.timer = setInterval(() => {
      this.resendCooldown--;
      if (this.resendCooldown <= 0) {
        clearInterval(this.timer);
        this.resendCooldown = 0;
      }
      this.cdr.detectChanges();
    }, 1000);
  }
}
