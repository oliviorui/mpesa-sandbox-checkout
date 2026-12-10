import { NextRequest, connection } from "next/server";

import {
  getStoredSession,
} from "../../../../src/lib/redis-sessions";

import {
  listStoredTransactions,
} from "../../../../src/lib/redis-transactions";

import {
  demoEnabled,
} from "../../../../src/lib/demo-access";

import {
  SESSION_COOKIE,
} from "../../../../src/lib/demo-sessions";

export async function GET(request: NextRequest) {
  await connection();

  if (!demoEnabled()) {
    return Response.json(
      { error: "Demo unavailable" },
      { status: 404 }
    );
  }

  try {
    const sessionId =
      request.cookies.get(SESSION_COOKIE)?.value;

    const session = await getStoredSession(sessionId);

    const transactions = session
      ? await listStoredTransactions(session.id)
      : [];

    return Response.json(
      {
        success: true,
        mode: "mock",
        count: transactions.length,
        transactions,
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    console.error("History lookup error:", error);

    return Response.json(
      { error: "Demo service temporarily unavailable" },
      { status: 503 }
    );
  }
}
