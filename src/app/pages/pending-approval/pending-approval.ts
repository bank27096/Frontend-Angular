import { Component , OnInit} from '@angular/core';
import { AuthState } from '../../core/services/authState';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-pending-approval',
  imports: [CommonModule],
  templateUrl: './pending-approval.html',
  styleUrl: './pending-approval.scss',
})
export class PendingApproval {
username = '';
  status = '';

  constructor(private authState: AuthState) {}

  ngOnInit(): void {
    const me = this.authState.snapshot;
    if (me) {
      this.username = me.username;
      this.status = me.status;
    } else {
      this.authState.loadMe().subscribe({
        next: (me) => {
          this.username = me.username;
          this.status = me.status;
        },
      });
    }
  }
}