# Zorvyn Finance Backend

Zorvyn is a finance management backend and dashboard built with Next.js Route Handlers, Prisma, SQLite, Zod, and cookie-based session authentication.

It is designed to demonstrate:

- authenticated login and logout
- role-based access control for viewer, analyst, and admin users
- financial record CRUD with filtering and soft delete support
- user administration for admins
- dashboard summaries and analytics
- structured validation, error responses, and audit logging

## Screenshots

These screenshots are included in the [public](public) folder and show the main flows of the app.

### Public and auth flow

![Home screen](public/home.png)
![Login screen](public/login.png)

### Dashboard and records

![Admin dashboard](public/admin_dashboard.png)
![Financial records](public/finance_records.png)
![Admin records management](public/admin_records.png)

### User management

![Users section](public/users.png)

## API Documentation

The full API reference is in [docs/API_REFERENCE.md](docs/API_REFERENCE.md).

It includes:

- authentication flow
- every API endpoint
- request and response shapes
- status codes and error format
- deployment notes

## Backend Guide

The authorization and validation design is documented in [AUTHORIZATION_GUIDE.md](AUTHORIZATION_GUIDE.md).

## Seed Users

After seeding, the following demo accounts are available:

- admin@zorvyn.local / Admin123!
- analyst@zorvyn.local / Analyst123!
- viewer@zorvyn.local / Viewer123!

## Local Setup

1. Install dependencies.

```bash
npm install
```

2. Generate the Prisma client.

```bash
npm run prisma:generate
```

3. Push the schema to the SQLite database.

```bash
npm run db:push
```

4. Seed demo data, if you want the sample users and records.

```bash
npm run db:seed
```

5. Start the development server.

```bash
npm run dev
```

## Environment Variables

Create a `.env` file with the following values:

```bash
DATABASE_URL="file:./dev.db"
AUTH_SECRET="replace-with-a-long-random-string-for-local-development"
```

## Build And Run

To verify the project locally before submission or deployment:

```bash
npm run build
npm run start
```

## What The Backend Covers

- User creation, role assignment, and active/inactive status.
- Authenticated login, logout, and current-user lookup.
- Financial record CRUD with filtering and soft delete.
- Dashboard summaries for income, expense, net balance, category totals, monthly trends, and recent activity.
- Role-based access control for viewer, analyst, and admin users.
- Audit logging for record mutations.

## Notes For Reviewers

- Viewer accounts can access summaries for their own data.
- Analysts can read records and summaries.
- Admins can manage users and create, update, or delete records.
- Deletions are soft deletes so audit history remains intact.
- Prisma logs queries in development, so terminal output will include database activity during local runs.
- SQLite is used for local execution and assignment submission; it is not intended as a production-hosted database setup.
