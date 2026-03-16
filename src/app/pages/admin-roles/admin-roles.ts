import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../core/services/adminService';
import { FormField } from '@angular/forms/signals';

type RoleItem = { id: number; code: string; name: string };

@Component({
  selector: 'app-admin-roles',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './admin-roles.html',
  styleUrl: './admin-roles.scss',
})
export class AdminRoles implements OnInit {
  roles: RoleItem[] = [];
  loading = false;
  error = '';
  success = '';

  readonly systemRoles = ['GUEST', 'EMPLOYEE', 'ITADMIN', 'MANAGER'];

  showCreateForm = false;
  newCode = '';
  newName = '';

  editRole: RoleItem | null = null;
  editName = '';

  deleteTarget: RoleItem | null = null;

  constructor(
    private adminService: AdminService,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.load();
  }

  load() {
    this.loading = true;
    this.error = '';
    this.adminService.getRoles().subscribe({
      next: (data) => {
        this.roles = data;
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.error = 'Failed to load roles';
        this.loading = false;
      },
    });
  }

  isSystem(code: string): boolean {
    return this.systemRoles.includes(code.toUpperCase());
  }

  openCreate() {
    this.showCreateForm = true;
    this.newCode = '';
    this.newName = '';
    this.error = '';
    this.success = '';
  }

  cancelCreate() {
    this.showCreateForm = false;
    this.newCode = '';
    this.newName = '';
  }

  submitCreate() {
    const code = this.newCode.trim().toUpperCase();
    const name = this.newName.trim();
    if (!code || !name) {
      this.error = 'Code and Name are required';
      return;
    }

    this.loading = true;
    this.error = '';
    this.adminService.createRole({ code, name }).subscribe({
      next: () => {
        this.success = `Role '${code}' created`;
        this.showCreateForm = false;
        this.loading = false;
        this.load();
      },
      error: (err) => {
        this.loading = false;
        this.error = err?.error ?? 'Create failed';
      },
    });
  }

  openEdit(r: RoleItem) {
    this.editRole = r;
    this.editName = r.name;
    this.error = '';
    this.success = '';
  }

  cancelEdit() {
    this.editRole = null;
    this.editName = '';
  }

  submitEdit() {
    if (!this.editRole) return;
    const name = this.editName.trim();
    if (!name) {
      this.error = 'Name is required';
      return;
    }

    this.loading = true;
    this.error = '';
    this.adminService.updateRole(this.editRole.id, { name }).subscribe({
      next: () => {
        this.success = `Role '${this.editRole!.code}' update`;
        this.editRole = null;
        this.loading = false;
        this.load();
      },
      error: (err) => {
        this.loading = false;
        this.error = err?.error ?? 'Update failed';
      },
    });
  }

  confirmDelete(r: RoleItem) {
    this.deleteTarget = r;
    this.error = '';
    this.success = '';
  }

  cancelDelete() {
    this.deleteTarget = null;
  }

  submitDelete() {
    if (!this.deleteTarget) return;
    this.loading = true;
    this.error = '';
    this.adminService.deleteRole(this.deleteTarget.id).subscribe({
      next: () => {
        this.success = `Role '${this.deleteTarget!.code}' deleted`;
        this.deleteTarget = null;
        this.loading = false;
        this.load();
      },
      error: (err) => {
        this.loading = false;
        this.deleteTarget = null;
        this.error = err?.error ?? 'Delete failed';
      },
    });
  }
}
