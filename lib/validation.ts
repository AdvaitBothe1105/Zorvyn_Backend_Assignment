import { RecordType, UserRole, UserStatus } from "@prisma/client";
import { z } from "zod";

// ============ Authentication Schemas ============

export const loginSchema = z.object({
  email: z
    .string()
    .min(1, "Email is required")
    .email("Email must be a valid email address")
    .toLowerCase()
    .refine((email) => email.length <= 255, "Email must be less than 255 characters"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128, "Password must be less than 128 characters"),
});

// ============ User Management Schemas ============

export const userCreateSchema = z.object({
  email: z
    .string()
    .min(1, "Email is required")
    .email("Email must be a valid email address")
    .toLowerCase()
    .refine((email) => email.length <= 255, "Email must be less than 255 characters"),
  fullName: z
    .string()
    .min(2, "Full name must be at least 2 characters")
    .max(120, "Full name must be less than 120 characters"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128, "Password must be less than 128 characters"),
  role: z.nativeEnum(UserRole).default(UserRole.viewer),
  status: z.nativeEnum(UserStatus).default(UserStatus.active),
});

export const userUpdateSchema = z
  .object({
    email: z
      .string()
      .email("Email must be a valid email address")
      .toLowerCase()
      .refine((email) => email.length <= 255, "Email must be less than 255 characters")
      .optional(),
    fullName: z
      .string()
      .min(2, "Full name must be at least 2 characters")
      .max(120, "Full name must be less than 120 characters")
      .optional(),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(128, "Password must be less than 128 characters")
      .optional(),
    role: z.nativeEnum(UserRole).optional(),
    status: z.nativeEnum(UserStatus).optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one field must be provided for update.",
  });

// ============ Financial Record Schemas ============

export const recordCreateSchema = z.object({
  userId: z
    .string()
    .min(1, "User ID is required")
    .cuid("User ID must be a valid CUID")
    .optional(),
  amount: z
    .coerce
    .number()
    .positive("Amount must be greater than zero")
    .finite("Amount must be a finite number")
    .max(999_999_999.99, "Amount must be less than 1 billion"),
  type: z.nativeEnum(RecordType),
  category: z
    .string()
    .min(1, "Category is required")
    .max(120, "Category must be less than 120 characters")
    .refine((cat) => cat.trim().length > 0, "Category cannot be only whitespace"),
  date: z
    .string()
    .min(1, "Date is required")
    .refine((value) => !Number.isNaN(Date.parse(value)), {
      message: "Date must be valid ISO 8601 or a parseable date string",
    })
    .refine((value) => {
      const date = new Date(value);
      return date <= new Date(); // Ensure date is not in the future
    }, {
      message: "Date cannot be in the future",
    }),
  notes: z
    .string()
    .max(500, "Notes must be less than 500 characters")
    .optional()
    .nullable(),
});

export const recordUpdateSchema = z
  .object({
    amount: z
      .coerce
      .number()
      .positive("Amount must be greater than zero")
      .finite("Amount must be a finite number")
      .max(999_999_999.99, "Amount must be less than 1 billion")
      .optional(),
    type: z.nativeEnum(RecordType).optional(),
    category: z
      .string()
      .min(1, "Category is required")
      .max(120, "Category must be less than 120 characters")
      .refine((cat) => cat.trim().length > 0, "Category cannot be only whitespace")
      .optional(),
    date: z
      .string()
      .refine((value) => !Number.isNaN(Date.parse(value)), {
        message: "Date must be valid ISO 8601 or a parseable date string",
      })
      .refine((value) => {
        const date = new Date(value);
        return date <= new Date();
      }, {
        message: "Date cannot be in the future",
      })
      .optional(),
    notes: z
      .string()
      .max(500, "Notes must be less than 500 characters")
      .optional()
      .nullable(),
    userId: z
      .string()
      .min(1, "User ID is required")
      .cuid("User ID must be a valid CUID")
      .optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one field must be provided for update.",
  });

export const recordListQuerySchema = z.object({
  page: z
    .coerce
    .number()
    .int("Page must be an integer")
    .min(1, "Page must be at least 1")
    .default(1),
  pageSize: z
    .coerce
    .number()
    .int("Page size must be an integer")
    .min(1, "Page size must be at least 1")
    .max(100, "Page size cannot exceed 100")
    .default(20),
    type: z.nativeEnum(RecordType).optional(),
  category: z
    .string()
    .min(1, "Category filter must not be empty")
    .optional(),
  search: z
    .string()
    .min(1, "Search term must not be empty")
    .optional(),
  from: z
    .string()
    .refine((value) => !Number.isNaN(Date.parse(value)), {
      message: "From date must be valid ISO 8601 or a parseable date string",
    })
    .optional(),
  to: z
    .string()
    .refine((value) => !Number.isNaN(Date.parse(value)), {
      message: "To date must be valid ISO 8601 or a parseable date string",
    })
    .optional(),
  includeDeleted: z
    .union([z.literal("true"), z.literal("false")])
    .default("false"),
});

// ============ Dashboard Summary Schemas ============

export const summaryQuerySchema = z.object({
  from: z
    .string()
    .refine((value) => !Number.isNaN(Date.parse(value)), {
      message: "From date must be valid ISO 8601 or a parseable date string",
    })
    .optional(),
  to: z
    .string()
    .refine((value) => !Number.isNaN(Date.parse(value)), {
      message: "To date must be valid ISO 8601 or a parseable date string",
    })
    .optional(),
});
