# CashiConnect Backend Guide for the Next.js Frontend

This document describes the NestJS backend that currently exists in this repository. Treat the routes and DTOs below as the source of truth when building the frontend. Do not assume that an endpoint exists just because it appears in an older feature list.

## 1. Run the backend and find the API

- Local development: `npm run start:dev` from this repository.
- Default API origin: `http://localhost:3000` (the port can be changed with `PORT`).
- Every REST route is prefixed with `/api`.
- Swagger/OpenAPI UI: `http://localhost:3000/api/docs`.
- Uploaded images are served from `/uploads/...`.
- CORS allows the configured `CORS_ORIGINS` list (or `FRONTEND_URL`). Development can fall back to open CORS; production startup requires an allowed origin.

Use an environment variable in Next.js for the API origin, for example `NEXT_PUBLIC_API_URL=http://localhost:3000/api`. In the browser, make requests to `${NEXT_PUBLIC_API_URL}/...`; do not add another `/api` if the variable already includes it.

## 2. Request and response conventions

### Authentication

Protected endpoints require:

```http
Authorization: Bearer <access_token>
Content-Type: application/json
```

`POST /api/auth/login` returns a JWT as JSON. The backend does **not** set an HttpOnly cookie. For production, the Next.js app should keep the token in a server-managed HttpOnly cookie and proxy authenticated requests through Next.js route handlers; never put the token in a public `NEXT_PUBLIC_` variable. Send the bearer token on every protected API call. Expiry is controlled by `JWT_EXPIRES_IN` (default `15m`); there is no refresh-token endpoint.

The JWT role is one of `Admin`, `Farmer`, `Investor`, `Landowner`. User status must be active to authenticate. A role failure is a `403`; missing/invalid/expired authentication is a `401`.

### Validation and errors

Nest global validation transforms numeric query/body fields, rejects invalid DTO values, and strips fields not declared in the DTO (`whitelist: true`). Use numeric IDs and amounts, ISO date strings, and the exact snake_case field names shown below.

Errors use this shape:

```json
{
  "success": false,
  "statusCode": 400,
  "message": "Validation failed or domain error message",
  "path": "/api/example",
  "timestamp": "ISO-8601 timestamp"
}
```

`message` can be a string or an array of validation messages. Typical statuses: `400` invalid input/business rule, `401` unauthenticated, `403` wrong role/ownership, `404` missing record, `409` unique/FK conflict, `500` unexpected server error.

Successful JSON responses are wrapped by the global response interceptor. A normal result is `{success:true,message:"...",data:...}`; a paginated result is `{success:true,message:"...",data:[...],meta:{page,limit,total,totalPages}}`. Treat payloads described below as the inner `data`. Uploaded image/static file responses are served directly by Express.

### Pagination

Where supported, use `?page=1&limit=10`; `page` starts at 1 and `limit` is 1–100. The standard paginated response is:

```json
{"success": true, "message": "Fetched successfully", "data": [], "meta": {"page": 1, "limit": 10, "total": 0, "totalPages": 0}}
```

Some endpoints return plain arrays or domain-specific objects instead. Follow each route note rather than assuming all lists have the same wrapper.

## 3. Main backend areas and data relationships

- `auth`, `users`, `roles`: account creation, sign-in, profiles by user, permissions.
- `farmer/farmer_profiles`: one farmer profile per user. Farmer profile `id` is used by hiring requests; it is not the same as the user ID.
- `farmer/farming_projects`: farmer-owned project, linked to a land record, with funding, project updates, harvests, investments and returns. `farmer_id` is a `farmer_profiles.id`, not a `users.id`.
- `farmer/project_updates`, `farmer/harvests`: progress timeline and crop output for a project.
- `investor-profiles`, `investments`, `investment-transactions`, `investment-returns`: investor profile and funding lifecycle. `investments.investor_id` is an `investor_profiles.id`; transactions and returns link to an investment.
- `landowner/landowner-profiles`, `landowner/lands`, `landowner/land-images`: landowner profile, land listings and images. `lands.landowner_id` is a `landowner_profiles.id`, not a `users.id`.
- `landowner/hiring-requests`: connects a landowner-owned land to a farmer profile.
- `reports`, `admin-dashboard`, `activity-logs`: user reports and admin views/audit records.

