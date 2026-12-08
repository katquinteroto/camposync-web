"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import {
  Field,
  FormError,
  cardClass,
  inputClass,
  secondaryButtonClass,
} from "@/components/api-state";
import { nextOffset, PagedResult } from "@/components/paged-result";
import { isUuid } from "@/lib/api/inventory";
import { DIRECTION_LABELS, FINANCE_PAGE_SIZE, readMovements } from "@/lib/api/finance";
import { formatDate, formatWhen } from "@/lib/format";
import { slowReadOptions } from "@/providers/query-provider";

const SESSION = "finance-session";

export function MovementsSection({ ready, farmId }: { ready: boolean; farmId: string }) {
  const [draft, setDraft] = useState("");
  const [accountId, setAccountId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const movements = useInfiniteQuery({
    ...slowReadOptions,
    queryKey: ["finance", farmId, "movements", accountId],
    initialPageParam: 0,
    queryFn: ({ pageParam, signal }) =>
      readMovements({
        accountId: accountId ?? "",
        limit: FINANCE_PAGE_SIZE,
        offset: pageParam,
        signal,
      }),
    getNextPageParam: (lastPage, _pages, lastParam) =>
      nextOffset(lastPage, lastParam, FINANCE_PAGE_SIZE),
    enabled: ready && accountId !== null,
  });
  const rows = movements.data?.pages.flat() ?? [];

  function consult(event: FormEvent) {
    event.preventDefault();
    if (!ready || movements.isFetching) return;
    if (!isUuid(draft)) {
      setFormError("La cuenta debe ser un UUID");
      return;
    }
    const next = draft.trim().toLowerCase();
    setFormError(null);
    setAccountId(next);
    if (accountId === next) void movements.refetch();
  }

  return (
    <section className={cardClass}>
      <h2 className="text-lg font-semibold">Movimientos</h2>
      <p className="text-sm">
        GET /finance/accounts/{"{account_id}"}/movements, de 20 en 20. Cada línea deja el saldo
        posterior de una transferencia o un desembolso.
      </p>
      <form className="grid gap-2" onSubmit={consult}>
        <Field label="Id de la cuenta">
          <input value={draft} onChange={(event) => setDraft(event.target.value)} autoComplete="off" className={inputClass} />
        </Field>
        <button
          type="submit"
          disabled={!ready || movements.isFetching}
          aria-describedby={ready ? undefined : SESSION}
          className={secondaryButtonClass}
        >
          {movements.isFetching ? "Consultando…" : "Consultar movimientos"}
        </button>
        <FormError message={formError} />
      </form>
      {accountId ? (
        <PagedResult
          ready={ready}
          sessionId={SESSION}
          query={movements}
          count={rows.length}
          one="movimiento"
          many="movimientos"
          emptyMessage="Esta cuenta no tiene movimientos."
        >
          <ul className="grid gap-2">
            {rows.map((item) => (
              <li key={item.id} className="break-all text-sm">
                {formatDate(item.occurred_on)}. {DIRECTION_LABELS[item.direction]}. Monto {item.amount}.
                Saldo {item.balance_after}. {formatWhen(item.created_at)}.
              </li>
            ))}
          </ul>
        </PagedResult>
      ) : (
        <p role="status">Escribe el UUID de la cuenta para ver sus movimientos.</p>
      )}
    </section>
  );
}
