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
import { OPERATIONS_PAGE_SIZE, createUnit, readUnits } from "@/lib/api/operations";
import { readUnitCreate } from "@/lib/operations-form";
import { slowReadOptions } from "@/providers/query-provider";
import { operationsCopy } from "@/lib/copy/operations";
import { shellCopy } from "@/lib/copy/shell";

const SESSION = "operations-session";

export function UnitsSection({ ready, farmId }: { ready: boolean; farmId: string }) {
  return (
    <div className="grid gap-4">
      <p className="text-sm">{operationsCopy.unidadesDeLaFincaComoLotes}</p>
      <UnitList ready={ready} farmId={farmId} />
      <UnitForm ready={ready} farmId={farmId} />
    </div>
  );
}

function UnitList({ ready, farmId }: { ready: boolean; farmId: string }) {
  const units = useInfiniteQuery({
    ...slowReadOptions,
    queryKey: ["operations", farmId, "units"],
    initialPageParam: 0,
    queryFn: ({ pageParam, signal }) =>
      readUnits({ limit: OPERATIONS_PAGE_SIZE, offset: pageParam, signal }),
    getNextPageParam: (lastPage, _pages, lastParam) =>
      nextOffset(lastPage, lastParam, OPERATIONS_PAGE_SIZE),
    enabled: ready,
  });
  const rows = units.data?.pages.flat() ?? [];

  return (
    <section className={cardClass}>
      <h2 className="text-lg font-semibold">{operationsCopy.consulta}</h2>
      <p className="text-sm">{operationsCopy.getOperationsUnitsDe20En}</p>
      <button
        type="button"
        disabled={!ready || units.isFetching}
        aria-describedby={ready ? undefined : SESSION}
        onClick={() => void units.refetch()}
        className={secondaryButtonClass}
      >
        {units.isFetching ? shellCopy.loading : operationsCopy.actualizarUnidades}
      </button>
      <PagedResult
        ready={ready}
        sessionId={SESSION}
        query={units}
        count={rows.length}
        one={operationsCopy.unidad2}
        many={operationsCopy.unidades}
        emptyMessage={operationsCopy.estaFincaNoTieneUnidades}
      >
        <ul className="grid gap-2">
          {rows.map((item) => (
            <li key={item.id} className="break-all text-sm">
              <span className="font-semibold">{item.name}</span>
              {`. ${item.active ? operationsCopy.activa : operationsCopy.inactiva} ${item.parent_id ? `${operationsCopy.padre}${item.parent_id}. ` : ""}${operationsCopy.id3}${item.id}.`}
            </li>
          ))}
        </ul>
      </PagedResult>
    </section>
  );
}

function UnitForm({ ready, farmId }: { ready: boolean; farmId: string }) {
  const queryClient = useQueryClient();
  const [catalogId, setCatalogId] = useState("");
  const [parentId, setParentId] = useState("");
  const [name, setName] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const create = useWrite(createUnit);
  const created = create.isSuccess ? create.data : null;

  function submit(event: FormEvent) {
    event.preventDefault();
    if (create.isPending) return;
    if (!ready) {
      setFormError(shellCopy.missingSession);
      return;
    }
    try {
      const body = readUnitCreate({ catalogId, parentId, name });
      setFormError(null);
      create.mutate(body, {
        onSuccess: () => {
          void queryClient.invalidateQueries({ queryKey: ["operations", farmId, "units"] });
        },
      });
    } catch (error) {
      setFormError(formMessage(error));
    }
  }

  return (
    <form className={cardClass} onSubmit={submit}>
      <h2 className="text-lg font-semibold">{operationsCopy.alta}</h2>
      <p className="text-sm">{operationsCopy.postOperationsUnitsSiNoSe}</p>
      <Field label={operationsCopy.idDelTipoDeUnidad}>
        <input value={catalogId} onChange={(event) => setCatalogId(event.target.value)} autoComplete="off" className={inputClass} />
      </Field>
      <Field label={operationsCopy.idDeLaUnidadPadreSi}>
        <input value={parentId} onChange={(event) => setParentId(event.target.value)} autoComplete="off" className={inputClass} />
      </Field>
      <Field label={operationsCopy.nombre}>
        <input value={name} onChange={(event) => setName(event.target.value)} autoComplete="off" className={inputClass} />
      </Field>
      <button
        type="submit"
        disabled={!ready || create.isPending}
        aria-describedby={ready ? undefined : SESSION}
        className={primaryButtonClass}
      >
        {create.isPending ? shellCopy.sending : operationsCopy.crearUnidad}
      </button>
      <FormError message={formError} />
      <MutationNotice
        pending={create.isPending}
        paused={create.isPaused}
        error={create.isError ? create.error : null}
        success={created ? `${operationsCopy.unidadCreada}${created.name}${operationsCopy.id}${created.id}.` : null}
      />
    </form>
  );
}
