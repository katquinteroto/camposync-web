"use client";

import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import {
  Field,
  FormError,
  MutationNotice,
  cardClass,
  formMessage,
  inputClass,
  primaryButtonClass,
  secondaryButtonClass,
} from "@/components/api-state";
import { nextOffset, PagedResult } from "@/components/paged-result";
import { useWrite } from "@/components/use-write";
import { FINANCE_PAGE_SIZE, createTransfer, readTransfers } from "@/lib/api/finance";
import { readTransferCreate } from "@/lib/finance-form";
import { formatDate, formatWhen } from "@/lib/format";
import { slowReadOptions } from "@/providers/query-provider";
import { financeCopy } from "@/lib/copy/finance";
import { shellCopy } from "@/lib/copy/shell";

const SESSION = "finance-session";

export function TransfersSection({ ready, farmId }: { ready: boolean; farmId: string }) {
  return (
    <div className="grid gap-4">
      <p className="text-sm">{financeCopy.transferenciasEntreCuentasDeLaMisma}</p>
      <TransferList ready={ready} farmId={farmId} />
      <TransferForm ready={ready} farmId={farmId} />
    </div>
  );
}

function TransferList({ ready, farmId }: { ready: boolean; farmId: string }) {
  const transfers = useInfiniteQuery({
    ...slowReadOptions,
    queryKey: ["finance", farmId, "transfers"],
    initialPageParam: 0,
    queryFn: ({ pageParam, signal }) =>
      readTransfers({ limit: FINANCE_PAGE_SIZE, offset: pageParam, signal }),
    getNextPageParam: (lastPage, _pages, lastParam) =>
      nextOffset(lastPage, lastParam, FINANCE_PAGE_SIZE),
    enabled: ready,
  });
  const rows = transfers.data?.pages.flat() ?? [];

  return (
    <section className={cardClass}>
      <h2 className="text-lg font-semibold">{financeCopy.consulta}</h2>
      <p className="text-sm">{financeCopy.getFinanceTransfersDe20En}</p>
      <button
        type="button"
        disabled={!ready || transfers.isFetching}
        aria-describedby={ready ? undefined : SESSION}
        onClick={() => void transfers.refetch()}
        className={secondaryButtonClass}
      >
        {transfers.isFetching ? shellCopy.loading : financeCopy.actualizarTransferencias}
      </button>
      <PagedResult
        ready={ready}
        sessionId={SESSION}
        query={transfers}
        count={rows.length}
        one={financeCopy.transferencia}
        many={financeCopy.transferencias}
        emptyMessage={financeCopy.noHayTransferenciasParaEstaFinca}
      >
        <ul className="grid gap-2">
          {rows.map((item) => (
            <li key={item.id} className="break-all text-sm">
              <span className="font-semibold">
                {item.source_account_code} → {item.destination_account_code}
              </span>
              {`. ${item.amount} ${item.currency}. ${formatDate(item.occurred_on)}. ${item.reference ? `${financeCopy.referencia}${item.reference}. ` : ""}${formatWhen(item.created_at)}${financeCopy.id}${item.id}.`}
            </li>
          ))}
        </ul>
      </PagedResult>
    </section>
  );
}

function TransferForm({ ready, farmId }: { ready: boolean; farmId: string }) {
  const queryClient = useQueryClient();
  const [sourceId, setSourceId] = useState("");
  const [destinationId, setDestinationId] = useState("");
  const [amount, setAmount] = useState("");
  const [occurredOn, setOccurredOn] = useState("");
  const [reference, setReference] = useState("");
  const [note, setNote] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const create = useWrite(createTransfer);
  const created = create.isSuccess ? create.data : null;

  function submit(event: FormEvent) {
    event.preventDefault();
    if (create.isPending) return;
    if (!ready) {
      setFormError(shellCopy.missingSession);
      return;
    }
    try {
      const body = readTransferCreate({ sourceId, destinationId, amount, occurredOn, reference, note });
      setFormError(null);
      create.mutate(body, {
        onSuccess: () => {
          void queryClient.invalidateQueries({ queryKey: ["finance", farmId, "transfers"] });
          void queryClient.invalidateQueries({ queryKey: ["finance", farmId, "accounts"] });
          void queryClient.invalidateQueries({ queryKey: ["finance", farmId, "movements"] });
        },
      });
    } catch (error) {
      setFormError(formMessage(error));
    }
  }

  return (
    <form className={cardClass} onSubmit={submit}>
      <h2 className="text-lg font-semibold">{financeCopy.nuevaTransferencia}</h2>
      <p className="text-sm">{financeCopy.postFinanceTransfersSiNoSe}</p>
      <Field label={financeCopy.idDeLaCuentaDeOrigen}>
        <input value={sourceId} onChange={(event) => setSourceId(event.target.value)} autoComplete="off" className={inputClass} />
      </Field>
      <Field label={financeCopy.idDeLaCuentaDeDestino}>
        <input value={destinationId} onChange={(event) => setDestinationId(event.target.value)} autoComplete="off" className={inputClass} />
      </Field>
      <Field label={financeCopy.monto}>
        <input value={amount} onChange={(event) => setAmount(event.target.value)} inputMode="decimal" autoComplete="off" className={inputClass} />
      </Field>
      <Field label={financeCopy.fecha}>
        <input type="date" value={occurredOn} onChange={(event) => setOccurredOn(event.target.value)} className={inputClass} />
      </Field>
      <Field label={financeCopy.referenciaSiAplica}>
        <input value={reference} onChange={(event) => setReference(event.target.value)} autoComplete="off" className={inputClass} />
      </Field>
      <Field label={financeCopy.notaSiAplica}>
        <input value={note} onChange={(event) => setNote(event.target.value)} autoComplete="off" className={inputClass} />
      </Field>
      <button
        type="submit"
        disabled={!ready || create.isPending}
        aria-describedby={ready ? undefined : SESSION}
        className={primaryButtonClass}
      >
        {create.isPending ? shellCopy.sending : financeCopy.registrarTransferencia}
      </button>
      <FormError message={formError} />
      <MutationNotice
        pending={create.isPending}
        paused={create.isPaused}
        error={create.isError ? create.error : null}
        success={
          created
            ? `${financeCopy.transferenciaRegistrada}${created.amount} ${created.currency}${financeCopy.id}${created.id}.`
            : null
        }
      />
    </form>
  );
}
