import "server-only";
import { Redis } from "@upstash/redis";

let redis: Redis | null = null;

export function getRedis(): Redis {
  if (
    !process.env.UPSTASH_REDIS_REST_URL ||
    !process.env.UPSTASH_REDIS_REST_TOKEN
  ) {
    throw new Error(
      "Upstash Redis credentials are not configured"
    );
  }

  if (!redis) {
    redis = Redis.fromEnv();
  }

  return redis;
}
