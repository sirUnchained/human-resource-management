# Human Resource Management (HRM) API

A RESTful **Human Resource Management** API built with **NestJS 12**, **TypeORM**, and **PostgreSQL**. It provides authentication (JWT + refresh tokens), role- and permission-based access control, and modules for departments, employee attendance, and payroll management.

## ✨ Features

- **Authentication & Authorization**
  - JWT-based auth (access + refresh tokens) with **refresh token rotation**
  - Passwords hashed with `bcrypt`
  - Role-based access control (RBAC): `manager` and `employee`
  - Fine-grained **permission-based** access control (e.g. `department:create`, `payroll:read`)
- **Modules**
  - **Departments** – CRUD management (manager vs. employee views)
  - **Attendance** – check-in / check-out tracking with notes and date filters
  - **Payroll** – payroll records per user & salary period, with automatic total calculation and status tracking
  - **Roles & Permissions** – full management and user-permission granting/revoking
- **Auto-seeding** – creates default roles and permissions on application bootstrap
- **Validation** with `class-validator` / `class-transformer`
- **Logging** with `winston` (console + daily rotating file transport)
- **Swagger** documentation (enabled in development mode)

## 🧱 Tech Stack

| Layer        | Technology                                        |
| ------------ | ------------------------------------------------- |
| Framework    | [NestJS](https://nestjs.com) 12                    |
| Language     | TypeScript 6 (ESM)                                |
| ORM          | TypeORM                                           |
| Database     | PostgreSQL (`pg`)                                 |
| Auth         | `@nestjs/jwt`, `passport-jwt`, `bcrypt`           |
| Validation   | `class-validator`, `class-transformer`            |
| Logging      | `winston`, `nest-winston`, `winston-daily-rotate-file` |
| API Docs     | `@nestjs/swagger`                                 |
| Testing      | Vitest, Supertest                                 |
| Linting      | oxlint, Prettier                                  |

## 📁 Project Structure

```
src/
├── app.module.ts                 # Root module (config, TypeORM, feature modules)
├── main.ts                       # Bootstrap, global guards/pipes/interceptors, Swagger
├── common/
│   ├── decorators/               # @PublicRoute, @RequiredRoles, @AllowedPermissions, @GetUserData
│   ├── guards/                   # JwtAuthGuard, RoleGuard, PermissionGuard
│   ├── interceptors/             # TransformResponseInterceptor (unified response shape)
│   └── ...
├── modules/
│   ├── auth/                     # register, login, refresh, logout
│   ├── departments/              # department management
│   ├── attendance/               # check-in / check-out & history
│   ├── payroll/                  # payroll records management
│   ├── role/                     # role management
│   ├── permission/               # permission & user-permission management
│   ├── contracts/                # (reserved)
│   └── seeder/                   # seeds roles & permissions on bootstrap
└── shared/
    ├── constants/
    ├── enums/                    # UserRolesEnum, PayrollStatusEnum
    └── modules/logger/           # winston config
```

## 🚀 Getting Started

### Prerequisites

- **Node.js** (ESM-compatible, modern version)
- **PostgreSQL** database (see `docker-compose.yaml` for a ready container)

### Environment Variables

Create a `.env` file in the project root. The app reads the following values (via `@nestjs/config`):

| Variable                 | Default     | Description                                  |
| ------------------------ | ----------- | -------------------------------------------- |
| `PORT`                   | `3000`      | App port                                     |
| `HOST`                   | `127.0.0.1` | Bind host                                    |
| `APP_NAME`               | `UNKNOWN`   | Application name used in logs                |
| `DATABASE_HOST`          | –           | PostgreSQL host                              |
| `DATABASE_PORT`          | `5432`      | PostgreSQL port                              |
| `DATABASE_USERNAME`      | –           | PostgreSQL username                          |
| `DATABASE_PASSWORD`      | –           | PostgreSQL password                          |
| `DATABASE_NAME`          | –           | Database name                                |
| `JWT_ACCESS_SECRET`      | –           | Secret for access tokens                     |
| `JWT_ACCESS_EXPIRE`      | –           | Access token expiry (`e.g. 15m`)             |
| `JWT_REFRESH_SECRET`     | –           | Secret for refresh tokens                    |
| `JWT_REFRESH_EXPIRE`     | –           | Refresh token expiry (`e.g. 7d`)             |
| `IS_DEVELOPMENT`         | `false`     | Enables `synchronize`, DB logging & Swagger  |
| `LOG_DIR`                | `logs`      | Log output directory                         |
| `LOG_LEVEL`              | `info`      | Logger threshold                             |

### Install Dependencies

```bash
npm install
```

### Run with Docker (PostgreSQL)

```bash
docker compose up -d
```

### Compile & Run

```bash
# development
$ npm run start

# watch mode
$ npm run start:dev

# production mode
$ npm run start:prod
```

## 🧪 Tests

```bash
# unit tests
$ npm run test

# e2e tests (uses vitest.config.e2e.ts)
$ npm run test:e2e

# test coverage
$ npm run test:cov

# watch mode
$ npm run test:watch
```

## 📚 API Overview

All endpoints are prefixed with **`/api/v1`**. Protected routes require a Bearer token (`Authorization: Bearer <access_token>`). Responses are wrapped uniformly by the global interceptor:

```json
{
  "success": true,
  "data": { },
  "message": "Data retrieved successfully",
  "timestamp": "2025-01-01T00:00:00.000Z"
}
```

> **Swagger** is available at `/swagger` when running in development mode (`IS_DEVELOPMENT=true`).

### 🔐 Auth — `/auth` (public)

| Method | Endpoint          | Description                                                        |
| ------ | ----------------- | ------------------------------------------------------------------ |
| POST   | `/auth/register`  | Create a user. First user becomes `manager` with all permissions; subsequent users become `employee`. |
| POST   | `/auth/login`     | Login with `mobile` + `password`, returns access & refresh tokens. |
| POST   | `/auth/refresh`   | Rotate an active refresh token into a new pair.                    |
| POST   | `/auth/logout/:userId` | Revoke all active refresh tokens for the user.                 |

### 🏢 Departments

> **Manager** (`/api/v1/manager/departments`) — requires `MANAGER` role + permission

| Method | Endpoint                | Permission         | Description            |
| ------ | ----------------------- | ------------------ | ---------------------- |
| POST   | `/manager/departments`  | `department:create` | Create department      |
| GET    | `/manager/departments`  | `department:read`   | List departments       |
| GET    | `/manager/departments/:id` | `department:read` | Get one department     |
| PATCH  | `/manager/departments/:id` | `department:update` | Update department      |
| DELETE | `/manager/departments/:id` | `department:delete` | Delete department      |

> **Employee** (`/api/v1/employee/departments`) — read-only

| Method | Endpoint                  | Permission      | Description        |
| ------ | ------------------------- | --------------- | ------------------ |
| GET    | `/employee/departments`   | `department:read` | List departments   |
| GET    | `/employee/departments/:id` | `department:read` | Get one department |

### 🕐 Attendance — `/employee/attendance`

| Method | Endpoint                     | Permission         | Description                                          |
| ------ | ---------------------------- | ------------------ | ---------------------------------------------------- |
| POST   | `/employee/attendance/check-in` | `attendance:create` | Check in (`j_date` uses `yyyy/mm/dd` format)      |
| POST   | `/employee/attendance/check-out`| `attendance:update` | Check out the open record                            |
| GET    | `/employee/attendance`       | `attendance:read`  | List own attendance (optional `startTime`/`endTime`) |

### 💰 Payroll — `/payrolls` (Manager only)

| Method | Endpoint       | Permission    | Description                                        |
| ------ | -------------- | ------------- | -------------------------------------------------- |
| POST   | `/payrolls`    | `payroll:create` | Create payroll (auto-computes `totalAmount`)    |
| GET    | `/payrolls`    | `payroll:read`   | List payrolls (`?userId=&salaryPeriod=&status=`) |
| GET    | `/payrolls/:id`| `payroll:read`   | Get one payroll                                 |
| PATCH  | `/payrolls/:id`| `payroll:update` | Update payroll (recomputes total)               |
| DELETE | `/payrolls/:id`| `payroll:delete` | Delete payroll                                  |

### 👥 Roles — `/admin/roles` (Manager only)

| Method | Endpoint           | Permission   | Description       |
| ------ | ------------------ | ------------ | ----------------- |
| POST   | `/admin/roles`     | `role:create` | Create role      |
| GET    | `/admin/roles`     | `role:read`   | List roles       |
| GET    | `/admin/roles/:id` | `role:read`   | Get one role     |
| PATCH  | `/admin/roles/:id` | `role:update` | Update role      |
| DELETE | `/admin/roles/:id` | `role:delete` | Delete role      |

### 🔑 Permissions

> Permissions CRUD — `/admin/permissions` (Manager only)

| Method | Endpoint                    | Permission         | Description        |
| ------ | --------------------------- | ------------------ | ------------------ |
| POST   | `/admin/permissions`        | `permission:create` | Create permission |
| GET    | `/admin/permissions`        | `permission:read`   | List permissions  |
| GET    | `/admin/permissions/:id`    | `permission:read`   | Get one permission|
| PATCH  | `/admin/permissions/:id`    | `permission:update` | Update permission |
| DELETE | `/admin/permissions/:id`    | `permission:delete` | Delete permission |

> User permissions — `/admin/users/:userId/permissions` (Manager only)

| Method | Endpoint                                         | Permission         | Description                      |
| ------ | ------------------------------------------------ | ------------------ | -------------------------------- |
| POST   | `/admin/users/:userId/permissions`               | `permission:update` | Grant permissions to a user    |
| GET    | `/admin/users/:userId/permissions`               | `permission:read`   | List a user's permissions      |
| DELETE | `/admin/users/:userId/permissions/:permissionId` | `permission:update` | Revoke one permission from user|

## 🧩 Roles & Permissions

Roles are seeded automatically (`SeederService` runs on app bootstrap):

- `manager`
- `employee`

Permissions follow the `action:resource` convention and are seeded under the following groups:

- **user** – `user:create`, `user:update`, `user:read`, `user:delete`
- **role** – `role:create`, `role:update`, `role:read`, `role:delete`
- **permission** – `permission:create`, `permission:update`, `permission:read`, `permission:delete`
- **department** – `department:create`, `department:update`, `department:read`, `department:delete`
- **attendance** – `attendance:create`, `attendance:update`, `attendance:read`
- **payroll** – `payroll:create`, `payroll:update`, `payroll:read`, `payroll:delete`

**Important:** The **first registered user** automatically becomes the `manager` and receives **all permissions**. All subsequent users are assigned the `employee` role and only get the permissions you provide during registration (or grant later via the admin endpoints).

## 📝 Data Formats

- **Jalali (Shamsi) dates** are used throughout:
  - Attendance `j_date`: `yyyy/mm/dd` (e.g. `1404/09/26`)
  - Payroll `salaryPeriod`: `yyyy/mm` (e.g. `1404/08`)
- **Mobile numbers** must be exactly **11 characters** (e.g. `09123456789`)
- **Email** must be unique; **mobile** must be unique.

## 🛡️ Security

- Access & refresh tokens signed with separate secrets (`JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET`)
- Refresh tokens are stored **hashed** (`bcrypt`) in the database and **rotated** on every use
- Logout revokes all active (non-revoked) refresh tokens for a user
- Global guards apply JWT → role → permission checks in order; routes can be marked public with `@PublicRoute()`

## 📦 Available Scripts

```bash
# build
$ npm run build

# lint
$ npm run lint

# format
$ npm run format

# start / dev / debug / prod
$ npm run start
$ npm run start:dev
$ npm run start:debug
$ npm run start:prod
```

## 🛠️ Linting & Formatting

- **oxlint** — type-aware linting
- **Prettier** — code formatting

```bash
npm run lint
npm run format
```
