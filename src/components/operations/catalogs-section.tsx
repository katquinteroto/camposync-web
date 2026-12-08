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
import {
  CATALOG_CODES,
  CATALOG_LABELS,
  OPERATIONS_PAGE_SIZE,
  createCatalog,
  readCatalogs,
  type CatalogCode,
} from "@/lib/api/operations";
import { readCatalogCreate } from "@/lib/operations-form";
import { slowReadOptions } from "@/providers/query-provider";
import { operationsCopy } from "@/lib/copy/operations";
import { shellCopy } from "@/lib/copy/shell";

const SESSION = "operations-session";

export function CatalogsSection({ ready, farmId }: { ready: boolean; farmId: string }) {
  return (
    <div className="grid gap-4">
      <p className="text-sm">{operationsCopy.catalogosDeLaOrganizacionEspecieRaza}</p>
      <CatalogList ready={ready} farmId={farmId} />
      <CatalogForm ready={ready} farmId={farmId} />
    </div>
  );
}

function CatalogList({ ready, farmId }: { ready: boolean; farmId: string }) {
  const [draft, setDraft] = useState<"" | CatalogCode>("");
  const [catalogCode, setCatalogCode] = useState<"" | CatalogCode>("");
  const catalogs = useInfiniteQuery({
    ...slowReadOptions,
    queryKey: ["operations", farmId, "catalogs", catalogCode],
    initialPageParam: 0,
    queryFn: ({ pageParam, signal }) =>
      readCatalogs({
        catalogCode: catalogCode || undefined,
        limit: OPERATIONS_PAGE_SIZE,
        offset: pageParam,
        signal,
      }),
    getNextPageParam: (lastPage, _pages, lastParam) =>
      nextOffset(lastPage, lastParam, OPERATIONS_PAGE_SIZE),
    enabled: ready,
  });
  const rows = catalogs.data?.pages.flat() ?? [];

  function consult(event: FormEvent) {
    event.preventDefault();
    if (!ready || catalogs.isFetching) return;
    setCatalogCode(draft);
    if (catalogCode === draft) void catalogs.refetch();
  }

  return (
    <section className={cardClass}>
      <h2 className="text-lg font-semibold">{operationsCopy.consulta}</h2>
      <p className="text-sm">{operationsCopy.getOperationsCatalogsDe20En}</p>
      <form className="grid gap-2" onSubmit={consult}>
        <Field label={operationsCopy.catalogo}>
          <select
            value={draft}
            onChange={(event) => setDraft(event.target.value as "" | CatalogCode)}
            className={inputClass}
          >
            <option value="">{operationsCopy.todos}</option>
            {CATALOG_CODES.map((code) => (
              <option key={code} value={code}>
                {CATALOG_LABELS[code]}
              </option>
            ))}
          </select>
        </Field>
        <button
          type="submit"
          disabled={!ready || catalogs.isFetching}
          aria-describedby={ready ? undefined : SESSION}
          className={secondaryButtonClass}
        >
          {catalogs.isFetching ? shellCopy.loading : operationsCopy.consultarCatalogos}
        </button>
      </form>
      <PagedResult
        ready={ready}
        sessionId={SESSION}
        query={catalogs}
        count={rows.length}
        one={operationsCopy.catalogo2}
        many={operationsCopy.catalogos}
        emptyMessage={operationsCopy.noHayCatalogosParaEsteFiltro}
      >
        <ul className="grid gap-2">
          {rows.map((item) => (
            <li key={item.id} className="break-all text-sm">
              <span className="font-semibold">{item.name}</span>
              {`. ${CATALOG_LABELS[item.catalog_code]}${operationsCopy.codigo2}${item.code}. ${item.active ? operationsCopy.activo : operationsCopy.inactivo}${operationsCopy.id2}${item.id}.`}
            </li>
          ))}
        </ul>
      </PagedResult>
    </section>
  );
}

function CatalogForm({ ready, farmId }: { ready: boolean; farmId: string }) {
  const queryClient = useQueryClient();
  const [catalogCode, setCatalogCode] = useState<CatalogCode>("ESPECIE");
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [milking, setMilking] = useState("");
  const [sale, setSale] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const create = useWrite(createCatalog);
  const created = create.isSuccess ? create.data : null;

  function submit(event: FormEvent) {
    event.preventDefault();
    if (create.isPending) return;
    if (!ready) {
      setFormError(shellCopy.missingSession);
      return;
    }
    try {
      const body = readCatalogCreate({
        catalogCode,
        code,
        name,
        milkingDestinations: milking,
        saleDestinations: sale,
      });
      setFormError(null);
      create.mutate(body, {
        onSuccess: () => {
          void queryClient.invalidateQueries({ queryKey: ["operations", farmId, "catalogs"] });
        },
      });
    } catch (error) {
      setFormError(formMessage(error));
    }
  }

  return (
    <form className={cardClass} onSubmit={submit}>
      <h2 className="text-lg font-semibold">{operationsCopy.alta}</h2>
      <p className="text-sm">{operationsCopy.postOperationsCatalogsSiNoSe}</p>
      <Field label={operationsCopy.catalogo}>
        <select
          value={catalogCode}
          onChange={(event) => setCatalogCode(event.target.value as CatalogCode)}
          className={inputClass}
        >
          {CATALOG_CODES.map((item) => (
            <option key={item} value={item}>
              {CATALOG_LABELS[item]}
            </option>
          ))}
        </select>
      </Field>
      <Field label={operationsCopy.codigo}>
        <input value={code} onChange={(event) => setCode(event.target.value)} autoComplete="off" className={inputClass} />
      </Field>
      <Field label={operationsCopy.nombre}>
        <input value={name} onChange={(event) => setName(event.target.value)} autoComplete="off" className={inputClass} />
      </Field>
      {catalogCode === "ESPECIE" ? (
        <>
          <Field label={operationsCopy.destinosQueBloqueanElOrdenoSi}>
            <input value={milking} onChange={(event) => setMilking(event.target.value)} autoComplete="off" className={inputClass} />
          </Field>
          <Field label={operationsCopy.destinosQueBloqueanLaVentaSi}>
            <input value={sale} onChange={(event) => setSale(event.target.value)} autoComplete="off" className={inputClass} />
          </Field>
        </>
      ) : null}
      <button
        type="submit"
        disabled={!ready || create.isPending}
        aria-describedby={ready ? undefined : SESSION}
        className={primaryButtonClass}
      >
        {create.isPending ? shellCopy.sending : operationsCopy.crearCatalogo}
      </button>
      <FormError message={formError} />
      <MutationNotice
        pending={create.isPending}
        paused={create.isPaused}
        error={create.isError ? create.error : null}
        success={created ? `${operationsCopy.catalogoCreado}${created.name}${operationsCopy.id}${created.id}.` : null}
      />
    </form>
  );
}
