import bcrypt from "bcrypt";
import jwt, { type JwtPayload, type SignOptions } from "jsonwebtoken";
import { env, getJwtSecret } from "../env";

const SALT_ROUNDS = 12;

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS);
}

export async function verifyPassword(password: string, passwordHash: string): Promise<boolean> {
  return bcrypt.compare(password, passwordHash);
}

export function createAccessToken(subject: string, sessionVersion = 0, expiresIn: SignOptions["expiresIn"] = env.JWT_EXPIRES as SignOptions["expiresIn"]): string {
  return jwt.sign({ sv: sessionVersion }, getJwtSecret(), { subject, expiresIn, issuer: "seba-foundation", audience: "seba-foundation-api" });
}

export function verifyAccessToken(token: string): JwtPayload & { sub: string; sv: number } {
  const payload = jwt.verify(token, getJwtSecret(), { issuer: "seba-foundation", audience: "seba-foundation-api" });
  if (typeof payload === "string" || !payload.sub || typeof payload.sv !== "number") throw new Error("Invalid access token");
  return payload as JwtPayload & { sub: string; sv: number };
}
