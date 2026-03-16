import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  ReactiveFormsModule,
  FormBuilder,
  FormGroup,
  Validators,
  AbstractControl,
} from '@angular/forms';
import { Route, Router, RouterModule } from '@angular/router';
import { AuthService } from '../../../core/services/authService';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './register.html',
  styleUrl: './register.scss',
})
export class Register implements OnInit {
  form!: FormGroup;
  loading = false;
  success = '';
  error = '';
  showPass = false;

  get passVal() {
    return this.form?.get('password')?.value ?? '';
  }
  get strength() {
    const p = this.passVal;
    let score = 0;
    if (p.length >= 8) score++;
    if (/[A-Z]/.test(p)) score++;
    if (/[0-9]/.test(p)) score++;
    if (/[!@#$%^&*()_+\-=]/.test(p)) score++;
    return score;
  }
  get strengthLabel() {
    return ['', 'Weak', 'Fair', 'Good', 'Strong'][this.strength];
  }
  get strengthColor() {
    return ['', '#e53935', '#FF9800', '#FDD835', '#4CAF50'][this.strength];
  }

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router,
  ) {}

  ngOnInit(): void {
    this.form = this.fb.group(
      {
        username: [
          '',
          [
            Validators.required,
            Validators.minLength(3),
            Validators.maxLength(50),
            Validators.pattern(/^[a-zA-Z0-9_\-]+$/),
          ],
        ],
        email: ['', [Validators.required, Validators.email]],
        password: [
          '',
          [Validators.required, Validators.minLength(8), this.passwordStrengthValidators],
        ],
        confirmPassword: ['', Validators.required],
      },
      { validators: this.passwordMatchValidator },
    );
  }

  passwordStrengthValidators(control: AbstractControl) {
    const p = control.value ?? '';
    if (!p) return null;
    const errors: string[] = [];
    if (!/[A-Z]/.test(p)) errors.push('uppercase');
    if (!/[0-9]/.test(p)) errors.push('digit');
    if (!/[!@#$%^&*()_+\-=]/.test(p)) errors.push('special');
    return errors.length ? { passwordStrength: errors } : null;
  }
  passwordMatchValidator(group: AbstractControl) {
    const p = group.get('password')?.value;
    const cp = group.get('confirmPassword')?.value;
    return p && cp && p !== cp ? { passwordMismatch: true } : null;
  }
  get f() {
    return this.form.controls;
  }

  getFieldError(field: string): string {
    const ctrl = this.form.get(field);
    if (!ctrl?.touched || !ctrl.errors) return '';
    if (ctrl.errors['required']) return 'This field is required';
    if (ctrl.errors['minlength'])
      return `Minimum ${ctrl.errors['minlength'].requiredLength} characters`;
    if (ctrl.errors['maxlength'])
      return `Maximum ${ctrl.errors['maxlength'].requiredLength} characters`;
    if (ctrl.errors['email']) return 'Invalid email format';
    if (ctrl.errors['pattern']) return 'Only letters, numbers, _ and - are allowed';
    if (ctrl.errors['passwordStrength']) {
      const missing = ctrl.errors['passwordStrength'] as string[];
      return (
        'Must include: ' +
        missing
          .map(
            (m: string) =>
              ({
                uppercase: 'uppercase letter',
                digit: 'number (0-9)',
                special: 'special character (!@#$%)',
              })[m],
          )
          .join(', ')
      );
    }
    return '';
  }

  onSubmit() {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    this.loading = true;
    this.error = '';
    this.success = '';

    const { username, email, password } = this.form.value;
    this.authService.register({ username, email, password }).subscribe({
      next: (res: any) => {
        this.loading = false;
        this.router.navigate(['/verify-email'], {
          queryParams: {
            userId: res.userId,
            email: res.email,
          },
        });
      },
      error: (err) => {
        this.loading = false;

        const e = err?.error;
        if (typeof e === 'string') {
          this.error = e;
        } else if (e?.errors) {
          // ValidationProblemDetails จาก [ApiController]
          const messages = Object.values(e.errors).flat();
          this.error = messages.join(', ');
        } else if (e?.title) {
          this.error = e.title;
        } else {
          this.error = 'Registration failed. Please try again.';
        }
      },
    });
  }
}
