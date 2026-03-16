import { CanActivateFn, Router } from '@angular/router';
import { AuthState } from '../services/authState';
import { inject } from '@angular/core';
import { catchError, map, of } from 'rxjs';

export function roleGuard(required: string[]): CanActivateFn {
  return (route, state) => {
    const authState = inject(AuthState);
    const router = inject(Router);

    const check = (roles: string[]) => required.some((r) => roles.includes(r));

    const snap = authState.snapshot;
    if (snap) {
      if (check(snap.roles)) return true;
      router.navigate(['/dashboard']);
      console.log('snap = authState.snapshot');
      return false;
    }

    return authState.loadMe().pipe(
      map((me) => {
        if (check(me.roles)) return true;
        router.navigate(['/dashboard']);
        console.log('authState.loadMe().pipe(');
        return false;
      }),
      catchError(() => {
        router.navigate(['/login'], { queryParams: { returnUrl: state.url } });
        return of(false);
      }),
    );
  };
}
