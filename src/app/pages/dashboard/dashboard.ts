import { FormsModule } from '@angular/forms';
import { AuthService } from './../../core/services/authService';
import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environment';
import { AdminService } from '../../core/services/adminService';
import { AuthRoutingModule } from '../../features/auth/auth-routing-module';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, AuthRoutingModule],
  templateUrl: './dashboard.html',
  styleUrls: ['./dashboard.scss'],
})
export class Dashboard implements OnInit {
  me: any;
  profile: any = null;
  stats: any = null;
  loadingProfile = false;
  loadingStats = false;
  error = '';

  constructor(
    private http: HttpClient,
    private authService: AuthService,
    private adminService: AdminService,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    // this.http.get(`${environment.apiUrl}/Auth/me`).subscribe({
    //   next: (res) => {
    //     // console.log('me ok:', res);
    //     this.me = res;
    //   },
    //   error: (err) => {
    //     console.log('me error:', err);
    //     // ปกติไม่ต้อง navigate ที่นี่ ถ้า interceptor handle 401 แล้ว
    //   },
    // }
    this.loadProfile();
  }

  loadProfile() {
    this.loadingProfile = true;
    this.authService.getProfile().subscribe({
      next: (data) => {
        this.profile = data;
        this.loadingProfile = false;
        if (this.isAdmin) this.loadStats();
        this.cdr.detectChanges();
      },
      error: () => {
        this.loadingProfile = false;
        this.error = 'Failed to load profile';
        this.cdr.detectChanges();
      },
    });
  }

  loadStats() {
    this.loadingStats = true;
    this.adminService.getStats().subscribe({
      next: (data) => {
        this.stats = data;
        this.loadingStats = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.loadingStats = false;
        this.cdr.detectChanges();
      },
    });
  }

  get isAdmin(): boolean {
    return this.profile?.roles?.includes('ITADMIN') ?? false;
  }

  get isManager(): boolean {
    return this.profile?.roles?.includes('MANAGER') ?? false;
  }

  getStatusStyle(status: string): string {
    const base = 'padding:3px 12px;border-radius:12px; font-size:13px;font-weight:500;';
    switch (status) {
      case 'Employee':
        return base + 'background:#e8f5e9;color:#2e7d32;';
      case 'Guest':
        return base + 'background:#fff3e0;color:#e65100;';
      case 'Disabled':
        return base + 'background:#ffebee;color:#c62828;';
      default:
        return base + 'background:#f5f5f5;color:#555;';
    }
  }

  getBarWidth(count: number): string {
    if (!this.stats) return '0%';
    const max = Math.max(...this.stats.byDepartment.map((d: any) => d.count), 1);
    return Math.round((count / max) * 100) + '%';
  }

  loadMe() {
    this.http.get(`${environment.apiUrl}/Auth/me`).subscribe({
      next: (res) => (this.me = res),
      error: (err) => console.log(err),
    });
  }
}
