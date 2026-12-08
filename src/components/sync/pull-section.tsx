"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import {
  Field,
  FormError,
  QueryState,
  cardClass,
  formMessage,
  inputClass,
  secondaryButtonClass,
} from "@/components/api-state";
import {
  SYNC_ACTION_LABELS,
  SYNC_PAGE_SIZE,
  pullSync,
  type SyncPull,
  type SyncRecord,
} from "@/lib/api/sync";
import { readPullCursor } from "@/lib/sync-form";
import { formatWhen, yesNo } from "@/lib/format";
import { slowReadOptions } from "@/providers/query-provider";

const SESSION = "sync-session";

type PullPage = { offset: number; until?: string };

const FIRST_PULL_PAGE: PullPage = { offset: 0 };

export function PullSection({ ready, farmId }: { ready: boolean; farmId: string }) {
  const [draft, setDraft] = useState("");
  const [cursor, setCursor] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const pull = useInfiniteQuery({
    ...slowReadOptions,
    queryKey: ["sync", farmId, "pull", cursor],
    initialPageParam: FIRST_PULL_PAGE,
    queryFn: ({ pageParam, signal }) =>
      pullSync({
        lastSyncTimestamp: cursor ?? "",
        farmId,
        limit: SYNC_PAGE_SIZE,
        offset: pageParam.offset,
        until: pageParam.until,
        signal,
      }),
    getNextPageParam: (lastPage, pages) => nextPullPage(lastPage, pages),
    enabled: ready && cursor !== null && farmId.trim().length <= 64,
  });
  const pages = pull.data?.pages ?? [];
  const groups = mergeEntities(pages);
  const count = groups.reduce((sum, group) => sum + group.rows.length, 0);
  const cut = pages[0]?.server_timestamp ?? null;
  const more = pages.at(-1)?.has_more === true;
  const farmTooLong = farmId.trim().length > 64;

  function consult(event: FormEvent) {
    event.preventDefault();
    if (!ready || pull.isFetching) return;
    if (farmId.trim().length > 64) {
      setFormError("La finca de la consulta admite hasta 64 caracteres.");
      return;
    }
    try {
      const next = readPullCursor(draft);
      setFormError(null);
      setCursor(next);
      if (cursor === next) void pull.refetch();
    } catch (error) {
      setFormError(formMessage(error));
    }
  }

  return (
    <section className={cardClass}>
      <h2 className="text-lg font-semibold">Recibir</h2>
      <p className="text-sm">
        GET /sync/pull. El cursor es last_sync_timestamp y la finca de la consulta es la activa. Cada
        página trae hasta 20 cambios. Si hay más, se repite el corte que devolvió el servidor.
      </p>
      <form className="grid gap-2" onSubmit={consult}>
        <Field label="Cursor">
          <input
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            autoComplete="off"
            placeholder="2026-01-01T00:00:00Z"
            className={inputClass}
          />
        </Field>
        <button
          type="submit"
          disabled={!ready || pull.isFetching}
          aria-describedby={ready ? undefined : SESSION}
          className={secondaryButtonClass}
        >
          {pull.isFetching ? "Consultando…" : "Recibir cambios"}
        </button>
      </form>
      <FormError message={formError} />
      {farmTooLong ? (
        <p className="text-sm text-red-800" role="alert">
          La finca de la consulta admite hasta 64 caracteres.
        </p>
      ) : cursor === null ? (
        <p role="status">
          {ready ? "Indica el cursor para recibir los cambios." : "Falta el token o la finca activa."}
        </p>
      ) : (
      <QueryState
        enabled={ready}
        query={pull}
        empty={pull.isSuccess && count === 0}
        emptyMessage="No hay cambios después de ese cursor."
      >
        <p role="status">
          {pull.isFetching && !pull.isLoading
            ? "Consultando…"
            : `Mostrando ${count} ${count === 1 ? "cambio" : "cambios"}.`}
        </p>
        {cut ? (
          <p className="break-all text-sm" role="status">
            Corte {cut}. {formatWhen(cut)}.{" "}
            {more
              ? "Hay más páginas con este mismo corte."
              : "No hay más páginas. Ese corte es el próximo cursor."}
          </p>
        ) : null}
        <div className="grid gap-3">
          {groups.map((group) => (
            <section key={group.name} className="grid gap-2">
              <h3 className="text-base font-semibold">{group.name}</h3>
              <ul className="grid gap-2">
                {group.rows.map((row, index) => (
                  <li key={`${group.name}-${row.client_id}-${row.server_updated_at}-${index}`} className="break-all text-sm">
                    <RecordLine row={row} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
        {pull.hasNextPage ? (
          <button
            type="button"
            disabled={!ready || pull.isFetching}
            aria-describedby={ready ? undefined : SESSION}
            onClick={() => void pull.fetchNextPage()}
            className={secondaryButtonClass}
          >
            {pull.isFetching ? "Cargando…" : "Cargar más"}
          </button>
        ) : null}
      </QueryState>
      )}
    </section>
  );
}

function RecordLine({ row }: { row: SyncRecord }) {
  const payload = JSON.stringify(row.payload);
  return (
    <>
      <span className="font-semibold">{SYNC_ACTION_LABELS[row.action]}</span>
      {`. Cliente ${row.client_id}. Versión ${row.version}. Borrado: ${yesNo(row.deleted)}. `}
      {`Cliente ${formatWhen(row.client_timestamp)}. Servidor ${formatWhen(row.server_updated_at)}. `}
      {payload === "{}" ? "Carga vacía." : `Carga ${payload}.`}
    </>
  );
}

function nextPullPage(lastPage: SyncPull, pages: SyncPull[]): PullPage | undefined {
  if (!lastPage.has_more) return undefined;
  const until = pages[0]?.server_timestamp;
  if (!until) return undefined;
  return { offset: lastPage.offset + lastPage.limit, until };
}

function mergeEntities(pages: SyncPull[]): Array<{ name: string; rows: SyncRecord[] }> {
  const order: string[] = [];
  const groups = new Map<string, SyncRecord[]>();
  for (const page of pages) {
    for (const [name, rows] of Object.entries(page.entities)) {
      const current = groups.get(name);
      if (current) {
        current.push(...rows);
      } else {
        order.push(name);
        groups.set(name, [...rows]);
      }
    }
  }
  return order.map((name) => ({ name, rows: groups.get(name) ?? [] }));
}
