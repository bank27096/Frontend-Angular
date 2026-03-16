import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../core/services/adminService';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';

type GeoInfo = {
  City: string | null;
  StateProv: string | null;
  CountryName: string | null;
  CountryCode: string | null;
  CountryEmoji: string | null;
  Latitude: number | null;
  Longitude: number | null;
};

type LogItem = {
  id: number;
  actorName: string;
  action: string;
  targetId: string | null;
  targetName: string | null;
  oldValue: string | null;
  newValue: string | null;
  ipAddress: string | null;
  locationInfo: string | null;
  createdAt: string;
};

@Component({
  selector: 'app-admin-audit',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './admin-audit.html',
  styleUrl: './admin-audit.scss',
})
export class AdminAudit {
  logs: LogItem[] = [];
  total = 0;
  page = 1;
  pageSize = 30;
  loading = false;
  error = '';

  filterActor = '';
  filterAction = '';
  filterDateFrom = '';
  filterDateTo = '';

  mapLog: LogItem | null = null;
  mapUrl: SafeResourceUrl | null = null;
  mapGeo: GeoInfo | null = null;

  expandedId: number | null = null;

  readonly actionOptions = [
    'Login',
    'LoginFailed',
    'ApproveUser',
    'UpdateUser',
    'CreateDepartment',
    'UpdateDepartment',
    'DeleteDepartment',
    'CreateRole',
    'UpdateRole',
    'DeleteRole',
  ];

  constructor(
    private adminService: AdminService,
    private cdr: ChangeDetectorRef,
    private sanitizer: DomSanitizer,
  ) {}

  ngOnInit(): void {
    this.load();
  }

  load() {
    this.loading = true;
    this.error = '';
    this.adminService
      .getAuditLogs({
        actorName: this.filterActor || undefined,
        action: this.filterAction || undefined,
        dateFrom: this.filterDateFrom || undefined,
        dateTo: this.filterDateTo || undefined,
        page: this.page,
        pageSize: this.pageSize,
      })
      .subscribe({
        next: (res) => {
          this.logs = res.items;
          this.total = res.total;
          this.loading = false;
          this.cdr.detectChanges();
        },
        error: () => {
          this.error = 'Failed to load audit logs';
          this.loading = false;
          this.cdr.detectChanges();
        },
      });
  }

  search() {
    this.page = 1;
    this.load();
  }
  resetFilters() {
    this.filterActor = '';
    this.filterAction = '';
    this.filterDateFrom = '';
    this.filterDateTo = '';
    this.page = 1;
    this.load();
  }
  prevPage() {
    if (this.page > 1) {
      this.page--;
      this.load();
    }
  }
  nextPage() {
    if (this.page * this.pageSize < this.total) {
      this.page++;
      this.load();
    }
  }
  get totalPages() {
    return Math.ceil(this.total / this.pageSize);
  }
  toggleExpand(id: number) {
    this.expandedId = this.expandedId === id ? null : id;
  }
  // ── Location helpers ─────────────────────────────────────────
  parseGeo(locationInfo: string | null): GeoInfo | null {
    if (!locationInfo) return null;
    try {
      return JSON.parse(locationInfo) as GeoInfo;
    } catch {
      return null;
    }
  }

  locationLabel(log: LogItem): string {
    const ip = log.ipAddress ?? '';
    const g = this.parseGeo(log.locationInfo);

    // Local / dev environment
    if (ip === '::1' || ip === '127.0.0.1') return '🏠 Local';

    if (!g) return ip || '—';

    const flag    = g.CountryEmoji ?? '';
    const city    = g.City ?? g.StateProv ?? '';
    const country = g.CountryName ?? '';

    if (city && country) return `${flag} ${city}, ${country}`;
    if (country)         return `${flag} ${country}`;
    return ip || '—';
  }
   // ✅ คืน IP สำหรับแสดงเป็น chip แยก (null ถ้าเป็น local/empty)
  locationIp(log: LogItem): string | null {
    const ip = log.ipAddress;
    if (!ip || ip === '::1' || ip === '127.0.0.1') return null;
    return ip;
  }

  hasMap(log: LogItem): boolean {
    const g = this.parseGeo(log.locationInfo);
    return !!(g?.Latitude && g?.Longitude);
  }
  // ── Map popup ────────────────────────────────────────────────
  openMap(log: LogItem): void {
    const g = this.parseGeo(log.locationInfo);
    if (!g?.Latitude || !g?.Longitude) return;
    this.mapLog = log;
    this.mapGeo = g;
    // OpenStreetMap embed — no API key needed
    const url =
      `https://www.openstreetmap.org/export/embed.html` +
      `?bbox=${g.Longitude - 0.15},${g.Latitude - 0.15},${g.Longitude + 0.15},${g.Latitude + 0.15}` +
      `&layer=mapnik&marker=${g.Latitude},${g.Longitude}`;
    this.mapUrl = this.sanitizer.bypassSecurityTrustResourceUrl(url);
    this.cdr.detectChanges();
  }
  closeMap(): void {
    this.mapLog = null;
    this.mapUrl = null;
    this.mapGeo = null;
  }

  mapTitle(): string {
    if (!this.mapLog) return '';
    return this.locationLabel(this.mapLog);
  }

  actionPill(action: string): string {
    if (action === 'Login') return 'pill pill--login';
    if (action === 'LoginFailed') return 'pill pill--fail';
    if (action.startsWith('Approve')) return 'pill pill--approve';
    if (action.startsWith('Delete')) return 'pill pill--delete';
    if (action.startsWith('Create')) return 'pill pill--create';
    if (action.startsWith('Update')) return 'pill pill--update';
    return 'pill pill--default';
  }

  formatJson(raw: string | null): string {
    if (!raw) return '-';
    try {
      return JSON.stringify(JSON.parse(raw), null, 2);
    } catch {
      return raw;
    }
  }

  getActionStyle(action: string): string {
    const base = 'padding:2px 10px;border-radius:10px;font-size:12px;font-weight:500;';
    if (action.startsWith('Approve')) return base + 'background:#e8f5e9;color:#2e7d32;';
    if (action.startsWith('Delete')) return base + 'background:#ffebee;color:#c62828;';
    if (action.startsWith('Create')) return base + 'background:#e3f2fd;color:#1565c0;';
    if (action.startsWith('Update')) return base + 'background:#fff3e0;color:#e65100;';
    return base + 'background:#f5f5f5;color:#555;';
  }
}
