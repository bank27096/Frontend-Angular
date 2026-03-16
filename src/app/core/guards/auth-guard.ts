import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { TokenService } from '../services/tokenService';
import { AuthService } from '../services/authService';
import { of } from 'rxjs';
import { map, catchError } from 'rxjs/operators';

export const authGuard: CanActivateFn = (route, state) => {
  const tokenService = inject(TokenService);
  const router = inject(Router);
  const authService = inject(AuthService);

  const expired = tokenService.isAccessTokenExpired(5); // เผื่อไว้อีก 5 วินาที

  // หลีกเลี่ยงการวนลูปที่หน้า login

  // ❌ ไม่มี token → ไป login
  if (!tokenService.getAccessToken()) {
    return router.createUrlTree(['/login'], {
      queryParams: { returnUrl: state.url },
    });
  }

  // ❌ access token หมดอายุ → ไม่ต้องยิง API
  if (tokenService.isAccessTokenExpired()) {
    tokenService.clear();
    return router.createUrlTree(['/login'], {
      queryParams: { returnUrl: state.url },
    });
  }

  // ✅ มี token และยังไม่หมด → validate session ทุกครั้ง
  return authService.validateSession().pipe(
    map(() => true),
    catchError(() => {
      tokenService.clear();
      return of(
        router.createUrlTree(['/login'], {
          queryParams: { returnUrl: state.url },
        }),
      );
    }),
  );
};
