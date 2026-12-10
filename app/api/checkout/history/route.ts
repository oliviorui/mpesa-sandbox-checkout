import { connection } from "next/server";
import { mpesa } from "../../../../src/lib/mpesa";

export async function GET() {
  // Ensure this handler runs at request time.
  await connection();

  if (process.env.NODE_ENV !== "development") {
    return Response.json(
      { error: "Demo endpoint unavailable" },
      { status: 404 }
    );
  }

  const transactions = mpesa.getMockTransactions();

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
}
