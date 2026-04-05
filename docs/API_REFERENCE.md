# API Reference

This document describes the backend API for Zorvyn Finance.

## Response Format

Successful responses use:

```json
{
  "data": { ... }
}
```

Errors use:

```json
{
  "error": {
    "code": "string",
    "message": "string",
    "details": {}
  }
}
```

Validation errors include field-level details under `error.details`.

## Authentication

Authentication is cookie-based session auth.

Flow:
1. `POST /api/auth/login` validates credentials.
2. The server creates a session row in Prisma and stores a hashed session token.
3. The raw session token is set in an HttpOnly cookie named `zorvyn_session`.
4. Protected routes read the cookie, verify the session, and load the user.
5. `POST /api/auth/logout` revokes the current session and clears the cookie.

## Roles

The API uses three roles:

- `viewer`: can read summaries for their own data.
- `analyst`: can read financial records and summaries.
- `admin`: can manage users and create/update/delete records.

## Routes Overview

| HTTP Method | Route | Auth | Role(s) | Description |
|---|---|---|---|---|
| **HEALTH** | | | | |
| GET | `/api/health` | No | Public | Health check endpoint |
| **AUTH** | | | | |
| POST | `/api/auth/login` | No | Public | Login with email & password |
| POST | `/api/auth/logout` | Yes | Any | Logout and revoke session |
| GET | `/api/auth/me` | Yes | Any | Get current user |
| **USERS** | | | | |
| GET | `/api/users` | Yes | Admin | List all users |
| POST | `/api/users` | Yes | Admin | Create new user |
| GET | `/api/users/[id]` | Yes | Admin | Get single user |
| PATCH | `/api/users/[id]` | Yes | Admin | Update user (email, name, password, role, status) |
| DELETE | `/api/users/[id]` | Yes | Admin | Soft-deactivate user & revoke sessions |
| GET | `/api/users/roles` | Yes | Admin | Get role metadata |
| **FINANCIAL RECORDS** | | | | |
| GET | `/api/financial/records` | Yes | Analyst, Admin | List records with pagination & filters |
| POST | `/api/financial/records` | Yes | Admin | Create financial record |
| GET | `/api/financial/records/[id]` | Yes | Analyst, Admin | Get single record |
| PATCH | `/api/financial/records/[id]` | Yes | Admin | Update record (amount, type, category, date, notes, userId) |
| DELETE | `/api/financial/records/[id]` | Yes | Admin | Soft-delete record |
| **SUMMARIES** | | | | |
| GET | `/api/financial/summaries` | Yes | Any | Get aggregated summaries (income, expense, balance, trends, categories) |

**Key Notes:**
- **Auth Required**: Routes marked "Yes" check authentication via session cookie.
- **Viewer Access**: Limited to summaries for own data; cannot access records.
- **Analyst Access**: Can read records and summaries; cannot modify.
- **Admin Access**: Full CRUD + user management.
- **Soft Deletes**: DELETE operations set `deletedAt` timestamp, preserving audit history.

## Health

### `GET /api/health`

Public health check.

Response:

```json
{
  "data": {
    "status": "ok",
    "service": "zorvyn-finance-backend",
    "timestamp": "2026-04-05T12:00:00.000Z"
  }
}
```

## Auth

### `POST /api/auth/login`

Public.

Request body:

```json
{
  "email": "admin@zorvyn.local",
  "password": "Admin123!"
}
```

Response includes the user profile and session expiry.

### `POST /api/auth/logout`

Authenticated users only.

Revokes the current session and clears the cookie.

### `GET /api/auth/me`

Authenticated users only.

Returns the current user.

## Users

### `GET /api/users`

Admin only.

Returns all users.

### `POST /api/users`

Admin only.

Creates a user.

Request body:

```json
{
  "email": "new.user@zorvyn.local",
  "fullName": "New User",
  "password": "SecurePass123!",
  "role": "viewer",
  "status": "active"
}
```

### `GET /api/users/[id]`

Admin only.

Returns a single user.

### `PATCH /api/users/[id]`

Admin only.

Supports partial updates for:
- `email`
- `fullName`
- `password`
- `role`
- `status`

### `DELETE /api/users/[id]`

Admin only.

Soft-deactivates the user and revokes their sessions.

### `GET /api/users/roles`

Admin only.

Returns role metadata for the frontend.

## Financial Records

### `GET /api/financial/records`

Authenticated analysts and admins.

Query parameters:
- `page`
- `pageSize`
- `type`
- `category`
- `search`
- `from`
- `to`
- `includeDeleted`

Returns a paginated record list.

### `POST /api/financial/records`

Admin only.

Creates a financial record.

Request body:

```json
{
  "userId": "cuid-or-omit",
  "amount": 1250.5,
  "type": "income",
  "category": "Revenue",
  "date": "2026-04-01",
  "notes": "Optional note"
}
```

Notes:
- `userId` is optional.
- If omitted, the record is attached to the authenticated admin.
- `userId` must be a valid Prisma CUID.

### `GET /api/financial/records/[id]`

Authenticated analysts and admins.

Returns one record.

### `PATCH /api/financial/records/[id]`

Admin only.

Supports partial updates for:
- `amount`
- `type`
- `category`
- `date`
- `notes`
- `userId`

### `DELETE /api/financial/records/[id]`

Admin only.

Soft-deletes the record by setting `deletedAt`.

## Summaries

### `GET /api/financial/summaries`

Authenticated users.

Query parameters:
- `from`
- `to`

Returns:
- `totalIncome`
- `totalExpense`
- `netBalance`
- `recordCount`
- `categoryTotals`
- `monthlyTrends`
- `recentActivity`

## Common Status Codes

- `200`: success
- `201`: created
- `400`: invalid input
- `401`: not authenticated
- `403`: forbidden
- `404`: not found
- `405`: method not allowed
- `409`: duplicate resource
- `500`: unexpected server error

## Example Error Response

```json
{
  "error": {
    "code": "validation_error",
    "message": "Request validation failed. Please check the errors.",
    "details": {
      "email": ["Email must be a valid email address"]
    }
  }
}
```

## Deployment Notes

Before deployment:
1. Set `DATABASE_URL`.
2. Set `AUTH_SECRET` to a long random value.
3. Run Prisma generate and migrate/push.
4. Seed only if you want demo accounts and sample data.
5. Run `npm run build` to verify the app is production-ready.
