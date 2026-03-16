import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthState } from '../services/authState';
import { catchError, map, switchMap } from 'rxjs';
import { of } from 'rxjs';

export const employeeGuard: CanActivateFn = (route, state) => {
  const authState = inject(AuthState);
  const router = inject(Router);

  const snap = authState.snapshot;
  if (snap) {
    if (snap.status === 'Employee')  return true;
    router.navigate(['/pending-approval']);
    return false;
  } 

  return authState.loadMe().pipe(
    map((me) => {
      if (me.status === 'Employee') return true;
      router.navigate(['/pending-approval']);
      return false;
    }),
    catchError(() => {
      router.navigate(['/login'], { queryParams: { returnUrl: state.url } });
      return of(false);
    }),
  );
};
