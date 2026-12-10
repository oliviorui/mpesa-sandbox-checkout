import { test, expect } from "@playwright/test";

test.describe("Demo session isolation", () => {

  test("should limit transactions per session", async ({
    browser,
    }) => {
    const context = await browser.newContext();

    try {
        const totalAllowed = 25;

        for (let index = 0; index < totalAllowed; index++) {
        const response = await context.request.post(
            "/api/checkout",
            {
            data: {
                phone: "258841234567",
                amount: 100,
                reference: `LIMIT-${index + 1}`,
            },
            }
        );

        expect(response.status()).toBe(201);
        }

        // The 26th payment must be rejected.
        const blockedResponse = await context.request.post(
        "/api/checkout",
        {
            data: {
            phone: "258841234567",
            amount: 100,
            reference: "LIMIT-26",
            },
        }
        );

        expect(blockedResponse.status()).toBe(429);

        const blockedBody = await blockedResponse.json();

        expect(blockedBody.code).toBe(
        "SESSION_LIMIT_REACHED"
        );

        // Only the first 25 transactions should exist.
        const historyResponse = await context.request.get(
        "/api/checkout/history"
        );

        expect(historyResponse.status()).toBe(200);

        const history = await historyResponse.json();

        expect(history.count).toBe(totalAllowed);
        expect(history.transactions).toHaveLength(totalAllowed);
    } finally {
        await context.close();
    }
  });

  test("should isolate transactions between two visitors", async ({
    browser,
  }) => {
    const visitorA = await browser.newContext();
    const visitorB = await browser.newContext();

    try {
      // Visitor A creates a simulated payment.
      const createA = await visitorA.request.post(
        "/api/checkout",
        {
          data: {
            phone: "258841234567",
            amount: 1500,
            reference: "SESSION-A",
          },
        }
      );

      expect(createA.status()).toBe(201);

      const createdA = await createA.json();
      const transactionId: string =
        createdA.payment.transactionId;

      // Visitor A can access their own payment.
      const getA = await visitorA.request.get(
        `/api/checkout/${encodeURIComponent(transactionId)}`
      );

      expect(getA.status()).toBe(200);

      // Visitor B cannot read visitor A's payment.
      const getB = await visitorB.request.get(
        `/api/checkout/${encodeURIComponent(transactionId)}`
      );

      expect(getB.status()).toBe(404);

      // Visitor B cannot change visitor A's payment.
      const patchB = await visitorB.request.patch(
        `/api/checkout/${encodeURIComponent(transactionId)}`,
        {
          data: { status: "success" },
        }
      );

      expect(patchB.status()).toBe(404);

      // Visitor B's history must be empty.
      const historyB = await visitorB.request.get(
        "/api/checkout/history"
      );

      expect(historyB.status()).toBe(200);

      const historyDataB = await historyB.json();

      expect(historyDataB.count).toBe(0);
      expect(historyDataB.transactions).toEqual([]);

      // Visitor A's history contains the payment.
      const historyA = await visitorA.request.get(
        "/api/checkout/history"
      );

      expect(historyA.status()).toBe(200);

      const historyDataA = await historyA.json();

      expect(
        historyDataA.transactions.some(
          (transaction: { transactionId: string }) =>
            transaction.transactionId === transactionId
        )
      ).toBe(true);

      // Visitor B's attempted update must not affect A.
      const verifyA = await visitorA.request.get(
        `/api/checkout/${encodeURIComponent(transactionId)}`
      );

      expect(verifyA.status()).toBe(200);

      const finalA = await verifyA.json();

      expect(finalA.transaction.status).toBe("pending");

    } finally {
      await visitorA.close();
      await visitorB.close();
    }
  });
});
