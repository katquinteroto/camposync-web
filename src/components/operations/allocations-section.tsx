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
import { OPERATIONS_PAGE_SIZE, createAllocation, readAllocations } from "@/lib/api/operations";
import { previewAllocation, readAllocationCreate } from "@/lib/operations-form";
import { formatWhen } from "@/lib/format";
import { slowReadOptions } from "@/providers/query-provider";
import { operationsCopy } from "@/lib/copy/operations";
import { shellCopy } from "@/lib/copy/shell";

const SESSION = "operations-session";

export function AllocationsSection({ ready, farmId }: { ready: boolean; farmId: string }) {
  return (
    <div className="grid gap-4">
      <p className="text-sm">{operationsCopy.elContratoReparteUnMontoEn}</p>
      <AllocationList ready={ready} farmId={farmId} />
      <AllocationForm ready={ready} farmId={farmId} />
    </div>
  );
}

function AllocationList({ ready, farmId }: { ready: boolean; farmId: string }) {
  const allocations = useInfiniteQuery({
    ...slowReadOptions,
    queryKey: ["operations", farmId, "allocations"],
    initialPageParam: 0,
    queryFn: ({ pageParam, signal }) =>
      readAllocations({ limit: OPERATIONS_PAGE_SIZE, offset: pageParam, signal }),
    getNextPageParam: (lastPage, _pages, lastParam) =>
      nextOffset(lastPage, lastParam, OPERATIONS_PAGE_SIZE),
    enabled: ready,
  });
  const rows = allocations.data?.pages.flat() ?? [];

  return (
    <section className={cardClass}>
      <h2 className="text-lg font-semibold">{operationsCopy.consulta}</h2>
      <p className="text-sm">{operationsCopy.getOperationsAllocationsDe20En}</p>
      <button
        type="button"
        disabled={!ready || allocations.isFetching}
        aria-describedby={ready ? undefined : SESSION}
        onClick={() => void allocations.refetch()}
        className={secondaryButtonClass}
      >
        {allocations.isFetching ? shellCopy.loading : operationsCopy.actualizarProrrateos}
      </button>
      <PagedResult
        ready={ready}
        sessionId={SESSION}
        query={allocations}
        count={rows.length}
        one={operationsCopy.prorrateo}
        many={operationsCopy.prorrateos}
        emptyMessage={operationsCopy.estaFincaNoTieneProrrateos}
      >
        <ul className="grid gap-2">
          {rows.map((item) => (
            <li key={item.id} className="break-all text-sm">
              <span className="font-semibold">{item.amount}</span>
              {`${operationsCopy.en}${item.lines.length}${operationsCopy.partes}${item.reference ? `${operationsCopy.referencia}${item.reference}. ` : ""}${formatWhen(item.created_at)}${operationsCopy.id}${item.id}.`}
              <ul className="mt-1 grid gap-1">
                {item.lines.map((line) => (
                  <li key={line.animal_id}>
                    Animal {line.animal_id}. Parte {line.share_amount}.
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </PagedResult>
    </section>
  );
}

function AllocationForm({ ready, farmId }: { ready: boolean; farmId: string }) {
  const queryClient = useQueryClient();
  const [amount, setAmount] = useState("");
  const [reference, setReference] = useState("");
  const [animalIds, setAnimalIds] = useState<string[]>([""]);
  const [formError, setFormError] = useState<string | null>(null);
  const create = useWrite(createAllocation);
  const created = create.isSuccess ? create.data : null;
  const preview = previewAllocation(amount, animalIds);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (create.isPending) return;
    if (!ready) {
      setFormError(shellCopy.missingSession);
      return;
    }
    try {
      const body = readAllocationCreate({ amount, reference, animalIds });
      setFormError(null);
      create.mutate(body, {
        onSuccess: () => {
          void queryClient.invalidateQueries({ queryKey: ["operations", farmId, "allocations"] });
        },
      });
    } catch (error) {
      setFormError(formMessage(error));
    }
  }

  return (
    <form className={cardClass} onSubmit={submit}>
      <h2 className="text-lg font-semibold">{operationsCopy.reparto}</h2>
      <p className="text-sm">{operationsCopy.postOperationsAllocationsSiNoSe}</p>
      <Field label={operationsCopy.monto}>
        <input value={amount} onChange={(event) => setAmount(event.target.value)} inputMode="decimal" autoComplete="off" className={inputClass} />
      </Field>
      <Field label={operationsCopy.referenciaSiAplica}>
        <input value={reference} onChange={(event) => setReference(event.target.value)} autoComplete="off" className={inputClass} />
      </Field>
      <div className="grid gap-2">
        {animalIds.map((animalId, index) => (
          <div key={index} className="grid gap-2 border-t border-cs-text-primary/15 pt-2">
            <Field label={operationsCopy.idDelAnimal}>
              <input
                value={animalId}
                onChange={(event) =>
                  setAnimalIds(animalIds.map((row, rowIndex) => (rowIndex === index ? event.target.value : row)))
                }
                autoComplete="off"
                className={inputClass}
              />
            </Field>
            {animalIds.length > 1 ? (
              <button
                type="button"
                className={secondaryButtonClass}
                onClick={() => setAnimalIds(animalIds.filter((_, rowIndex) => rowIndex !== index))}
              >{operationsCopy.quitarAnimal}</button>) : null}</div>
        ))}
        <button type="button" className={secondaryButtonClass} onClick={() => setAnimalIds([...animalIds, ""])}>{operationsCopy.anadirAnimal}</button>
      </div>
      <p role="status">{preview ?? operationsCopy.elRepartoSeCalculaAlCompletar}</p>
      <button
        type="submit"
        disabled={!ready || create.isPending}
        aria-describedby={ready ? undefined : SESSION}
        className={primaryButtonClass}
      >
        {create.isPending ? shellCopy.sending : operationsCopy.registrarProrrateo}
      </button>
      <FormError message={formError} />
      <MutationNotice
        pending={create.isPending}
        paused={create.isPaused}
        error={create.isError ? create.error : null}
        success={created ? `${operationsCopy.prorrateoRegistradoId}${created.id}${operationsCopy.monto2}${created.amount}.` : null}
      />
    </form>
  );
}
