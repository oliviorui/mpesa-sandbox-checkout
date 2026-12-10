import { MpesaError } from "@oliviorui/mpesa-node-sdk";
import { mpesa } from "../../../src/lib/mpesa";

export async function POST(request: Request) {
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
    Array.isArray(body)
  ) {
    return Response.json(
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
    return Response.json(
      { error: "Invalid payment fields" },
      { status: 400 }
    );
  }

  try {
    const payment = await mpesa.mockPayment({
      phone,
      amount,
      ...(reference === undefined ? {} : { reference }),
    });

    return Response.json(
      {
        success: true,
        mode: "mock",
        payment,
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof MpesaError) {
      return Response.json(
        {
          success: false,
          error: error.message,
          code: error.code,
        },
        { status: 400 }
      );
    }

    console.error("Unexpected checkout error");

    return Response.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
