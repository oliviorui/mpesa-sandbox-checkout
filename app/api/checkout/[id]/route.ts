import { NextRequest } from "next/server";

import {
  getStoredSession,
} from "../../../../src/lib/redis-sessions";

import {
  getStoredTransaction,
  updateStoredTransaction,
} from "../../../../src/lib/redis-transactions";

import {
  demoEnabled,
  validRequestOrigin,
} from "../../../../src/lib/demo-access";

import {
  SESSION_COOKIE,
} from "../../../../src/lib/demo-sessions";

type RouteContext = {
  params: Promise<{ id: string }>;
};

async function resolveSession(request: NextRequest) {
  const id = request.cookies.get(SESSION_COOKIE)?.value;
  return getStoredSession(id);
}

export async function GET(
  request: NextRequest,
  { params }: RouteContext
) {
  if (!demoEnabled()) {
    return Response.json(
      { error: "Demo unavailable" },
      { status: 404 }
    );
  }

  try {
    const session = await resolveSession(request);

    if (!session) {
      return Response.json(
        { error: "Transaction not found" },
        { status: 404 }
      );
    }

    const { id } = await params;

    const transaction = await getStoredTransaction(
      session.id,
      id
    );

    if (!transaction) {
      return Response.json(
        { error: "Transaction not found" },
        { status: 404 }
      );
    }

    return Response.json(
      { success: true, mode: "mock", transaction },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("Transaction lookup error:", error);

    return Response.json(
      { error: "Demo service temporarily unavailable" },
      { status: 503 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: RouteContext
) {
  if (!demoEnabled()) {
    return Response.json(
      { error: "Demo unavailable" },
      { status: 404 }
    );
  }

  if (!validRequestOrigin(request)) {
    return Response.json(
      { error: "Invalid request origin" },
      { status: 403 }
    );
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return Response.json(
      { error: "Invalid JSON body" },
      { status: 400 }
    );
  }

  if (
    typeof body !== "object" ||
    body === null ||
    Array.isArray(body) ||
    !("status" in body)
  ) {
    return Response.json(
      { error: "Invalid request" },
      { status: 400 }
    );
  }

  const { status } = body;

  if (status !== "success" && status !== "failed") {
    return Response.json(
      { error: "Status must be success or failed" },
      { status: 400 }
    );
  }

  try {
    const session = await resolveSession(request);

    if (!session) {
      return Response.json(
        { error: "Transaction not found" },
        { status: 404 }
      );
    }

    const { id } = await params;

    const result = await updateStoredTransaction(
      session.id,
      id,
      status
    );

    if (!result.success) {
      if (result.reason === "NOT_FOUND") {
        return Response.json(
          { error: "Transaction not found" },
          { status: 404 }
        );
      }

      return Response.json(
        {
          error: "Transaction already finalized",
          code: "ALREADY_FINALIZED",
        },
        { status: 409 }
      );
    }

    return Response.json(
      {
        success: true,
        mode: "mock",
        transaction: result.transaction,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("Transaction update error:", error);

    return Response.json(
      { error: "Demo service temporarily unavailable" },
      { status: 503 }
    );
  }
}
