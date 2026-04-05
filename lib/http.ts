import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { ApiError, isApiError } from "@/lib/errors";

export function jsonSuccess<T>(data: T, status = 200) {
  return NextResponse.json({ data }, { status });
}

/**
 * Formats Zod validation errors into a user-friendly structure.
 * Returns an object mapping field names to error messages.
 */
function formatValidationErrors(zodError: ZodError) {
  const errors: Record<string, string[]> = {};

  zodError.issues.forEach((issue) => {
    const path = issue.path.length > 0 ? issue.path.join(".") : "root";
    const message = issue.message;

    if (!errors[path]) {
      errors[path] = [];
    }
    errors[path].push(message);
  });

  return errors;
}

export function jsonError(error: unknown) {
  // Handle Zod validation errors
  if (error instanceof ZodError) {
    return NextResponse.json(
      {
        error: {
          code: "validation_error",
          message: "Request validation failed. Please check the errors.",
          details: formatValidationErrors(error),
        },
      },
      { status: 400 },
    );
  }

  // Handle custom API errors
  if (isApiError(error)) {
    return NextResponse.json(
      {
        error: {
          code: error.code,
          message: error.message,
          details: error.details ?? null,
        },
      },
      { status: error.status },
    );
  }

  // Handle generic errors
  const message = error instanceof Error ? error.message : "An unexpected error occurred.";
  return NextResponse.json(
    {
      error: {
        code: "internal_error",
        message,
      },
    },
    { status: 500 },
  );
}

export function assertMethod(method: string, allowed: string[]) {
  if (!allowed.includes(method)) {
    throw new ApiError(
      405,
      `Method ${method} is not allowed for this resource. Allowed methods: ${allowed.join(", ")}.`,
      "method_not_allowed",
    );
  }
}

export async function readJsonBody<T>(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as T | null;
    if (!body || typeof body !== "object") {
      throw new ApiError(
        400,
        "Request body must be valid JSON and non-empty.",
        "invalid_json",
      );
    }
    return body;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    throw new ApiError(400, "Failed to parse request body. Ensure it is valid JSON.", "parse_error");
  }
}