Project `land_id` is nullable in the database to preserve older rows whose land mapping is unknown. New project creation requires `land_id`; an Admin can assign a land to an eligible legacy project using the endpoint below.

Relationship map (IDs in the child FK columns point to the parent table's `id`):

```mermaid
erDiagram
  roles ||--o{ users : role_id
  users ||--o| farmer_profiles : user_id
  users ||--o| investor_profiles : user_id
  users ||--o| landowner_profiles : user_id
  farmer_profiles ||--o{ farming_projects : farmer_id
  users o|--o{ farming_projects : approved_by
  landowner_profiles ||--o{ lands : landowner_id
  lands o|--o{ farming_projects : land_id
  lands ||--o{ land_images : land_id
  lands ||--o{ hiring_requests : land_id
  farmer_profiles ||--o{ hiring_requests : farmer_id
  farming_projects ||--o{ project_updates : project_id
  farming_projects ||--o{ harvests : project_id
  farming_projects ||--o{ investments : project_id
  investor_profiles ||--o{ investments : investor_id
  investments ||--o{ investment_transactions : investment_id
  investments ||--o{ investment_returns : investment_id
  users ||--o{ reports : reporter_id
  users o|--o{ reports : reported_user_id
  farming_projects o|--o{ reports : project_id
  users ||--o{ activity_log : admin_id
```

The report user/project links are nullable at the SQL level; the service requires at least one of `reportedUserID` or `project_id` and allows both. `activity_log` is the physical table name used by Admin Activity Logs; the term sheet calls this table `admin_activity_logs`.

## 4. Authentication and account endpoints

| Method and route | Access | Body / behavior |
|---|---|---|
| `POST /auth/register` | Public | `{full_name,email,password,phone,role}`. Role must be `Farmer`, `Investor`, or `Landowner` (public signup cannot create Admin). Password minimum 6 characters, including one uppercase letter and one number. Phone must be 8–15 digits and may start with `+`. With current `EMAIL_VERIFICATION_REQUIRED=false`, account is verified immediately; `data` contains `welcome_email_sent` and `user`. If enabled, `data` has `verification_email_sent`; verify before login. |
| `POST /auth/login` | Public | `{email,password}`. `data` is `{message,access_token,user:{id,full_name,email,role,email_verified}}`. |
| `GET /auth/me` | Any authenticated user | Returns current user: `id,full_name,email,phone,status,email_verified,role,created_at`. |
| `POST /auth/verify-email` | Public | `{token}` from verification link. When verification is disabled, returns a message that verification is disabled. |
| `POST /auth/resend-verification` | Public | `{email}`. Generic response avoids revealing whether an account needs verification. |
| `POST /auth/forgot-password` | Public | `{email}`. Generic response whether or not that address exists. Email link targets `${FRONTEND_URL}/reset-password?token=...`. |
| `POST /auth/reset-password` | Public | `{token,password}`. Password minimum 8 characters. |

Verification and reset tokens expire after 30 minutes. SMTP credentials are backend-only environment settings; never put them in frontend code. The frontend only needs to render the verification/reset pages and submit the token to the matching endpoint.

## 5. Users, roles, admin, and reports

### Users

| Method and route | Access | Notes |
|---|---|---|
| `GET /users?page=&limit=&role=&status=` | Admin | Paginated user list. `role` is one of `Admin`, `Farmer`, `Investor`, `Landowner`; `status` is `active`, `inactive`, or `suspended`. |
| `GET /users/:id` | Admin | Get one user. |
| `POST /users` | Admin | Same body rules as registration; the DTO still disallows creating Admin through this route. |
| `PATCH /users/:id` | Authenticated | User can update only their own account; Admin cannot edit another user's fields through this route. Body can contain `full_name`, `phone`, and/or `password` (password minimum 8 characters, uppercase letter and number). Email is not editable through this DTO. |
| `PATCH /users/:id/status` | Admin | Admin status update; body is defined by `UpdateUserStatusDto`. |
| `DELETE /users/:id` | Admin | Delete user; related records may cause `409`. |

### Roles (Admin only)

`POST /roles` body `{name,description?}` (`name` max 50); `GET /roles?page=&limit=`; `GET /roles/:id`; `PATCH /roles/:id` with partial role fields; `DELETE /roles/:id`. Role list is paginated. Do not make end-user screens for role management unless the Admin area needs them.

### Admin and activity logs (Admin only)

- `GET /admin/dashboard` returns summary counters for the admin dashboard.
- `GET /admin-activity-logs?admin_id=&entity_type=` returns Admin business-action log records; both filters are optional. This currently returns a list, not the common pagination envelope.
- `GET /audit-logs?page=&limit=&action=&entity=&user_id=` returns the separate request audit log (Admin only). `action` is `CREATE`, `UPDATE`, or `DELETE`; this list uses `{data,meta}` pagination.

The backend has two different log systems: `activity_log` stores named Admin business actions (for example project approval and user status change); `audit_logs` stores automatic mutation/request snapshots. The `/admin-activity-logs` and `/audit-logs` pages must call their matching endpoints.

### Reports (any signed-in user can create; Admin manages all)

| Method and route | Access | Notes |
|---|---|---|
| `POST /reports` | Authenticated | Body `{subject,description,reportedUserID?,project_id?}`. Supply at least one of `reportedUserID` or `project_id`; both are allowed. Reporter is taken from the JWT. |
| `GET /reports?status=&page=&limit=` | Authenticated | Admin sees all; other roles see their own reports. |
| `GET /reports/:id` | Authenticated | Owner or Admin. |
| `PATCH /reports/:id/status` | Admin | Body `{status:"reviewing"|"resolved"|"rejected",admin_note?}`. The list filter accepts `pending`, `reviewing`, `resolved`, or `rejected`. |
| `PATCH /reports/:id` | Admin | Currently calls the same status-update service as the `/status` route. |
| `DELETE /reports/:id` | Admin | Delete report. |


## 6. Farmer features

### Farmer profiles

| Method and route | Access | Notes |
|---|---|---|
| `POST /farmer-profiles` | Farmer | Create the signed-in farmer's profile; fields are in `CreateFarmerProfileDto`. One profile per user. |
| `GET /farmer-profiles/me` | Farmer | Current user's profile. |
| `PATCH /farmer-profiles/:id` | Farmer | Update own profile; returns `{message,farmerProfile}`. The ID is the farmer profile ID. |
| `GET /farmer-profiles?page=&limit=` | Admin, Landowner | Paginated farmer profiles. |
| `GET /farmer-profiles/:id` | Admin, Landowner | Get profile by farmer profile ID. |
| `PATCH /farmer-profiles/:id/verify` | Admin | Body `{status:"verified"}` or `{status:"rejected"}`. |

Farmer profile create/update fields: `{experience_years,specialization,address,bio?}`. Experience is a non-negative integer; specialization max 100 characters; address is 3–300 characters; bio max 300 characters. Verification status is validated by a DTO and can only be `verified` or `rejected`.

### Projects

Project create body:

```json
{
  "land_id": 3,
  "title": "Rangpur Tomato Farming Project",
  "crop_name": "Tomato",
  "description": "Grow tomatoes on the selected land using sustainable methods.",
  "required_funding": 250000,
  "start_date": "2026-12-01",
  "end_date": "2027-04-30"
}
```

`title` is optional; `land_id` is required for new projects. Dates are ISO date strings, funding must be positive, and project description is 1–100 characters in the current DTO.

| Method and route | Access | Notes |
|---|---|---|
| `POST /projects` | Farmer | Creates a pending project on available land. |
| `GET /projects/my` | Farmer | Current farmer's projects. |
| `GET /projects?status=&search=&page=&limit=` | Any authenticated role | Search matches title, crop name, or description. Investor sees only approved/active projects even if requesting another status. Paginated result. |
| `GET /projects/:id` | Authenticated | Project with computed `funded_amount` and `funding_percentage`. |
| `GET /projects/:id/investments` | Admin, owning Farmer | Project funding total and investor list; Farmer must own project. |
| `GET /projects/:id/harvest-summary` | Authenticated | Project harvest totals/summary. |
| `PATCH /projects/:id` | Owning Farmer | Partial update while project is pending; `land_id` cannot be changed here. |
| `DELETE /projects/:id` | Owning Farmer | Pending project only; related rows can block deletion. |
| `PATCH /projects/:id/approve` | Admin | Approve project. |
| `PATCH /projects/:id/reject` | Admin | Reject project. |
| `PATCH /projects/:id/assign-land` | Admin | Body `{land_id}`; assign available land to a legacy project that has no land. |

Project creation and update service validate `start_date <= end_date`. A new project reserves its selected available land immediately; rejecting/deleting eligible projects releases the land. New project creation fails until the farmer profile exists.

`GET /projects/:id/investments` has one handler in the investments module. `data` is `{projectId,investorCount,totalConfirmedFunding,investments:[{id,investorId,amount,status,investedAt}]}`. It counts confirmed/completed funding in `totalConfirmedFunding`; pending investment requests remain listed in `investments`. Farmer must own the project; Admin can view any project.

Project status lifecycle used by the backend includes pending, approved/active and rejected states. Check returned `status` rather than assuming a frontend-only state. Approval/rejection affects land availability.

### Project updates

- `POST /project-updates` (Farmer): `{project_id,progress_percentage,milestone,description,expense_amount,update_date}`. Project must belong to current farmer; progress is 0–100.
- `GET /projects/:id/updates` (authenticated): project timeline.
- `PATCH /project-updates/:id` (Farmer): partial update of update fields; owner only.
- `DELETE /project-updates/:id` (Farmer): owner only.

### Harvests

- `POST /harvests` (Farmer): `{project_id,quantity,unit,sold_quantity,selling_price_per_unit,harvest_date,description?}`.
- `PATCH /harvests/:id` (Farmer): partial harvest update; must own the project.
- `DELETE /harvests/:id` (Farmer): must own the project.
- `GET /harvests/projects/:projectId` (authenticated): individual harvest records for a project, newest harvest first.
- Use `GET /projects/:id/harvest-summary` for aggregated values. Individual harvest response fields are in the Harvest entity/DTO; monetary totals are calculated by the backend.
- `sold_quantity` cannot exceed `quantity`; both create and update enforce this in the service.

## 7. Investor features

### Investor profile and portfolio

- `POST /investor-profiles` (Investor): `{address,occupation?,investment_interest?,bio?}`.
- `GET /investor-profiles/me` (Investor): current profile.
- `PATCH /investor-profiles/:id` (Investor): partial profile update; own profile only.
- `GET /investor-profiles?page=&limit=` and `GET /investor-profiles/:id` (Admin): admin profile management. The list is paginated.
- `GET /investor-profiles/me/portfolio` (Investor) and `GET /investments/portfolio` (Investor): portfolio summary endpoints. Prefer the profile-scoped route for frontend navigation; both routes are implemented.

### Investment lifecycle

| Method and route | Access | Body / behavior |
|---|---|---|
| `POST /investments` | Investor | `{project_id,amount}`. Project must be approved/active and amount must fit the remaining funding. The backend locks the project while checking/creating an investment, so concurrent requests cannot overfund it. New investment starts `pending`. |
| `GET /investments` | Investor, Admin | Investor receives own investments; Admin receives all. |
| `GET /investments/:id` | Investor, Admin | Investor can access own record; Admin can access any. |
| `PATCH /investments/:id/cancel` | Investor | Cancel own eligible pending investment. |
| `PATCH /investments/:id` | Admin | Update fields in `UpdateInvestmentDto`; Admin action. |
| `POST /investment-transactions` | Investor | `{investment_id,amount,payment_method,transaction_reference,transaction_date}`. Investment must belong to user and remain pending; payment amount must match investment amount. `transaction_reference` is the reference supplied by the external payment channel and must be unique (duplicate gives `409`). Creates a pending transaction; payment processing is not a card gateway integration. |
| `GET /investment-transactions` | Investor, Admin | Own transactions for Investor; all for Admin. |
| `GET /investments/:investmentId/transactions` | Investor, Admin | Transactions for one investment, ownership enforced for Investor. |
| `GET /investment-transactions/:id` | Investor, Admin | One transaction with ownership enforced. |
| `PATCH /investment-transactions/:id` | Admin | Body `{payment_status:"pending"|"success"|"failed"|"refunded"}`. Successful payment confirms the investment. |
| `POST /projects/:projectId/distribute-returns` | Admin | Distributes project returns according to service rules. |
| `POST /investment-returns` | Admin | `{investment_id,return_amount,return_type:"profit"|"principal"}`. |
| `GET /investment-returns` | Investor, Admin | Investor's own returns or all for Admin. |
| `GET /investments/:investmentId/returns` | Investor, Admin | Returns for an investment; owner/Admin only. |
| `GET /investment-returns/:id` | Investor, Admin | One return; owner/Admin only. |
| `PATCH /investment-returns/:id` | Admin | Body status is `pending`, `paid`, or `cancelled`. A paid return cannot be changed back to another status. |

The duplicate handlers for project investments, investment transactions, investment returns, and project return distribution have been removed. Each route now has one declaration. Transaction and return-by-investment routes use the same ownership checks for Investor and Admin role checks as their corresponding list/detail routes.

Investment, transaction, and return status values are returned by the API and may advance after Admin actions. Distribution is transactional and rejects a second distribution for a project with existing returns. Build loading/error states around these calls; do not present transaction creation as proof that payment succeeded until `payment_status` is `success`.

## 8. Landowner features

### Landowner profile and lands

- `POST /landowner-profiles` (Landowner): body fields from `CreateLandownerProfileDto`.
- `GET /landowner-profiles/me` (Landowner): current profile.
- `PATCH /landowner-profiles/:id` (Landowner): update own profile.
- `GET /landowner-profiles?page=&limit=` (Admin): paginated profile list.

Landowner profile create/update fields: `{address,occupation?,bio?}`; address max 100, occupation max 150, bio max 500 characters.
- `POST /lands` (Landowner): `{land_name,location,land_size,size_unit,soil_type,rental_price,description?}`. `size_unit` is `bigha`, `acre`, `decimal`, or `katha`.
- `GET /lands/my?page=&limit=` (Landowner): own lands, paginated.
- `GET /lands?location=&soil_type=&availability_status=&page=&limit=` (Farmer, Admin): searchable land list. Farmer browsing should filter to available records for project creation.
- `GET /lands/:id` (authenticated): land details.
- `GET /lands/:id/projects` (Landowner): projects on own land.
- `PATCH /lands/:id` (Landowner): update own land using `UpdateLandDto`.
- `PATCH /lands/:id/availability` (Landowner): body from `UpdateAvailabilityDto`.
- `DELETE /lands/:id` (Landowner): own land only; projects, hiring requests or images can block deletion.

### Land images

- `POST /land-images` (Landowner): `multipart/form-data` with `land_id` and file field `image`.
- `GET /lands/:id/images` (authenticated): image records for the land.
- `PATCH /land-images/:id` (Landowner): multipart `image` replacement, or JSON `{"image_url":"..."}` where supported by DTO. Only the owning landowner can edit.
- `DELETE /land-images/:id` (Landowner): delete image record/file subject to service behavior.

Allowed image types are JPEG, PNG, WebP and GIF; max file size is 5 MB and max 10 images per land. The backend stores files under `IMAGE_UPLOAD_DIR` and returns `image_url` values based on `IMAGE_PUBLIC_BASE_URL`. Render the returned URL as-is; do not build the file path from an uploaded filename. Configure the public base URL to the deployed API/static host. The default static route is `/uploads/...`.

Land `availability_status` values are `available`, `unavailable`, `occupied`, and `reserved`. The availability update DTO accepts `available` or `unavailable`; project and hiring workflows may set other states internally.

### Hiring requests

Create body: `{farmer_id,land_id,job_title,description,proposed_salary}`. `farmer_id` is a **farmer_profiles.id**, while `land_id` is a land record ID.

| Method and route | Access | Notes |
|---|---|---|
| `POST /hiring-requests` | Landowner | Creates a request for a farmer on the landowner's own land. |
| `GET /hiring-requests?status=&page=&limit=` | Landowner, Farmer | Landowner sees sent requests; Farmer sees received requests. |
| `GET /hiring-requests/:id` | Landowner, Farmer | Request participant only. |
| `PATCH /hiring-requests/:id/respond` | Farmer | Body `{status:"accepted"|"rejected"}`. Recipient only. |
| `PATCH /hiring-requests/:id/cancel` | Landowner | Sender can cancel a pending request. |
| `PATCH /hiring-requests/:id/complete` | Landowner | Sender completes an accepted request. |
| `PATCH /hiring-requests/:id` | Landowner | Edit a pending request; partial create fields. |
| `DELETE /hiring-requests/:id` | Landowner | Allowed for eligible pending/cancelled/rejected requests per service rules. |

## 9. Environment configuration relevant to frontend integration

The backend reads configuration from its `.env`. Keep real values private. Names the frontend/backend setup may need to coordinate:

```env
PORT=3000
DB_SSL=false
FRONTEND_URL=http://localhost:3001
CORS_ORIGINS=http://localhost:3001
EMAIL_VERIFICATION_REQUIRED=false
IMAGE_UPLOAD_DIR=./images
IMAGE_PUBLIC_BASE_URL=http://localhost:3000/uploads
JWT_EXPIRES_IN=15m
```

Database, JWT, and SMTP variables are backend-only and must never use a `NEXT_PUBLIC_` prefix or be copied into the frontend project. Set `DB_SSL=true` when the PostgreSQL host requires TLS; otherwise leave it false. In production, use a random JWT secret of at least 32 characters, set the real Next.js origin in `FRONTEND_URL` and `CORS_ORIGINS`, and use an absolute `IMAGE_UPLOAD_DIR` on persistent writable storage. If enabling email verification, set `EMAIL_VERIFICATION_REQUIRED=true`; the frontend must provide `/verify-email` and `/reset-password` pages.

## 10. Database migration status and deployment warning

Runtime TypeORM `synchronize` is disabled. Fresh databases should use the checked-in migrations; the new `AlignSchemaWithEntities` migration adds email verification/reset fields, project land/approver fields and FKs, and aligns the farmer FK delete rule with the entity. It is forward-only; use a new migration for any future reversal so a pre-existing column is never dropped accidentally.

The existing local database was inspected and already has those newer fields, but no TypeORM migration history table. To adopt migrations for that existing schema, first back up the database, then run `database/baseline-existing-schema.sql` once; it checks for the expected tables/columns and records the initial schema as the baseline. Then run `npm run migration:run`; the idempotent roles/admin seed and entity-alignment migration will run. Do not run `InitialSchema` against a populated database without this baseline. For an empty database, skip the baseline script and run `npm run migration:run` normally. Never run migrations from the Next.js frontend.

## 11. Term project frontend requirements

Use this section alongside the route tables above. These are requirements for the Next.js frontend from the term-work document, not extra backend behavior:

- Match the supplied Figma and shared claymorphism design: background `#EEF5EC`, surface `#FBFDF9`, primary `#2E7D32`, accent `#F2A93B`, danger `#C0392B`; Plus Jakarta Sans through `next/font`; card radius 24px; button/input radius 16px.
- Use one shared `AppShell` with a 240px desktop sidebar and top bar; make the navigation usable on 360px mobile. Page structure: `AppShell > PageHeader > StatCard/Table/Form Card`.
- Reuse the team's shared `components/ui.tsx` controls and `app/globals.css`; do not create competing colors, buttons, shadows, or radius styles. Use `Badge` for statuses and `ConfirmModal` for destructive/approval actions.
- Every page needs loading, empty, error and success states. Forms need DTO-aligned client validation, inline field errors, disabled submit while saving, and readable server `400` / `409` messages.
- Use server components by default and client components for interaction. Do not cache private/user-specific data across users. Use pagination for large lists and debounced search where the endpoint supports a filter.
- The term asks for at least `useAuth` and `useDebounce` hooks, SSG for the public landing page, SSR for private/list pages, CSR for forms/filters, and SSR + Suspense for dashboards/detail pages. Never invent chart data: `/admin/dashboard` currently returns counters only, not time series or breakdown series.
- Payment UI should offer bKash, Nagad, Bank, or Cash as the term suggests. Backend validates `payment_method` as a non-empty string up to 50 characters and requires the channel transaction reference. Admin must verify the payment and mark it successful; there is no bKash/Nagad/bank gateway integration or automatic payment verification.

Recommended role menus from the term sheet:

- Admin: dashboard, users, roles, farmers, projects, investors, investments, transactions, returns, landowners, reports and activity logs.
- Farmer: dashboard, profile, projects, browse land, hiring and reports.
- Investor: dashboard, profile, approved projects, portfolio, investments, transactions and returns.
- Landowner: dashboard, profile, lands, hiring and reports.

## 12. Suggested frontend route map

Use the authenticated user's `role` to choose the dashboard and guard routes. Suggested Next.js pages:

- Public: `/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-email`.
- Farmer: `/farmer/dashboard`, `/farmer/profile/new`, `/farmer/profile`, `/farmer/projects`, `/farmer/projects/new`, `/farmer/projects/[id]` (updates, harvests and investor list), `/lands`, `/farmer/hiring`, `/reports`.
- Investor: `/investor/dashboard`, `/investor/profile/new`, `/investor/profile`, `/projects`, `/projects/[id]` (invest action), `/investor/investments`, `/investor/investments/[id]` (transactions), `/investor/returns`.
- Landowner: `/landowner/dashboard`, `/landowner/profile/new`, `/landowner/profile`, `/landowner/lands`, `/landowner/lands/new`, `/landowner/lands/[id]` (gallery/projects), `/landowner/hiring`, `/reports`.
- Admin: `/admin/dashboard`, `/admin/users`, `/admin/users/[id]`, `/admin/users/new`, `/admin/roles`, `/admin/farmers/[id]`, `/admin/projects`, `/admin/investors`, `/admin/investments`, `/admin/transactions`, `/admin/returns`, `/admin/landowners`, `/admin/reports`, `/admin/activity-logs` (business activity), and optionally `/admin/audit-logs` (mutation audit records).

These are frontend suggestions, not existing backend routes. Hide actions the current role cannot call, but still handle `401`, `403`, and validation errors because frontend guards are not authorization.

## 13. Source files to consult when the contract changes

Controllers define methods/routes/roles, DTOs define accepted payloads, and services define business rules and response shape. Main locations are `src/auth`, `src/users`, `src/farmer`, `src/investor-profiles`, `src/investments`, `src/investment-transactions`, `src/investment-returns`, `src/landowner`, `src/reports`, `src/admin-dashboard`, and `src/activity-logs`. Swagger at `/api/docs` is the fastest live contract reference.
