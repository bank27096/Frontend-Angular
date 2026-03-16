import { AuthService } from './../services/authService';
import { TokenService } from './../services/tokenService';
import { Injectable } from '@angular/core';
import {
  HttpEvent,
  HttpHandler,
  HttpInterceptor,
  HttpRequest,
  HttpErrorResponse,
} from '@angular/common/http';
import { Observable, throwError, BehaviorSubject } from 'rxjs';
import { catchError, switchMap, filter, take } from 'rxjs';
import { Router } from '@angular/router';

@Injectable()
export class AuthInterceptor implements HttpInterceptor {
  private isRefreshing = false;
  private refreshTokenSubject = new BehaviorSubject<string | null>(null);

  constructor(
    private tokenService: TokenService,
    private authService: AuthService,
    private router: Router,
  ) {}

  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    const isAuthEndpoint =
      req.url.includes('/Auth/login') ||
      req.url.includes('/Auth/refresh') ||
      req.url.includes('/Auth/register') ||
      req.url.includes('/Auth/verify-2fa') || // ✅ เพิ่มบรรทัดนี้
      req.url.includes('/Auth/verify-email') || // ✅ ป้องกัน endpoint อื่นด้วย
      req.url.includes('/Auth/resend-otp'); // ✅ ป้องกัน endpoint อื่นด้วย

    const token = this.tokenService.getAccessToken();
    let authReq = req;

    if (token && !isAuthEndpoint) {
      authReq = req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
    }

    return next.handle(authReq).pipe(
      catchError((error) => {
        // refresh เฉพาะ endpoint ที่ต้องใช้ token เท่านั้น  ---v---
        if (error instanceof HttpErrorResponse && error.status === 401 && !isAuthEndpoint) {
          return this.handle401Error(authReq, next);
        }
        return throwError(() => error);
      }),
    );
  }

  private addTokenHeader(request: HttpRequest<any>, token: string) {
    return request.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

  private handle401Error(request: HttpRequest<any>, next: HttpHandler) {
    if (!this.isRefreshing) {
      this.isRefreshing = true;
      this.refreshTokenSubject.next(null);

      const refreshToken = this.tokenService.getRefreshToken();

      if (!refreshToken) {
        this.isRefreshing = false;
        this.tokenService.clear();
        this.router.navigate(['/login']);
        return throwError(() => new Error('No refresh token'));
      }

      return this.authService.refresh(refreshToken).pipe(
        switchMap((response: any) => {
          this.isRefreshing = false;

          this.tokenService.saveTokens(response.token, response.refreshToken);
          this.refreshTokenSubject.next(response.token);

          return next.handle(this.addTokenHeader(request, response.token));
        }),
        catchError((err) => {
          this.isRefreshing = false;
          this.tokenService.clear();
          this.router.navigate(['/login']);
          return throwError(() => err);
        }),
      );
    }
    return this.refreshTokenSubject.pipe(
      filter((token) => token != null),
      take(1),
      switchMap((token) => next.handle(this.addTokenHeader(request, token!))),
    );
  }
}
