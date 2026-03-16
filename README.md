1) ภาพรวมสถาปัตยกรรม (Architecture Diagram)
<img width="1837" height="875" alt="image" src="https://github.com/user-attachments/assets/ac1afcf1-82ef-4cca-b84e-a669f3ae6c79" />


2) ER Diagram โครงสร้างข้อมูลหลัก (Users / RefreshTokens)
<img width="433" height="810" alt="image" src="https://github.com/user-attachments/assets/11bf3caa-3485-4eb2-a921-94e8eb3cc211" />

3) Sequence Diagram: Login Flow
  - Login สำเร็จ → saveTokens() → navigate('/dashboard')
  - authGuard ตรวจ token + expiry ผ่าน → เข้า dashboard
  - dashboard เรียก GET /api/Auth/me ได้ 200 { username }

<img width="1544" height="872" alt="image" src="https://github.com/user-attachments/assets/4a5ba42e-9850-4344-9863-39ad7753d09d" />

Sequence Diagram: Auto Refresh เมื่อโดน 401 (Interceptor)
  - Interceptor จะทำ refresh เฉพาะ request ที่ ไม่ใช่ /Auth/login|/Auth/register|/Auth/refresh
  - ถ้า refresh สำเร็จ → save token ใหม่ → retry request เดิม
  - ถ้า refresh ล้มเหลว → clear token + redirect ไป /login (ถ้าคุณใส่ router.navigate ใน catchError)
<img width="1119" height="985" alt="image" src="https://github.com/user-attachments/assets/2bfb4ea4-0777-42c0-8a67-2455dedd7e17" />








































# AuthFrontend

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 21.1.4.

## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Running unit tests

To execute unit tests with the [Vitest](https://vitest.dev/) test runner, use the following command:

```bash
ng test
```

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.
