import { Component, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../core/services/adminService';

@Component({
  selector: 'app-admin-departments',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './admin-departments.html',
  styleUrl: './admin-departments.scss',
})
export class AdminDepartments {
  departments: Array<{ id: number; code: string; name: string }> = [];
  code = '';
  name = '';
  error = '';
  loading = false;

  editId: number | null = null;
  editName = '';

  constructor(
    private admin: AdminService,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.load();
  }

  load() {
    this.admin.getDepartments().subscribe({
      next: (d) => ((this.departments = d), this.cdr.detectChanges()),
      error: () => (this.error = 'Load department failed!'),
    });
  }

  create() {
    this.error = '';
    if (!this.code || !this.name) {
      this.error = 'fill Code and Name';
      return;
    }
    this.loading = true;
    this.admin.createDepartment({ code: this.code, name: this.name }).subscribe({
      next: () => {
        this.loading = false;
        this.code = '';
        this.name = '';
        this.load();
      },
      error: (e) => {
        this.loading = false;
        this.error = e?.error ?? 'create failed';
      },
    });
  }

  startEdit(d: any) {
    this.editId = d.id;
    this.editName = d.name;
  }

  saveEdit() {
    if (this.editId == null) return;
    this.loading = true;
    this.admin.updateDepartment(this.editId, { name: this.editName }).subscribe({
      next: () => {
        this.loading = false;
        this.editId = null;
        this.load();
      },
      error: (e) => {
        this.loading = false;
        this.error = e?.error ?? 'edit failed';
      },
    });
  }

  remove(id: number) {
    this.loading = true;
    this.admin.deleteDepartment(id).subscribe({
      next: () => {
        this.loading = false;
        this.load();
      },
      error: (e) => {
        this.loading = false;
        this.error = e?.error ?? 'remove failed';
      },
    });
  }
}
