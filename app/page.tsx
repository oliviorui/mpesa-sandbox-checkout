"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";

type MockPayment = {
  transactionId: string;
  status: "pending" | "success" | "failed";
  message: string;
};

export default function Home() {
  const [phone, setPhone] = useState("258841234567");
  const [amount, setAmount] = useState("1500");
  const [reference, setReference] = useState("ORDER-001");

  const [loading, setLoading] = useState(false);
  const [payment, setPayment] = useState<MockPayment | null>(
    null
  );
  const [error, setError] = useState("");
  const [updating, setUpdating] = useState(false);

  const [history, setHistory] = useState<MockPayment[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setLoading(true);
    setError("");
    setPayment(null);

    try {
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          phone: phone.trim(),
          amount: Number(amount),
          reference: reference.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error ?? "Não foi possível criar o pagamento."
        );
      }

      setPayment(data.payment);
      void loadHistory();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Ocorreu um erro inesperado."
      );
    } finally {
      setLoading(false);
    }
  }

  async function updatePaymentStatus(
    status: "success" | "failed"
  ) {
    if (!payment || payment.status !== "pending") {
      return;
    }

    setUpdating(true);
    setError("");

    try {
      const response = await fetch(
        `/api/checkout/${encodeURIComponent(payment.transactionId)}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ status }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error ?? "Não foi possível actualizar o pagamento."
        );
      }

      setPayment(data.transaction);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Ocorreu um erro inesperado."
      );
    } finally {
      setUpdating(false);
    }
  }

  async function refreshPaymentStatus() {
    if (!payment) {
      return;
    }

    setUpdating(true);
    setError("");

    try {
      const response = await fetch(
        `/api/checkout/${encodeURIComponent(payment.transactionId)}`,
        {
          cache: "no-store",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error ?? "Não foi possível consultar o pagamento."
        );
      }

      setPayment(data.transaction);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Ocorreu um erro inesperado."
      );
    } finally {
      setUpdating(false);
    }
  }

  const loadHistory = useCallback(async () => {
    setHistoryLoading(true);
    setHistoryError("");

    try {
      const response = await fetch("/api/checkout/history", {
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error("Não foi possível carregar o histórico.");
      }

      const data = await response.json();

      setHistory(data.transactions);
    } catch (err) {
      setHistoryError(
        err instanceof Error
          ? err.message
          : "Erro ao carregar histórico."
      );
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  return (
    <main className="min-h-screen bg-zinc-950 px-4 py-12 text-white">
      <div className="mx-auto w-full max-w-lg">
        <div className="mb-8 text-center">
          <div className="mb-4 inline-flex rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-sm text-emerald-400">
            Modo Sandbox • Sem dinheiro real
          </div>

          <h1 className="text-3xl font-bold tracking-tight">
            M-Pesa Sandbox Checkout
          </h1>

          <p className="mt-3 text-sm text-zinc-400">
            Testa pagamentos simulados utilizando o nosso
            SDK open source.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-6 rounded-2xl border border-zinc-800 bg-zinc-900 p-6 shadow-xl"
        >
          <div>
            <h2 className="text-xl font-semibold">
              Novo pagamento
            </h2>
            <p className="mt-1 text-sm text-zinc-400">
              Introduz os dados da transacção de teste.
            </p>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="phone"
              className="block text-sm font-medium"
            >
              Número M-Pesa
            </label>

            <input
              id="phone"
              type="tel"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              placeholder="258841234567"
              required
              className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-4 py-3 outline-none focus:border-emerald-500"
            />
          </div>

          <div className="space-y-2">
            <label
              htmlFor="amount"
              className="block text-sm font-medium"
            >
              Valor (MZN)
            </label>

            <input
              id="amount"
              type="number"
              min="0.01"
              step="0.01"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              required
              className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-4 py-3 outline-none focus:border-emerald-500"
            />
          </div>

          <div className="space-y-2">
            <label
              htmlFor="reference"
              className="block text-sm font-medium"
            >
              Referência
            </label>

            <input
              id="reference"
              type="text"
              value={reference}
              onChange={(event) =>
                setReference(event.target.value)
              }
              placeholder="ORDER-001"
              className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-4 py-3 outline-none focus:border-emerald-500"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-emerald-600 px-4 py-3 font-semibold text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading
              ? "A processar..."
              : "Simular pagamento"}
          </button>
        </form>

        {error && (
          <div
            role="alert"
            className="mt-6 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-400"
          >
            {error}
          </div>
        )}

        {payment && (
          <div
            aria-live="polite"
            className="mt-6 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-6"
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">
                Transacção criada
              </h2>
              
            <span
              className={`mt-6 rounded-2xl border p-6 ${
                payment.status === "success"
                  ? "border-emerald-500/30 bg-emerald-500/10"
                  : payment.status === "failed"
                    ? "border-red-500/30 bg-red-500/10"
                    : "border-amber-500/30 bg-amber-500/10"
              }`}
            >
              {payment.status}
            </span>

            </div>

            <p className="text-sm text-zinc-300">
              {payment.message}
            </p>

            <div className="mt-4 border-t border-zinc-700/50 pt-4">
              <p className="mb-1 text-xs text-zinc-400">
                ID da transacção
              </p>

              <p className="break-all font-mono text-sm">
                {payment.transactionId}
              </p>
            </div>

            <div className="mt-6 space-y-3 border-t border-zinc-700/50 pt-5">
              {payment.status === "pending" && (
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    disabled={updating}
                    onClick={() => updatePaymentStatus("success")}
                    className="rounded-lg bg-emerald-600 px-3 py-3 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-50"
                  >
                    Confirmar
                  </button>

                  <button
                    type="button"
                    disabled={updating}
                    onClick={() => updatePaymentStatus("failed")}
                    className="rounded-lg bg-red-600 px-3 py-3 text-sm font-semibold text-white transition hover:bg-red-500 disabled:opacity-50"
                  >
                    Rejeitar
                  </button>
                </div>
              )}

              <button
                type="button"
                disabled={updating}
                onClick={refreshPaymentStatus}
                className="w-full rounded-lg border border-zinc-700 px-4 py-3 text-sm font-medium text-zinc-200 transition hover:bg-zinc-800 disabled:opacity-50"
              >
                {updating ? "A actualizar..." : "Consultar estado"}
              </button>
            </div>

            <p className="mt-4 text-xs text-amber-200/70">
              Pagamento fictício. Nenhuma transacção real
              foi iniciada na rede M-Pesa.
            </p>
          </div>
        )}

        <section
          aria-label="Histórico de pagamentos"
          className="mt-8 rounded-2xl border border-zinc-800 bg-zinc-900 p-6"
        >
          <div className="mb-6 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold">
                Histórico de pagamentos
              </h2>
              <p className="mt-1 text-xs text-zinc-400">
                {history.length} transacções simuladas
              </p>
            </div>

            <button
              type="button"
              onClick={() => void loadHistory()}
              disabled={historyLoading}
              className="rounded-lg border border-zinc-700 px-3 py-2 text-xs text-zinc-200 hover:bg-zinc-800 disabled:opacity-50"
            >
              {historyLoading ? "A actualizar..." : "Actualizar"}
            </button>
          </div>

          {historyError && (
            <p role="alert" className="mb-4 text-sm text-red-400">
              {historyError}
            </p>
          )}

          {history.length === 0 ? (
            <p className="py-8 text-center text-sm text-zinc-500">
              {historyLoading
                ? "A carregar transacções..."
                : "Ainda não existem transacções."}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-zinc-700 text-xs text-zinc-400">
                  <tr>
                    <th className="pb-3 font-medium">Transacção</th>
                    <th className="pb-3 text-right font-medium">Estado</th>
                  </tr>
                </thead>

                <tbody>
                  {[...history].reverse().map((transaction) => (
                    <tr
                      key={transaction.transactionId}
                      className="border-b border-zinc-800 last:border-0"
                    >
                      <td className="py-4 pr-3">
                        <p className="font-mono text-xs text-zinc-200">
                          {transaction.transactionId.slice(0, 18)}...
                        </p>
                        <p className="mt-1 text-xs text-zinc-500">
                          {transaction.message}
                        </p>
                      </td>

                      <td className="py-4 text-right">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
                            transaction.status === "success"
                              ? "bg-emerald-500/15 text-emerald-400"
                              : transaction.status === "failed"
                                ? "bg-red-500/15 text-red-400"
                                : "bg-amber-500/15 text-amber-400"
                          }`}
                        >
                          {transaction.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <p className="mt-5 text-xs text-zinc-500">
            Dados em memória apenas para testes. Nenhum pagamento real
            foi processado.
          </p>
        </section>

        <p className="mt-8 text-center text-xs text-zinc-500">
          Powered by @oliviorui/mpesa-node-sdk
        </p>
      </div>
    </main>
  );
}
