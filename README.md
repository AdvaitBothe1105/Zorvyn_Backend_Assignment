# 🚀 Zorvyn Finance Backend

Zorvyn is a **finance management backend + dashboard system** built using modern full-stack tooling. It focuses on **secure authentication**, **role-based access control**, and **structured financial data management**.

Designed as a production-style backend architecture, it demonstrates clean API design, validation, and scalable patterns.

---

## ✨ Tech Stack

* **Framework:** Next.js (Route Handlers)
* **Database ORM:** Prisma
* **Database:** SQLite (dev-focused)
* **Validation:** Zod
* **Authentication:** Cookie-based sessions
* **Language:** TypeScript

---

## 🔐 Core Features

### Authentication & Security

* Secure login/logout flow
* Cookie-based session management
* Role-based access control (RBAC)

### Roles Supported

* **Viewer** → Read-only summaries
* **Analyst** → Read records + analytics
* **Admin** → Full control (users + records)

### Financial System

* Full CRUD operations
* Advanced filtering
* Soft delete (audit-safe)
* Categorized transactions

### Admin Capabilities

* User management (create, activate/deactivate)
* Role assignment
* Record oversight

### Analytics Dashboard

* Income vs Expense breakdown
* Net balance tracking
* Monthly trends
* Category-level aggregation
* Recent activity feed

### Engineering Practices

* Structured validation with Zod
* Consistent API response formats
* Audit logging for all mutations
* Clean separation of concerns

---

## 📸 Screenshots

These screenshots are included in the `public` folder.

### Public and Auth Flow

![Home screen](public/home.png)
![Login screen](public/login.png)

### Dashboard and Records

![Admin dashboard](public/admin_dashboard.png)
![Financial records](public/finance_records.png)
![Admin records management](public/admin_records.png)

### User Management

![Users section](public/users.png)

---

## 📚 Documentation

### API Reference

Detailed API documentation available at:

```
docs/API_REFERENCE.md
```

Includes:

* Authentication flow
* Endpoint definitions
* Request/response schemas
* Error handling
* Deployment notes

---

### Authorization Design

```
AUTHORIZATION_GUIDE.md
```

Covers:

* RBAC logic
* Permission boundaries
* Middleware patterns

---

## 👤 Demo Accounts

After running the seed script:

| Role    | Email                                               | Password    |
| ------- | --------------------------------------------------- | ----------- |
| Admin   | [admin@zorvyn.local](mailto:admin@zorvyn.local)     | Admin123!   |
| Analyst | [analyst@zorvyn.local](mailto:analyst@zorvyn.local) | Analyst123! |
| Viewer  | [viewer@zorvyn.local](mailto:viewer@zorvyn.local)   | Viewer123!  |

---

## ⚙️ Local Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Generate Prisma Client

```bash
npm run prisma:generate
```

### 3. Sync Database Schema

```bash
npm run db:push
```

### 4. Seed Demo Data (optional)

```bash
npm run db:seed
```

### 5. Start Development Server

```bash
npm run dev
```

---

## 🔑 Environment Variables

Create a `.env` file:

```env
DATABASE_URL="file:./dev.db"
AUTH_SECRET="your-secure-random-string"
```

---

## 🏗️ Build & Run (Production Check)

```bash
npm run build
npm run start
```

---

## 🧠 Backend Capabilities Overview

* User lifecycle management (create, activate, deactivate)
* Role-based authorization enforcement
* Secure authentication sessions
* Financial records with filtering + soft deletion
* Aggregated analytics and dashboard summaries
* Audit trail for all critical operations

---

## 📌 Reviewer Notes

* Viewer → Access to own summaries only
* Analyst → Read-only access to all records + analytics
* Admin → Full system control

Additional Notes:

* Soft deletes ensure **auditability**
* Prisma logs queries in development mode
* SQLite is used for **local/demo purposes only**, not production

---

## 💡 Design Philosophy

Zorvyn is structured to reflect:

* Real-world backend architecture
* Scalable RBAC implementation
* Clean API layering
* Maintainable and testable code patterns

---
