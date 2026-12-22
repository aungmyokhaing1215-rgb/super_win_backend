# Project instructions for coding agents

## Project overview

- This repository is a Laravel API backend with a React admin SPA.
- Runtime target: PHP `^8.3`; the current environment is PHP 8.6. Laravel is constrained to `^13.44`.
- Keep `composer.json` and `composer.lock` consistent. Do not upgrade dependencies unless required by the task.
- The application retains Laravel's traditional bootstrap layout (`bootstrap/app.php`, `app/Http/Kernel.php`, and `app/Exceptions/Handler.php`). Preserve it unless a concrete change requires otherwise.

## Project layout

- `app/Http/Controllers/Admin/` and `app/Http/Controllers/Public/`: API controllers.
- `app/Models/`, `app/Services/`, `app/Enums/`, `app/Traits/`, and `app/Http/Resources/`: domain and shared application code.
- `routes/api.php`: existing public and admin API routes.
- `routes/web.php`: web routes, including the React SPA host at `/admin/{path?}`.
- `database/migrations/`, `database/seeders/`, and `database/factories/`: persistent schema and data setup.
- `resources/admin/`: React, TypeScript, Vite, and Tailwind CSS v4 admin application.
- `resources/views/admin.blade.php`: Blade host for the admin SPA.
- `client_site/`: separate project area; inspect its own instructions and package files before making changes there.

## Laravel and API conventions

- Preserve existing `/api/*` routes, route names, middleware, Sanctum token behavior, CORS settings, and response semantics. Inspect the specific endpoint before changing a client or server contract.
- Admin routes use Sanctum authentication and the application's `admin` middleware. Public routes are grouped separately in `routes/api.php`.
- API response shapes are not fully uniform. Some endpoints use `App\Traits\HttpResponses`; others return their own JSON envelopes. Do not normalize these globally as incidental cleanup.
- Follow neighboring controller validation, Eloquent, pagination, and JSON response patterns. Use validation before writes and preserve authorization checks.
- Keep database changes additive and narrowly scoped. Never delete or rewrite existing migrations or seeders to make a task easier. Do not run destructive database commands (for example `migrate:fresh`) without explicit authorization.
- Preserve the existing application bootstrap and middleware registration. Do not migrate to Laravel's newer skeleton structure just for style.
- The custom `config/wallet.php` references Bavix Wallet internals. Check installed package APIs before changing it or wallet call sites; preserve transaction behavior and existing balance semantics.
- `App\Services\NotificationService` uses Kreait Firebase. Use the installed SDK's API (`CloudMessage::new()->withTopic(...)` / `withToken(...)`) and avoid sending real external notifications in tests.
- Keep PHP 8.6 compatibility in mind. Avoid deprecated runtime constants/APIs when a compatible replacement exists; preserve the declared PHP 8.3 minimum with a guarded fallback when needed.

## Admin SPA conventions

- Use the existing stack and patterns: React, TypeScript, Vite, React Router, TanStack Query, Axios, Recharts, and Tailwind CSS v4.
- Keep UI code under `resources/admin/`. Reuse `resources/admin/api/client.ts` for API calls; it supplies the API base URL, JSON headers, Sanctum bearer token, and 401 handling.
- The admin token key is `superwin_admin_token`. Coordinate authentication changes with `resources/admin/auth/AuthContext.tsx` and `ProtectedRoute`; do not add a competing token store or Axios client.
- The API base URL is `VITE_API_BASE_URL`, defaulting to `/api`. Vite proxies `/api` to `http://127.0.0.1:8000` during development.
- Preserve the SPA host route and client-side fallback behavior for `/admin/*`; do not move or replace `/api/*` routes to serve the frontend.
- Use Tailwind v4 CSS-first configuration in `resources/admin/styles.css` (`@import "tailwindcss";` and `@theme`). Do not introduce a legacy `tailwind.config.js` unless a specific requirement justifies it.
- Follow existing dark dashboard tokens, responsive layout, accessible focus states, and loading/error patterns. Reuse shared components and query/mutation patterns.
- The Overview dashboard requests `/api/admin/dashboard`; its preview data is intentionally labeled while that API endpoint is unavailable. Do not present mock values as live backend data.
- Categories CRUD uses the existing admin categories API and server-side search/filter/pagination. Keep changes aligned with the endpoint's actual request and response shape.

## Secrets and external services

- Treat `.env`, credentials, tokens, and production data as private. Do not print, commit, or copy secret values. Use `.env.example` for safe configuration documentation.
- Do not change credentials, Firebase service-account files, database connection details, or production endpoints unless the task specifically requires it.
- Prefer mocked HTTP, Firebase, and Socket.IO integrations in tests. Tests must not send real requests to external services.

## Validation

Run the smallest relevant checks, then expand when changes affect shared behavior:

- PHP tests: `php artisan test`
- Laravel boot/routes: `php artisan --version`, `php artisan about`, and `php artisan route:list`
- PHP formatting check: `vendor\bin\pint --test`
- Composer manifest and dependency health: `composer validate`, `composer check-platform-reqs`, and `composer audit`
- Admin TypeScript check: `npm run typecheck`
- Admin production build (includes TypeScript checking): `npm run build`

For frontend dependency installation, use `npm ci` when the lockfile is unchanged. For Laravel dependency installation, use `composer install`; do not use platform-requirement or security-advisory bypasses for normal work.

When changing routes, auth, migrations, or shared API contracts, verify the affected route and add focused tests where practical. Do not claim a check passed unless it was run after the final relevant code change.

## Change discipline

- Read the existing implementation and nearby tests before editing. Search for current helpers and call sites before introducing new abstractions.
- Make the smallest change that fully addresses the request. Avoid unrelated refactors and preserve user changes in the worktree.
- Update directly related documentation when behavior or setup changes.
- Report changed files, validation results, and any unverified behavior or manual follow-up clearly.
