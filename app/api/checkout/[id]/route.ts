import { MpesaError } from "@oliviorui/mpesa-node-sdk";
import { mpesa } from "../../../../src/lib/mpesa";

type RouteContext = {
  params: Promise<{ id: string }>;
};

// This endpoint is only available in local development.
function developmentOnly() {
  return process.env.NODE_ENV === "development";
}

export async function GET(
  _request: Request,
  { params }: RouteContext
) {
  if (!developmentOnly()) {
    return Response.json(
      { error: "Demo endpoint unavailable" },
      { status: 404 }
    );
  }

  const { id } = await params;
  const transaction = mpesa.getMockTransaction(id);

  if (!transaction) {
    return Response.json(
      { error: "Transaction not found" },
      { status: 404 }
    );
  }

  return Response.json({
    success: true,
    mode: "mock",
    transaction,
  });
}

export async function PATCH(
  request: Request,
  { params }: RouteContext
) {
  if (!developmentOnly()) {
    return Response.json(
      { error: "Demo endpoint unavailable" },
      { status: 404 }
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

  const { id } = await params;

  if (!mpesa.getMockTransaction(id)) {
    return Response.json(
      { error: "Transaction not found" },
      { status: 404 }
    );
  }

  try {
    const transaction = mpesa.updateMockTransaction(
      id,
      status
    );

    return Response.json({
      success: true,
      mode: "mock",
      transaction,
    });
  } catch (error) {
    if (error instanceof MpesaError) {
      return Response.json(
        {
          success: false,
          error: error.message,
          code: error.code,
        },
        { status: 409 }
      );
    }

    return Response.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
