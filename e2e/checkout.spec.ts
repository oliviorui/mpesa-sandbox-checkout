import { test, expect, type Page } from "@playwright/test";

/**
 * Submits a simulated payment and verifies
 * the HTTP response returned by the API.
 */
async function submitPayment(
  page: Page,
  expectedStatus: number
) {
  const responsePromise = page.waitForResponse(
    (response) =>
      new URL(response.url()).pathname === "/api/checkout" &&
      response.request().method() === "POST"
  );

  await page.getByRole("button", {
    name: "Simular pagamento",
  }).click();

  const response = await responsePromise;

  expect(
    response.status(),
    `Checkout response: ${await response.text()}`
  ).toBe(expectedStatus);

  return response;
}

test.describe("M-Pesa Sandbox Checkout", () => {
  test("should update the payment history after confirmation", async ({
    page,
    }) => {
    await page.goto("/");

    const checkoutResponsePromise = page.waitForResponse(
      (response) =>
      response.url().endsWith("/api/checkout") &&
      response.request().method() === "POST"
    );

    await page.getByLabel("Número M-Pesa").fill("258841234567");
    await page.getByLabel("Valor (MZN)").fill("1500");
    await page.getByLabel("Referência").fill("E2E-HISTORY");

    await page.getByRole("button", {
      name: "Simular pagamento",
    }).click();

    const checkoutResponse = await checkoutResponsePromise;

    expect(checkoutResponse.status()).toBe(201);

    const checkoutData = await checkoutResponse.json();
    const transactionId: string =
      checkoutData.payment.transactionId;

    await expect(
      page.getByText(transactionId, { exact: true })
    ).toBeVisible();

    await page.getByRole("button", {
      name: "Confirmar",
      exact: true,
    }).click();

    await expect(
      page.getByText("Mock payment completed successfully").first()
    ).toBeVisible();

    const historySection = page.getByRole("region", {
      name: "Histórico de pagamentos",
    });

    await historySection.getByRole("button", {
      name: "Actualizar",
    }).click();

    const historyResponse = await page.request.get(
      "/api/checkout/history"
    );

    expect(historyResponse.status()).toBe(200);

    const historyData = await historyResponse.json();

    const transaction = historyData.transactions.find(
      (item: { transactionId: string }) =>
      item.transactionId === transactionId
    );

    expect(transaction).toBeDefined();
    expect(transaction.status).toBe("success");
  });

  test("should complete a simulated payment", async ({ page }) => {
    await page.goto("/");

    await expect(
      page.getByRole("heading", {
        name: "M-Pesa Sandbox Checkout",
      })
    ).toBeVisible();

    await page
      .getByLabel("Número M-Pesa")
      .fill("258841234567");

    await page
      .getByLabel("Valor (MZN)")
      .fill("1500");

    await page
      .getByLabel("Referência")
      .fill("E2E-SUCCESS");

    await submitPayment(page, 201);

    await expect(
      page.getByText("Mock payment is pending").first()
    ).toBeVisible();

    await page.getByRole("button", {
      name: "Confirmar",
      exact: true,
    }).click();

    await expect(
      page.getByText(
        "Mock payment completed successfully"
      ).first()
    ).toBeVisible();

    await expect(
      page.getByRole("button", {
        name: "Confirmar",
        exact: true,
      })
    ).toHaveCount(0);
  });

  test("should reject a simulated payment", async ({ page }) => {
    await page.goto("/");

    await page
      .getByLabel("Número M-Pesa")
      .fill("258841234567");

    await page
      .getByLabel("Valor (MZN)")
      .fill("1500");

    await page
      .getByLabel("Referência")
      .fill("E2E-FAILED");

    await submitPayment(page, 201);

    await expect(
      page.getByText("Mock payment is pending").first()
    ).toBeVisible();

    await page.getByRole("button", {
      name: "Rejeitar",
      exact: true,
    }).click();

    await expect(
      page.getByText("Mock payment failed").first()
    ).toBeVisible();

    await expect(
      page.getByRole("button", {
        name: "Rejeitar",
        exact: true,
      })
    ).toHaveCount(0);
  });

  test("should validate invalid phone numbers", async ({ page }) => {
    await page.goto("/");

    await page
      .getByLabel("Número M-Pesa")
      .fill("12345");

    await page
      .getByLabel("Valor (MZN)")
      .fill("1500");

    await page
      .getByLabel("Referência")
      .fill("E2E-INVALID");

    await submitPayment(page, 400);

    await expect(
      page.getByRole("alert").filter({
        hasText: "Invalid Mozambique phone number",
      })
    ).toBeVisible();

    await expect(
      page.getByRole("button", {
        name: "Confirmar",
        exact: true,
      })
    ).toHaveCount(0);
  });
});
