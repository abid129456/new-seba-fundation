import { env } from "../env";
import { isIP } from "node:net";

type RateLimitPolicy = { limit: number; windowMs: number; message?: string };
type RateEntry = { count: number; resetAt: number };

const globalRateStore = globalThis as typeof globalThis & { sebaRateLimits?: Map<string, RateEntry> };
const rateStore = globalRateStore.sebaRateLimits ?? new Map<string, RateEntry>();
if (process.env.NODE_ENV !== "production") globalRateStore.sebaRateLimits = rateStore;

function requestAddress(request: Request): string {
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp && isIP(realIp)) return realIp;
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    // Proxies normally append hops to X-Forwarded-For, leaving the original
    // client at the first position. Ignore malformed entries.
    const clientIp = forwarded.split(",").map((part) => part.trim()).find((part) => isIP(part));
    if (clientIp) return clientIp;
  }
  return "unknown";
}

export function rateLimitResponse(request: Request, name: string, policy: RateLimitPolicy): Response | null {
  const address = requestAddress(request);
  // Local requests often have no socket IP in App Router Request objects.
  // Avoid making every localhost developer share one bucket; production and
  // test environments keep the normal limiter behavior.
  if (process.env.NODE_ENV === "development" && (address === "unknown" || address === "127.0.0.1" || address === "::1" || address === "::ffff:127.0.0.1")) return null;
  pruneRateLimitStore();
  const now = Date.now();
  const key = `${name}:${address}`;
  let entry = rateStore.get(key);
  if (!entry || entry.resetAt <= now) {
    entry = { count: 0, resetAt: now + policy.windowMs };
    rateStore.set(key, entry);
  }
  entry.count += 1;
  if (entry.count <= policy.limit) return null;
  const retryAfter = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
  return Response.json(
    { error: policy.message ?? "Too many attempts. Please wait and try again.", code: "RATE_LIMITED" },
    { status: 429, headers: { "Retry-After": String(retryAfter) } },
  );
}

export function sameOriginFailure(request: Request): Response | null {
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite === "cross-site") {
    return Response.json({ error: "Cross-site request rejected", code: "CSRF_REJECTED" }, { status: 403 });
  }
  const origin = request.headers.get("origin");
  if (!origin) return null;
  if (origin !== new URL(env.NEXT_PUBLIC_APP_URL).origin) {
    return Response.json({ error: "Cross-origin request rejected", code: "CSRF_REJECTED" }, { status: 403 });
  }
  return null;
}

export function pruneRateLimitStore(): void {
  if (rateStore.size < 5000) return;
  const now = Date.now();
  for (const [key, entry] of rateStore) if (entry.resetAt <= now) rateStore.delete(key);
}
