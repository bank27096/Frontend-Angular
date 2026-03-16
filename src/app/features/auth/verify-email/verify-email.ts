import { Component, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterModule, ActivatedRoute } from '@angular/router';
import { AuthService } from '../../../core/services/authService';

@Component({
  selector: 'app-verify-email',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './verify-email.html',
  styleUrl: './verify-email.scss',
})
export class VerifyEmail implements OnInit, OnDestroy {
  form!: FormGroup;

  userId = '';
  userEmail = '';
  loading = false;
  success = '';
  error = '';

  resendLoading = false;
  resendCooldown = 0;
  private timer?: ReturnType<typeof setInterval>;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.route.queryParams.subscribe((params) => {
      this.userId = params['userId'] ?? '';
      this.userEmail = params['email'] ?? '';
    });

    this.form = this.fb.group({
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

    this.startCooldown(60);
  }

  ngOnDestroy(): void {
    if (this.timer) clearInterval(this.timer);
  }

  get f() {
    return this.form.controls;
  }

  get otpDigits(): string[] {
    const val = this.f['otp'].value ?? '';
    return Array.from({ length: 6 }, (_, i) => val[i] ?? '');
  }

  onSubmit(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || !this.userId) return;

    this.loading = true;
    this.error = '';
    this.success = '';

    this.authService
      .verifyEmail({
        userId: this.userId,
        otpCode: this.f['otp'].value,
      })
      .subscribe({
        next: () => {
          this.loading = false;
          this.success = 'Email verified! Redirecting to login...';
          setTimeout(() => this.router.navigate(['/login']), 2000);
        },
        error: (err) => {
          this.loading = false;
          this.error =
            typeof err?.error === 'string'
              ? err.error
              : (err?.error?.message ?? 'Verification failed. Please try again.');
        },
      });
  }

  resend(): void {
    if (this.resendCooldown > 0 || !this.userId) return;

    this.resendLoading = true;
    this.error = '';

    this.authService.resendOtp(this.userId).subscribe({
      next: () => {
        this.resendLoading = false;
        this.startCooldown(60);
      },
      error: (err) => {
        this.resendLoading = false;
        const msg =
          typeof err?.error === 'string' ? err.error : 'Failed to resend OTP. Please try again.';
        this.error = msg;

        // ★ FIX: ถ้า backend บอก "Please wait X second(s)" ให้เริ่ม cooldown อัตโนมัติ
        const match = msg.match(/wait\s+(\d+)\s+second/i);
        if (match) {
          this.startCooldown(parseInt(match[1], 10));
        }
      },
    });
  }
  private startCooldown(seconds: number): void {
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
