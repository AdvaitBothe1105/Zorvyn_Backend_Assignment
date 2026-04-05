import { cookies } from "next/headers";
import {
  createHmac,
  createHash,
  randomBytes,
  pbkdf2Sync,
  timingSafeEqual,
} from "crypto";
import { UserRole, UserStatus } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { ApiError } from "@/lib/errors";

export const AUTH_COOKIE_NAME = "zorvyn_session";
const SESSION_DAYS = 7;
const HASH_ITERATIONS = 210_000;
const HASH_LENGTH = 32;

export type SessionUser = {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  status: UserStatus;
};

export type AuthContext = {
  user: SessionUser;
  sessionId: string;
};

function getAuthSecret() {
  return process.env.AUTH_SECRET ?? "development-only-secret";
}

export function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function createSessionToken(userId: string) {
  const rawToken = randomBytes(32).toString("hex");
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);

  const session = await prisma.session.create({
    data: {
      tokenHash,
      userId,
      expiresAt,
    },
  });

  return {
    rawToken,
    session,
  };
}

export async function setSessionCookie(rawToken: string) {
  const cookieStore = await cookies();
  cookieStore.set({
    name: AUTH_COOKIE_NAME,
    value: rawToken,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.set({
    name: AUTH_COOKIE_NAME,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function hashPassword(password: string, secret = getAuthSecret()) {
  const salt = randomBytes(16).toString("hex");
  const derived = pbkdf2Sync(password, `${secret}:${salt}`, HASH_ITERATIONS, HASH_LENGTH, "sha512").toString("hex");
  return [`pbkdf2`, HASH_ITERATIONS, salt, derived].join("$");
}

export async function verifyPassword(password: string, stored: string, secret = getAuthSecret()) {
  const [scheme, iterations, salt, expected] = stored.split("$");
  if (scheme !== "pbkdf2" || !iterations || !salt || !expected) {
    return false;
  }

  const derived = pbkdf2Sync(password, `${secret}:${salt}`, Number(iterations), expected.length / 2, "sha512").toString("hex");
  const expectedBuffer = Buffer.from(expected, "hex");
  const derivedBuffer = Buffer.from(derived, "hex");

  if (expectedBuffer.length !== derivedBuffer.length) {
    return false;
  }

  return timingSafeEqual(expectedBuffer, derivedBuffer);
}

export async function getSessionUserFromCookie() {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(AUTH_COOKIE_NAME)?.value;

  if (!rawToken) {
    return null;
  }

  const tokenHash = hashToken(rawToken);
  const session = await prisma.session.findFirst({
    where: {
      tokenHash,
      revokedAt: null,
      expiresAt: { gt: new Date() },
    },
    include: {
      user: true,
    },
  });

  if (!session || session.user.status !== UserStatus.active) {
    return null;
  }

  const user: SessionUser = {
    id: session.user.id,
    email: session.user.email,
    fullName: session.user.fullName,
    role: session.user.role,
    status: session.user.status,
  };

  return { user, sessionId: session.id } satisfies AuthContext;
}

export async function requireAuth() {
  const auth = await getSessionUserFromCookie();
  if (!auth) {
    throw new ApiError(401, "You must be signed in.", "unauthorized");
  }

  return auth;
}

export async function revokeCurrentSession() {
  const auth = await getSessionUserFromCookie();
  if (!auth) {
    return;
  }

  await prisma.session.updateMany({
    where: { id: auth.sessionId },
    data: { revokedAt: new Date() },
  });
}

export function signPayload(payload: object) {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = createHmac("sha256", getAuthSecret()).update(body).digest("base64url");
  return `${body}.${signature}`;
}

export function verifySignedPayload(token: string) {
  const [body, signature] = token.split(".");
  if (!body || !signature) {
    return null;
  }

  const expected = createHmac("sha256", getAuthSecret()).update(body).digest("base64url");
  const expectedBuffer = Buffer.from(expected);
  const signatureBuffer = Buffer.from(signature);

  if (expectedBuffer.length !== signatureBuffer.length) {
    return null;
  }

  if (!timingSafeEqual(expectedBuffer, signatureBuffer)) {
    return null;
  }

  try {
    return JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as Record<string, unknown>;
  } catch {
    return null;
  }
}
