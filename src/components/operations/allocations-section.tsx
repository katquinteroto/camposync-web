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

const SESSION = "operations-session";

export function AllocationsSection({ ready, farmId }: { ready: boolean; farmId: string }) {
  return (
    <div className="grid gap-4">
      <p className="text-sm">
        El contrato reparte un monto, en centavos y en partes iguales, entre animales activos de la
        finca. La suma de las partes es el monto.
      </p>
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
      <h2 className="text-lg font-semibold">Consulta</h2>
      <p className="text-sm">GET /operations/allocations, de 20 en 20.</p>
      <button
        type="button"
        disabled={!ready || allocations.isFetching}
        aria-describedby={ready ? undefined : SESSION}
        onClick={() => void allocations.refetch()}
        className={secondaryButtonClass}
      >
        {allocations.isFetching ? "Consultando…" : "Actualizar prorrateos"}
      </button>
      <PagedResult
        ready={ready}
        sessionId={SESSION}
        query={allocations}
        count={rows.length}
        one="prorrateo"
        many="prorrateos"
        emptyMessage="Esta finca no tiene prorrateos."
      >
        <ul className="grid gap-2">
          {rows.map((item) => (
            <li key={item.id} className="break-all text-sm">
              <span className="font-semibold">{item.amount}</span>
              {` en ${item.lines.length} partes. ${item.reference ? `Referencia ${item.reference}. ` : ""}${formatWhen(item.created_at)}. Id ${item.id}.`}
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
      setFormError("Falta el token o la finca activa.");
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
      <h2 className="text-lg font-semibold">Reparto</h2>
      <p className="text-sm">POST /operations/allocations. Si no se confirma, el reintento manual usa la misma clave.</p>
      <Field label="Monto">
        <input value={amount} onChange={(event) => setAmount(event.target.value)} inputMode="decimal" autoComplete="off" className={inputClass} />
      </Field>
      <Field label="Referencia, si aplica">
        <input value={reference} onChange={(event) => setReference(event.target.value)} autoComplete="off" className={inputClass} />
      </Field>
      <div className="grid gap-2">
        {animalIds.map((animalId, index) => (
          <div key={index} className="grid gap-2 border-t border-stone-200 pt-2">
            <Field label="Id del animal">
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
              >
                Quitar animal
              </button>
            ) : null}
          </div>
        ))}
        <button type="button" className={secondaryButtonClass} onClick={() => setAnimalIds([...animalIds, ""])}>
          Añadir animal
        </button>
      </div>
      <p role="status">{preview ?? "El reparto se calcula al completar el monto y los animales."}</p>
      <button
        type="submit"
        disabled={!ready || create.isPending}
        aria-describedby={ready ? undefined : SESSION}
        className={primaryButtonClass}
      >
        {create.isPending ? "Enviando…" : "Registrar prorrateo"}
      </button>
      <FormError message={formError} />
      <MutationNotice
        pending={create.isPending}
        paused={create.isPaused}
        error={create.isError ? create.error : null}
        success={created ? `Prorrateo registrado. Id ${created.id}. Monto ${created.amount}.` : null}
      />
    </form>
  );
}
