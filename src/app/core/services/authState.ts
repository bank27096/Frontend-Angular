import { AuthService } from './authService';
import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, tap } from 'rxjs';

export type MeDto = {
  username: string;
  status: string;
  department: string | null;
  roles: string[];
};

@Injectable({ providedIn: 'root' })
export class AuthState {
  private meSubject = new BehaviorSubject<MeDto | null>(null);
  me$ = this.meSubject.asObservable();

  constructor(private authService: AuthService) {}

  loadMe(): Observable<MeDto> {
    return this.authService.me().pipe(tap((me) => this.meSubject.next(me)));
  }

  clear() {
    this.meSubject.next(null);
  }

  get snapshot() {
    return this.meSubject.value;
  }
}
