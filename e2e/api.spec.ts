import { test, expect } from "@playwright/test";

test.describe("Checkout API", () => { 
  test("should reject malformed JSON", async ({ request }) => {
    const response = await request.post("/api/checkout", {
        headers: {
        "Content-Type": "application/json",
        },
        data: Buffer.from('{"phone":', "utf8"),
    });

    expect(response.status()).toBe(400);

    const body = await response.json();

    expect(body.error).toBe("Invalid JSON body");
  });

  test("should return 404 for an unknown transaction", async ({
    request,
  }) => {
    const response = await request.get(
      "/api/checkout/MOCK-nonexistent"
    );

    expect(response.status()).toBe(404);

    const body = await response.json();

    expect(body.error).toBe("Transaction not found");
  });

  test("should prevent changes to finalized payments", async ({
    request,
  }) => {
    // Create a new simulated payment.
    const createResponse = await request.post("/api/checkout", {
      data: {
        phone: "258841234567",
        amount: 1500,
        reference: "E2E-STATE-RULES",
      },
    });

    expect(createResponse.status()).toBe(201);

    const created = await createResponse.json();
    const id: string = created.payment.transactionId;

    // Confirm the payment.
    const confirmResponse = await request.patch(
      `/api/checkout/${encodeURIComponent(id)}`,
      {
        data: { status: "success" },
      }
    );

    expect(confirmResponse.status()).toBe(200);

    const confirmed = await confirmResponse.json();

    expect(confirmed.transaction.status).toBe("success");

    // Attempt to change the finalized payment.
    const secondResponse = await request.patch(
      `/api/checkout/${encodeURIComponent(id)}`,
      {
        data: { status: "failed" },
      }
    );

    expect(secondResponse.status()).toBe(409);

    // The original status must remain unchanged.
    const queryResponse = await request.get(
      `/api/checkout/${encodeURIComponent(id)}`
    );

    expect(queryResponse.status()).toBe(200);

    const result = await queryResponse.json();

    expect(result.transaction.status).toBe("success");
  });
});
