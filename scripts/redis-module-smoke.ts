import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

import { getRedis } from "../src/lib/redis";
import {
  saveMockTransaction,
  getStoredTransaction,
  listStoredTransactions,
  updateStoredTransaction,
  type MockPaymentRecord,
} from "../src/lib/redis-transactions";

const redis = getRedis();

const sessionId = `test-${randomUUID()}`;
const otherSessionId = `test-${randomUUID()}`;

const MAX_ALLOWED = 25;
const TOTAL_REQUESTS = 30;

const historyKey = `demo:history:${sessionId}`;

const payments: MockPaymentRecord[] = Array.from(
  { length: TOTAL_REQUESTS },
  () => ({
    transactionId: `MOCK-${randomUUID()}`,
    status: "pending",
    message: "Mock payment is pending",
  })
);

async function main() {
  try {
    console.log("1. Criar 30 transacções concorrentes...");

    const results = await Promise.all(
      payments.map((payment) =>
        saveMockTransaction(sessionId, payment)
      )
    );

    const accepted = results.filter(
      (result) => result.success
    );

    const rejected = results.filter(
      (result) =>
        !result.success &&
        result.reason === "SESSION_LIMIT_REACHED"
    );

    assert.equal(accepted.length, MAX_ALLOWED);
    assert.equal(rejected.length, 5);

    console.log("Aceites:", accepted.length);
    console.log("Rejeitadas:", rejected.length);

    console.log("2. Consultar histórico real...");

    const history = await listStoredTransactions(sessionId);

    assert.equal(history.length, MAX_ALLOWED);

    const ids = history.map(
      (transaction) => transaction.transactionId
    );

    assert.equal(new Set(ids).size, MAX_ALLOWED);

    console.log("Histórico:", history.length);

    console.log("3. Verificar duplicação...");

    const existing = history[0];

    const duplicate = await saveMockTransaction(
      sessionId,
      {
        transactionId: existing.transactionId,
        status: "pending",
        message: "Mock payment is pending",
      }
    );

    assert.equal(duplicate.success, false);

    if (!duplicate.success) {
      assert.equal(
        duplicate.reason,
        "DUPLICATE_TRANSACTION"
      );
    }

    console.log("Duplicação bloqueada.");

    console.log("4. Testar isolamento entre sessões...");

    const foreignTransaction = await getStoredTransaction(
      otherSessionId,
      existing.transactionId
    );

    assert.equal(foreignTransaction, null);

    const foreignHistory =
      await listStoredTransactions(otherSessionId);

    assert.equal(foreignHistory.length, 0);

    console.log("Isolamento confirmado.");

    console.log("5. Testar actualizações concorrentes...");

    const [successResult, failedResult] =
      await Promise.all([
        updateStoredTransaction(
          sessionId,
          existing.transactionId,
          "success"
        ),
        updateStoredTransaction(
          sessionId,
          existing.transactionId,
          "failed"
        ),
      ]);

    const updateResults = [
      successResult,
      failedResult,
    ];

    assert.equal(
      updateResults.filter((result) => result.success).length,
      1
    );

    assert.equal(
      updateResults.filter(
        (result) =>
          !result.success &&
          result.reason === "ALREADY_FINALIZED"
      ).length,
      1
    );

    const finalTransaction = await getStoredTransaction(
      sessionId,
      existing.transactionId
    );

    assert.ok(finalTransaction);

    const winningStatus =
      successResult.success ? "success" : "failed";

    assert.equal(
      finalTransaction.status,
      winningStatus
    );

    console.log("Estado final:", winningStatus);

    console.log("6. Verificar expiração...");

    const ttl = await redis.ttl(
      `demo:transaction:${sessionId}:${existing.transactionId}`
    );

    assert.ok(ttl > 0 && ttl <= 3600);

    console.log("TTL:", ttl, "segundos");

    console.log(
      "Todos os testes do módulo Redis passaram!"
    );
  } finally {
    console.log("A eliminar dados de teste...");

    const keys = [
      historyKey,
      ...payments.map(
        (payment) =>
          `demo:transaction:${sessionId}:${payment.transactionId}`
      ),
    ];

    await redis.del(...keys);

    console.log("Dados de teste eliminados.");
  }
}

main().catch((error) => {
  console.error("Teste do módulo Redis falhou:", error);
  process.exitCode = 1;
});
