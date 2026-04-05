# Backend Authorization & Input Validation Guide

## Overview

This document describes the authorization, input validation, and error handling system implemented in the Zorvyn backend.

## Table of Contents

1. [Role-Based Access Control (RBAC)](#role-based-access-control)
2. [Middleware Protection](#middleware-protection)
3. [Input Validation](#input-validation)
4. [Error Handling](#error-handling)
5. [Authorization Levels](#authorization-levels)
6. [Implementation Examples](#implementation-examples)

---

## Role-Based Access Control

The backend implements a three-tier role system with hierarchical permissions:

### User Roles

| Role | Description | Permissions |
|------|-------------|-------------|
| **Viewer** | Can view dashboard summaries | Read-only access to their own data |
| **Analyst** | Can inspect records and access insights | Read access to all records and summaries |
| **Admin** | Can manage users, records, and summaries | Full management access |

### Role Hierarchy

```
Viewer (least privilege)
  ↓
Analyst
  ↓
Admin (most privilege)
```

---

## Middleware Protection

### Using the `withAuth` Middleware

The `withAuth` middleware function provides a centralized way to protect API routes. It handles:
- Authentication verification
- Role-based authorization
- Active user status checking
- Error handling

#### Basic Usage

```typescript
import { withAuth, rolePresets } from "@/lib/middleware";
import { NextResponse } from "next/server";

export const GET = withAuth(rolePresets.adminOnly, async ({ auth, request }) => {
  // Your handler code
  return NextResponse.json({ data: ... });
});
```

#### Preset Role Sets

```typescript
rolePresets.viewerOnly        // Viewer, Analyst, Admin
rolePresets.analystMinimum    // Analyst, Admin
rolePresets.adminOnly         // Admin only
rolePresets.authenticated     // Any authenticated user (null)
```

#### No Role Requirement

```typescript
export const GET = withAuth(null, async ({ auth, request }) => {
  // Requires authentication but no specific role
});
```

#### Custom Role Sets

```typescript
export const POST = withAuth(
  [UserRole.analyst, UserRole.admin],
  async ({ auth, request }) => {
    // Handler code
  }
);
```

### Accessing Auth Context

Inside a middleware handler, `auth` provides:

```typescript
{
  user: {
    id: string;              // UUID
    email: string;           // Normalized (lowercase)
    fullName: string;
    role: UserRole;          // viewer | analyst | admin
    status: UserStatus;      // active | inactive | suspended
  },
  sessionId: string;         // Current session ID
}
```

### Method Validation

```typescript
import { assertMethod } from "@/lib/middleware";

export const POST = withAuth(rolePresets.adminOnly, async ({ auth, request }) => {
  assertMethod(request, ["POST"]);  // Throws 405 if method doesn't match
  // ...
});
```

### Ownership-Based Authorization

For resource-specific access control:

```typescript
import { requireOwnerOrAdmin } from "@/lib/middleware";

export const PATCH = withAuth(rolePresets.analystMinimum, async ({ auth, request }) => {
  const record = await getRecord(recordId);
  
  // User can modify if they're the owner OR an admin
  requireOwnerOrAdmin(record.userId, auth.user.id, auth.user.role);
  // ...
});
```

---

## Input Validation

All input is validated using Zod schemas with detailed error messages.

### Validation Schemas

Defined in `/lib/validation.ts`:

#### Authentication
- `loginSchema` - Email and password validation

#### User Management
- `userCreateSchema` - New user creation with role and status
- `userUpdateSchema` - User profile updates

#### Financial Records
- `recordCreateSchema` - New financial record creation
- `recordUpdateSchema` - Record updates (all fields optional)
- `recordListQuerySchema` - Query parameters for listing records

#### Dashboard
- `summaryQuerySchema` - Query parameters for summaries

### Validation Features

Each schema includes:
- Type validation
- Min/max length constraints
- Format validation (emails, dates, UUIDs)
- Custom refinements (e.g., dates not in future)
- Meaningful error messages per field

### Example: recordCreateSchema

```typescript
{
  userId?: string           // Optional UUID of record owner
  amount: number            // Positive, <= 999,999,999.99
  type: RecordType          // "income" | "expense"
  category: string          // 1-120 characters
  date: string              // Valid ISO 8601, not in future
  notes?: string            // Max 500 characters
}
```

### Using Schemas

```typescript
import { recordCreateSchema } from "@/lib/validation";

export const POST = withAuth(rolePresets.adminOnly, async ({ auth, request }) => {
  // Parse and validate input (throws ZodError if invalid)
  const body = recordCreateSchema.parse(await readJsonBody(request));
  
  // body is now type-safe and validated
  const record = await createRecord(body);
});
```

---

## Error Handling

### HTTP Status Codes

| Status | Meaning | Example |
|--------|---------|---------|
| **201** | Created | Record successfully created |
| **400** | Bad Request | Invalid input, validation failed |
| **401** | Unauthorized | Not signed in |
| **403** | Forbidden | Insufficient permissions |
| **404** | Not Found | Resource doesn't exist |
| **405** | Method Not Allowed | Wrong HTTP method |
| **409** | Conflict | Resource already exists (duplicate email) |
| **500** | Server Error | Unexpected error |

### Error Response Format

All errors follow a consistent format:

```json
{
  "error": {
    "code": "error_code",              // Machine-readable code
    "message": "Human-readable message", // User-friendly message
    "details": null                     // Additional context (optional)
  }
}
```

### Validation Error Example

```json
{
  "error": {
    "code": "validation_error",
    "message": "Request validation failed. Please check the errors.",
    "details": {
      "amount": ["Amount must be greater than zero"],
      "date": ["Date cannot be in the future"],
      "category": ["Category cannot be only whitespace"]
    }
  }
}
```

### Authentication Error Example

```json
{
  "error": {
    "code": "unauthorized",
    "message": "You must be signed in to access this resource.",
    "details": null
  }
}
```

### Authorization Error Example

```json
{
  "error": {
    "code": "forbidden",
    "message": "You do not have permission to perform this action.",
    "details": null
  }
}
```

### Not Found Error Example

```json
{
  "error": {
    "code": "user_not_found",
    "message": "Cannot create record: user with ID \"12345\" not found.",
    "details": {
      "userId": "12345"
    }
  }
}
```

### Creating Custom Errors

```typescript
import { ApiError } from "@/lib/errors";

throw new ApiError(
  404,
  "The resource you requested was not found.",
  "resource_not_found",
  { resourceId: "abc123" }  // Optional details
);
```

---

## Authorization Levels

### Endpoint: GET /api/financial/records (List Records)

**Required Role:** Analyst or Admin

**Viewer Behavior:**
- Cannot access this endpoint → 403 Forbidden

**Analyst Behavior:**
- Can list all records in the system
- Can filter by type, category, date range
- Cannot see deleted records unless explicitly requested (admin-only)

**Admin Behavior:**
- Can list all records
- Can filter by type, category, date range
- Can see deleted records if requested

**Response:**
```json
{
  "data": {
    "items": [...],
    "pagination": {
      "page": 1,
      "pageSize": 20,
      "total": 42,
      "pages": 3
    }
  }
}
```

### Endpoint: POST /api/financial/records (Create Record)

**Required Role:** Admin only

**Viewer/Analyst Behavior:**
- Cannot access → 403 Forbidden

**Admin Behavior:**
- Can create records
- Can optionally specify userId (create for any user)
- If userId not specified, creates record for themselves

**Request:**
```json
{
  "userId": "optional-user-id",
  "amount": 100.50,
  "type": "expense",
  "category": "Software",
  "date": "2026-04-04",
  "notes": "Optional notes"
}
```

**Validation:**
- Amount must be positive
- Date cannot be in the future
- Specified user must exist (if provided)

**Response:** 201 Created
```json
{
  "data": {
    "record": {
      "id": "uuid",
      "userId": "uuid",
      "amount": 100.50,
      "type": "expense",
      "category": "Software",
      "date": "2026-04-04T00:00:00Z",
      "notes": "Optional notes",
      "createdAt": "2026-04-04T12:34:56Z",
      "updatedAt": "2026-04-04T12:34:56Z",
      "createdById": "uuid",
      "updatedById": "uuid"
    }
  }
}
```

### Endpoint: GET /api/financial/summaries (Get Summary)

**Required Role:** Any authenticated user (Viewer+)

**Behavior:**
- Viewers see only their own summary
- Analysts see all summaries
- Admins see all summaries

**Query Parameters:**
- `from`: ISO 8601 date (optional)
- `to`: ISO 8601 date (optional)

**Response:**
```json
{
  "data": {
    "summary": {
      "totalIncome": 50000,
      "totalExpense": 15000,
      "netMovement": 35000,
      "monthlyTrends": [...],
      "categoryTotals": [...],
      "recentActivity": [...]
    }
  }
}
```

### Endpoint: GET /api/users (List Users)

**Required Role:** Admin only

**Viewer/Analyst Behavior:**
- Cannot access → 403 Forbidden

**Admin Behavior:**
- Can list all users
- Cannot see password hashes (sensitive data excluded)

**Response:**
```json
{
  "data": {
    "items": [...]
  }
}
```

### Endpoint: POST /api/users (Create User)

**Required Role:** Admin only

**Validation:**
- Email must be unique
- Password must be ≥ 8 characters
- Role must be valid (viewer, analyst, admin)
- Status must be valid (active, inactive, suspended)

**Response:** 201 Created

### Endpoint: GET /api/auth/me (Get Current User)

**Required Role:** Any authenticated user

**Returns:**
```json
{
  "data": {
    "user": {
      "id": "uuid",
      "email": "user@example.com",
      "fullName": "John Doe",
      "role": "analyst",
      "status": "active"
    }
  }
}
```

### Endpoint: POST /api/auth/login (Login)

**No authentication required**

**Validation:**
- Email must be valid format
- Password must be ≥ 8 characters

**Success:** 200 OK + session cookie
```json
{
  "data": {
    "user": {...},
    "session": {
      "id": "uuid",
      "expiresAt": "2026-04-11T12:34:56Z"
    }
  }
}
```

**Failure:** 401 Unauthorized
```json
{
  "error": {
    "code": "invalid_credentials",
    "message": "Invalid email or password.",
    "details": null
  }
}
```

### Endpoint: POST /api/auth/logout (Logout)

**Required Role:** Any authenticated user

**Response:** 200 OK
```json
{
  "data": {
    "loggedOut": true
  }
}
```

---

## Implementation Examples

### Example 1: Simple Protected GET Route

```typescript
import { NextRequest, NextResponse } from "next/server";
import { withAuth, rolePresets, assertMethod } from "@/lib/middleware";
import { jsonSuccess } from "@/lib/http";

export const GET = withAuth(rolePresets.viewerOnly, async ({ auth, request }) => {
  assertMethod(request, ["GET"]);
  
  // auth.user is authenticated and has viewer+ role
  const summaries = await getSummaries(auth.user.id, auth.user.role);
  
  return jsonSuccess({ summaries });
});
```

### Example 2: POST Route with Validation

```typescript
import { withAuth, rolePresets, assertMethod } from "@/lib/middleware";
import { jsonSuccess, readJsonBody } from "@/lib/http";
import { userCreateSchema } from "@/lib/validation";

export const POST = withAuth(rolePresets.adminOnly, async ({ auth, request }) => {
  assertMethod(request, ["POST"]);
  
  // Validates and parses input - throws if invalid
  const body = userCreateSchema.parse(await readJsonBody(request));
  
  // body is now type-safe and validated
  const user = await createUser(body);
  
  return jsonSuccess({ user }, 201);
});
```

### Example 3: Ownership-Based Access

```typescript
import { withAuth, requireOwnerOrAdmin, assertMethod } from "@/lib/middleware";
import { ApiError } from "@/lib/errors";

export const PATCH = withAuth(rolePresets.analystMinimum, async ({ auth, request }) => {
  assertMethod(request, ["PATCH"]);
  
  const { recordId } = getParams(request);
  const record = await getRecord(recordId);
  
  if (!record) {
    throw new ApiError(404, "Record not found.", "record_not_found");
  }
  
  // User must be owner or admin
  requireOwnerOrAdmin(record.userId, auth.user.id, auth.user.role);
  
  // Proceed with update
  return jsonSuccess({ record: updatedRecord });
});
```

### Example 4: Detailed Error Handling

```typescript
import { Prisma } from "@prisma/client";
import { withAuth, rolePresets } from "@/lib/middleware";
import { jsonError, readJsonBody } from "@/lib/http";
import { ApiError } from "@/lib/errors";

export const POST = withAuth(rolePresets.adminOnly, async ({ auth, request }) => {
  try {
    const body = userCreateSchema.parse(await readJsonBody(request));
    
    const user = await createUser(body);
    return jsonSuccess({ user }, 201);
  } catch (error) {
    // Handle unique constraint violations
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002") {
        return jsonError(
          new ApiError(
            409,
            "A user with that email already exists.",
            "user_exists"
          )
        );
      }
    }
    
    // All other errors handled by jsonError
    return jsonError(error);
  }
});
```

---

## Security Considerations

1. **Always use `withAuth`** for protected routes
2. **Validate all input** with appropriate schemas
3. **Check ownership** when accessing user-specific resources
4. **Use meaningful error codes** for client-side handling
5. **Log sensitive operations** to audit trail
6. **Never expose sensitive data** (passwords, tokens) in responses
7. **Use HTTP status codes correctly** for proper client interpretation
8. **Handle async operations safely** with proper error boundaries

---

## Testing Authorization

### Local Testing

1. Create users with different roles
2. Test each endpoint with each role
3. Verify proper error responses
4. Check status codes

### Example: Testing Create Record

```bash
# As Admin (should succeed)
curl -X POST http://localhost:3000/api/financial/records \
  -H "Content-Type: application/json" \
  -d '{"amount": 100, "type": "expense", "category": "Test", "date": "2026-04-04"}'

# As Analyst (should fail with 403)
curl -X POST http://localhost:3000/api/financial/records \
  -H "Content-Type: application/json" \
  -d '{"amount": 100, "type": "expense", "category": "Test", "date": "2026-04-04"}'

# With invalid data (should fail with 400)
curl -X POST http://localhost:3000/api/financial/records \
  -H "Content-Type: application/json" \
  -d '{"amount": -100, "type": "expense", "category": "Test", "date": "2026-04-04"}'
```

---

## Summary

The backend provides:
- ✅ Centralized authentication/authorization via `withAuth` middleware
- ✅ Three-tier RBAC system (Viewer, Analyst, Admin)
- ✅ Comprehensive input validation with detailed error messages
- ✅ Consistent error response format
- ✅ Proper HTTP status code usage
- ✅ Protection against unauthorized operations
- ✅ Type-safe request/response handling
- ✅ Audit logging for sensitive operations

All routes should follow these patterns for security and consistency.
