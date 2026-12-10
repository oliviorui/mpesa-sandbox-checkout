import { NextRequest, NextResponse } from "next/server";
import {
  Mpesa,
  MpesaError,
} from "@oliviorui/mpesa-node-sdk";

import {
  createStoredSession,
  getStoredSession,
} from "../../../src/lib/redis-sessions";

import {
  saveMockTransaction,
} from "../../../src/lib/redis-transactions";

import {
  demoEnabled,
  validRequestOrigin,
  consumeDemoBudget,
} from "../../../src/lib/demo-access";

import {
  SESSION_COOKIE,
} from "../../../src/lib/demo-sessions";

export async function POST(request: NextRequest) {
  if (!demoEnabled()) {
    return NextResponse.json(
      { error: "Demo unavailable" },
      { status: 404 }
    );
  }

  if (!validRequestOrigin(request)) {
    return NextResponse.json(
      { error: "Invalid request origin" },
      { status: 403 }
    );
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body" },
      { status: 400 }
    );
  }

  if (
    typeof body !== "object" ||
    body === null ||
    Array.isArray(body)
  ) {
    return NextResponse.json(
      { error: "Invalid payment request" },
      { status: 400 }
    );
  }

  const data = body as Record<string, unknown>;
  const { phone, amount, reference } = data;

  if (
    typeof phone !== "string" ||
    typeof amount !== "number" ||
    (reference !== undefined &&
      typeof reference !== "string")
  ) {
    return NextResponse.json(
      { error: "Invalid payment fields" },
      { status: 400 }
    );
  }

  try {
    // SDK remains responsible for validating and
    // generating the simulated payment.
    const mpesa = new Mpesa({
      apiKey: "local-mock-only",
      environment: "sandbox",
    });

    const payment = await mpesa.mockPayment({
      phone,
      amount,
      ...(reference === undefined ? {} : { reference }),
    });

    if (!(await consumeDemoBudget())) {
      return NextResponse.json(
        {
          success: false,
          error: "Demo capacity reached",
          code: "DEMO_LIMIT_REACHED",
        },
        { status: 429 }
      );
    }

    const existingId =
      request.cookies.get(SESSION_COOKIE)?.value;

    let session = await getStoredSession(existingId);
    let newSession = false;

    if (!session) {
      session = await createStoredSession();
      newSession = true;
    }

    const saved = await saveMockTransaction(
      session.id,
      payment
    );

    if (!saved.success) {
      return NextResponse.json(
        {
          success: false,
          error:
            saved.reason === "SESSION_LIMIT_REACHED"
              ? "Session transaction limit reached"
              : "Duplicate transaction",
          code: saved.reason,
        },
        {
          status:
            saved.reason === "SESSION_LIMIT_REACHED"
              ? 429
              : 409,
        }
      );
    }

    const response = NextResponse.json(
      {
        success: true,
        mode: "mock",
        payment,
      },
      { status: 201 }
    );

    if (newSession) {
      response.cookies.set(
        SESSION_COOKIE,
        session.id,
        {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          sameSite: "lax",
          path: "/",
          maxAge: 3600,
        }
      );
    }

    response.headers.set("Cache-Control", "no-store");

    return response;
  } catch (error) {
    if (error instanceof MpesaError) {
      return NextResponse.json(
        {
          success: false,
          error: error.message,
          code: error.code,
        },
        { status: 400 }
      );
    }

    console.error("Demo checkout error:", error);

    return NextResponse.json(
      { error: "Demo service temporarily unavailable" },
      { status: 503 }
    );
  }
}
