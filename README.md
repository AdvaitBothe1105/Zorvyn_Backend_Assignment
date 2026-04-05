# Zorvyn Finance Backend

This project is a finance backend built with Next.js Route Handlers, Prisma, SQLite, Zod, and cookie-based session auth.

## Overview

The backend provides:

- User creation, role assignment, and active/inactive status.
- Authenticated login, logout, and current-user lookup.
- Financial record CRUD with filtering and soft delete.
- Dashboard summaries for income, expense, net balance, category totals, monthly trend, and recent activity.
- Role-based access control for viewer, analyst, and admin users.
- Audit logging for record mutations.

## API Documentation

The full API reference is in [docs/API_REFERENCE.md](docs/API_REFERENCE.md).

It includes:

- Authentication flow.
- Every API endpoint.
- Request and response shapes.
- Status codes and error format.
- Deployment notes.

## Seed users

After seeding, these demo accounts are available:

- `admin@zorvyn.local` / `Admin123!`
- `analyst@zorvyn.local` / `Analyst123!`
- `viewer@zorvyn.local` / `Viewer123!`

## Local Setup

1. Install dependencies:

```bash
npm install
```

2. Generate the Prisma client:

```bash
npm run prisma:generate
```

3. Push the schema to the SQLite database:

```bash
npm run db:push
```

4. Seed demo data:

```bash
npm run db:seed
```

5. Start the app:

```bash
npm run dev
```

## Environment

The project uses a local SQLite database and a session secret defined in `.env`.

- `DATABASE_URL="file:./dev.db"`
- `AUTH_SECRET="replace-with-a-long-random-string-for-local-development"`

## Final Deployment Checklist

1. Set production environment variables.

```bash
DATABASE_URL="file:./dev.db"
AUTH_SECRET="replace-with-a-long-random-string"
NODE_ENV="production"
```

2. Generate the Prisma client.

```bash
npm run prisma:generate
```

3. Apply the schema to the database.

```bash
npm run db:push
```

4. Seed only if you want demo users and sample records.

```bash
npm run db:seed
```

5. Run the production build.

```bash
npm run build
```

6. Start the production server.

```bash
npm run start
```

## Backend Notes

- Viewer accounts can access summaries for their own data.
- Analysts can read records and summaries.
- Admins can manage users and create, update, or delete records.
- Deletions are soft deletes so audit history remains intact.
- Prisma logs queries in development, so terminal output will include database activity during local runs.