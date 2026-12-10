import "server-only";

import { NextRequest } from "next/server";
import { getRedis } from "./redis";

export function demoEnabled(): boolean {
  return (
    process.env.NODE_ENV === "development" ||
    process.env.DEMO_PUBLIC_ENABLED === "true"
  );
}

export function validRequestOrigin(request: NextRequest): boolean {
  const origin = request.headers.get("origin");

  if (!origin) return true;

  return origin === request.nextUrl.origin;
}

// Global budget to control Redis usage on a public demo.
// Maximum 1000 POST attempts per UTC hour across all visitors.
export async function consumeDemoBudget(): Promise<boolean> {
  const hour = Math.floor(Date.now() / 3_600_000);
  const key = `demo:budget:${hour}`;

  const script = `
    local count = tonumber(redis.call("GET", KEYS[1]) or "0")

    if count >= tonumber(ARGV[1]) then
      return 0
    end

    redis.call("INCR", KEYS[1])
    redis.call("EXPIRE", KEYS[1], 3600)

    return 1
  `;

  const result = await getRedis().eval(
    script,
    [key],
    ["1000"]
  );

  return result === 1;
}
