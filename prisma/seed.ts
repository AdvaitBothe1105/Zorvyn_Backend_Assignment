import { PrismaClient, RecordType, UserRole, UserStatus } from "@prisma/client";
import { hashPassword } from "@/lib/auth";

const prisma = new PrismaClient();

async function main() {
  await prisma.auditLog.deleteMany();
  await prisma.session.deleteMany();
  await prisma.financialRecord.deleteMany();
  await prisma.user.deleteMany();

  const adminPassword = await hashPassword("Admin123!");
  const analystPassword = await hashPassword("Analyst123!");
  const viewerPassword = await hashPassword("Viewer123!");

  const admin = await prisma.user.create({
    data: {
      email: "admin@zorvyn.local",
      fullName: "Finance Admin",
      passwordHash: adminPassword,
      role: UserRole.admin,
      status: UserStatus.active,
    },
  });

  const analyst = await prisma.user.create({
    data: {
      email: "analyst@zorvyn.local",
      fullName: "Market Analyst",
      passwordHash: analystPassword,
      role: UserRole.analyst,
      status: UserStatus.active,
    },
  });

  const viewer = await prisma.user.create({
    data: {
      email: "viewer@zorvyn.local",
      fullName: "Dashboard Viewer",
      passwordHash: viewerPassword,
      role: UserRole.viewer,
      status: UserStatus.active,
    },
  });

  await prisma.financialRecord.createMany({
    data: [
      {
        userId: admin.id,
        amount: "9600.00",
        type: RecordType.income,
        category: "Revenue",
        date: new Date("2025-11-05T00:00:00.000Z"),
        notes: "Retainer contracts",
        createdById: admin.id,
        updatedById: admin.id,
      },
      {
        userId: admin.id,
        amount: "2400.00",
        type: RecordType.expense,
        category: "Operations",
        date: new Date("2025-11-12T00:00:00.000Z"),
        notes: "Vendor operations",
        createdById: admin.id,
        updatedById: admin.id,
      },
      {
        userId: analyst.id,
        amount: "1400.00",
        type: RecordType.expense,
        category: "Travel",
        date: new Date("2025-11-18T00:00:00.000Z"),
        notes: "Client site travel",
        createdById: admin.id,
        updatedById: admin.id,
      },
      {
        userId: analyst.id,
        amount: "10400.00",
        type: RecordType.income,
        category: "Revenue",
        date: new Date("2025-12-07T00:00:00.000Z"),
        notes: "Quarterly project billing",
        createdById: admin.id,
        updatedById: admin.id,
      },
      {
        userId: admin.id,
        amount: "1800.00",
        type: RecordType.expense,
        category: "Utilities",
        date: new Date("2025-12-10T00:00:00.000Z"),
        notes: "Cloud credits and infra",
        createdById: admin.id,
        updatedById: admin.id,
      },
      {
        userId: viewer.id,
        amount: "2200.00",
        type: RecordType.expense,
        category: "Software",
        date: new Date("2025-12-19T00:00:00.000Z"),
        notes: "Annual SaaS renewals",
        createdById: admin.id,
        updatedById: admin.id,
      },
      {
        userId: admin.id,
        amount: "11100.00",
        type: RecordType.income,
        category: "Revenue",
        date: new Date("2026-01-08T00:00:00.000Z"),
        notes: "January pipeline closes",
        createdById: admin.id,
        updatedById: admin.id,
      },
      {
        userId: analyst.id,
        amount: "2600.00",
        type: RecordType.expense,
        category: "Marketing",
        date: new Date("2026-01-12T00:00:00.000Z"),
        notes: "Campaign spend",
        createdById: admin.id,
        updatedById: admin.id,
      },
      {
        userId: admin.id,
        amount: "3900.00",
        type: RecordType.expense,
        category: "Payroll",
        date: new Date("2026-01-23T00:00:00.000Z"),
        notes: "Contractor payouts",
        createdById: admin.id,
        updatedById: admin.id,
      },
      {
        userId: analyst.id,
        amount: "9800.00",
        type: RecordType.income,
        category: "Revenue",
        date: new Date("2026-02-06T00:00:00.000Z"),
        notes: "Annual support invoicing",
        createdById: admin.id,
        updatedById: admin.id,
      },
      {
        userId: viewer.id,
        amount: "1700.00",
        type: RecordType.expense,
        category: "Operations",
        date: new Date("2026-02-14T00:00:00.000Z"),
        notes: "Office operations",
        createdById: admin.id,
        updatedById: admin.id,
      },
      {
        userId: admin.id,
        amount: "1300.00",
        type: RecordType.expense,
        category: "Travel",
        date: new Date("2026-02-20T00:00:00.000Z"),
        notes: "Partner visit",
        createdById: admin.id,
        updatedById: admin.id,
      },
      {
        userId: admin.id,
        amount: "12500.00",
        type: RecordType.income,
        category: "Revenue",
        date: new Date("2026-03-03T00:00:00.000Z"),
        notes: "March consulting income",
        createdById: admin.id,
        updatedById: admin.id,
      },
      {
        userId: admin.id,
        amount: "4200.00",
        type: RecordType.expense,
        category: "Operations",
        date: new Date("2026-03-08T00:00:00.000Z"),
        notes: "Cloud infrastructure and tooling",
        createdById: admin.id,
        updatedById: admin.id,
      },
      {
        userId: analyst.id,
        amount: "8700.00",
        type: RecordType.income,
        category: "Revenue",
        date: new Date("2026-03-12T00:00:00.000Z"),
        notes: "Project milestone payment",
        createdById: admin.id,
        updatedById: admin.id,
      },
      {
        userId: viewer.id,
        amount: "960.00",
        type: RecordType.expense,
        category: "Travel",
        date: new Date("2026-03-15T00:00:00.000Z"),
        notes: "Client visit transport",
        createdById: admin.id,
        updatedById: admin.id,
      },
      {
        userId: analyst.id,
        amount: "3200.00",
        type: RecordType.expense,
        category: "Marketing",
        date: new Date("2026-03-18T00:00:00.000Z"),
        notes: "Event activation",
        createdById: admin.id,
        updatedById: admin.id,
      },
      {
        userId: admin.id,
        amount: "6200.00",
        type: RecordType.expense,
        category: "Payroll",
        date: new Date("2026-03-24T00:00:00.000Z"),
        notes: "Bonus cycle",
        createdById: admin.id,
        updatedById: admin.id,
      },
      {
        userId: admin.id,
        amount: "9400.00",
        type: RecordType.income,
        category: "Revenue",
        date: new Date("2026-04-02T00:00:00.000Z"),
        notes: "April retainers",
        createdById: admin.id,
        updatedById: admin.id,
      },
      {
        userId: viewer.id,
        amount: "2100.00",
        type: RecordType.expense,
        category: "Software",
        date: new Date("2026-04-03T00:00:00.000Z"),
        notes: "Tooling subscriptions",
        createdById: admin.id,
        updatedById: admin.id,
      },
    ],
  });

  await prisma.auditLog.create({
    data: {
      action: "seed.completed",
      resourceType: "system",
      metadata: { seededUsers: [admin.email, analyst.email, viewer.email] },
      actorUserId: admin.id,
    },
  });
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
