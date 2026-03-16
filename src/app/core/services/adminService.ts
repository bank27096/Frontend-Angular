import { Inject, Injectable } from '@angular/core';
import { environment } from '../../../environment';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

export type AdminUser = {
  id: string;
  username: string;
  email: string;
  isActive: boolean;
  status: string;
  department: string | null;
  departmentName: string | null;
  roles: string[];
  createdAt: string;
  lastLoginIp: string | null;
  lastLoginLocation: string | null;
};

export type PageResult<T> = {
  page: number;
  pageSize: number;
  total: number;
  items: T[];
};

export type ActivityLogItem = {
  id: number;
  actorId: string;
  actorName: string;
  action: string;
  targetId: string | null;
  targetName: string | null;
  oldValue: string | null;
  newValue: string | null;
  createdAt: string;
  ipAddress: string | null;
  locationInfo: string | null;
  perspective: 'actor' | 'target'; // user ทำเอง vs ถูกทำ
};

@Injectable({ providedIn: 'root' })
export class AdminService {
  private apiUrl = `${environment.apiUrl}/Admin`;

  constructor(private http: HttpClient) {}

  // =========> User Http  <===========
  getUsers(opts?: {
    status?: string;
    search?: string;
    department?: string; // ✅ ใหม่
    role?: string; // ✅ ใหม่
    createdFrom?: string; // ✅ ใหม่
    createdTo?: string;
    page?: number;
    pageSize?: number;
  }): Observable<PageResult<AdminUser>> {
    let params = new HttpParams();
    if (opts?.status) params = params.set('status', opts.status);
    if (opts?.search) params = params.set('search', opts.search);
    if (opts?.department) params = params.set('department', opts.department);
    if (opts?.role) params = params.set('role', opts.role);
    if (opts?.createdFrom) params = params.set('createdFrom', opts.createdFrom);
    if (opts?.createdTo) params = params.set('createdTo', opts.createdTo);
    if (opts?.page) params = params.set('page', String(opts.page));
    if (opts?.pageSize) params = params.set('pageSize', String(opts.pageSize));

    return this.http.get<PageResult<AdminUser>>(`${this.apiUrl}/Users`, { params });
  }

  updateUser(
    userId: string,
    payload: {
      departmentCode?: string;
      roles?: string[];
      status?: string;
      isActive?: boolean;
    },
  ) {
    return this.http.patch(`${this.apiUrl}/users/${userId}`, payload);
  }

  getUserActivity(
    userId: string,
    opts?: {
      type?: 'actor' | 'target';
      action?: string;
      dateFrom?: string;
      dateTo?: string;
      page?: number;
      pageSize?: number;
    },
  ): Observable<PageResult<ActivityLogItem>> {
    let params = new HttpParams();
    if (opts?.type) params = params.set('type', opts.type);
    if (opts?.action) params = params.set('action', opts.action);
    if (opts?.dateFrom) params = params.set('dateFrom', opts.dateFrom);
    if (opts?.dateTo) params = params.set('dateTo', opts.dateTo);
    if (opts?.page) params = params.set('page', String(opts.page));
    if (opts?.pageSize) params = params.set('pageSize', String(opts.pageSize));
    return this.http.get<PageResult<ActivityLogItem>>(`${this.apiUrl}/users/${userId}/activity`, {
      params,
    });
  }

  // =========> Stats Http  <===========
  getStats(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/stats`);
  }

  // =========> AuditLogs Http  <===========
  getAuditLogs(opts?: {
    actorName?: string;
    action?: string;
    dateFrom?: string;
    dateTo?: string;
    page?: number;
    pageSize?: number;
  }): Observable<any> {
    let params = new HttpParams();
    if (opts?.actorName) params = params.set('actorName', opts.actorName);
    if (opts?.action) params = params.set('action', opts.action);
    if (opts?.dateFrom) params = params.set('dateFrom', opts.dateFrom);
    if (opts?.dateTo) params = params.set('dateTo', opts.dateTo);
    if (opts?.page) params = params.set('page', String(opts.page));
    if (opts?.pageSize) params = params.set('pageSize', String(opts.pageSize));

    return this.http.get<any>(`${this.apiUrl}/audit-logs`, { params });
  }

  // =========> Roles Http  <===========

  getRoles(): Observable<Array<{ id: number; code: string; name: string }>> {
    return this.http.get<Array<{ id: number; code: string; name: string }>>(`${this.apiUrl}/roles`);
  }

  createRole(payload: { code: string; name: string }) {
    return this.http.post(`${this.apiUrl}/roles`, payload);
  }

  updateRole(id: number, payload: { name: string }) {
    return this.http.put(`${this.apiUrl}/roles/${id}`, payload);
  }

  deleteRole(id: number) {
    return this.http.delete(`${this.apiUrl}/roles/${id}`);
  }

  // =========> approvesUser Http  <===========
  approveUser(userId: string, payload: { departmentCode: string; roles: string[] }) {
    return this.http.patch(`${this.apiUrl}/users/${userId}/approve`, payload);
  }

  // =========> Department Http  <===========

  getDepartments(): Observable<Array<{ id: number; code: string; name: string }>> {
    return this.http.get<Array<{ id: number; code: string; name: string }>>(
      `${this.apiUrl}/department`,
    );
  }

  createDepartment(payload: { code: string; name: string }) {
    return this.http.post(`${this.apiUrl}/departments`, payload);
  }
  updateDepartment(id: number, payload: { name: string }) {
    return this.http.put(`${this.apiUrl}/departments/${id}`, payload);
  }
  deleteDepartment(id: number) {
    return this.http.delete(`${this.apiUrl}/departments/${id}`);
  }
}
