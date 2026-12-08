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
import { isUuid } from "@/lib/fields";
import {
  EVENT_KINDS,
  EVENT_LABELS,
  OPERATIONS_PAGE_SIZE,
  REPRODUCTION_LABELS,
  REPRODUCTION_RESULTS,
  createEvent,
  readEvents,
  type EventKind,
  type ReproductionResult,
} from "@/lib/api/operations";
import { readEventCreate } from "@/lib/operations-form";
import { formatDate, formatWhen } from "@/lib/format";
import { slowReadOptions } from "@/providers/query-provider";
import { operationsCopy } from "@/lib/copy/operations";
import { shellCopy } from "@/lib/copy/shell";

const SESSION = "operations-session";

export function EventsSection({ ready, farmId }: { ready: boolean; farmId: string }) {
  const [draft, setDraft] = useState("");
  const [animalId, setAnimalId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const events = useInfiniteQuery({
    ...slowReadOptions,
    queryKey: ["operations", farmId, "events", animalId],
    initialPageParam: 0,
    queryFn: ({ pageParam, signal }) =>
      readEvents({
        animalId: animalId ?? "",
        limit: OPERATIONS_PAGE_SIZE,
        offset: pageParam,
        signal,
      }),
    getNextPageParam: (lastPage, _pages, lastParam) =>
      nextOffset(lastPage, lastParam, OPERATIONS_PAGE_SIZE),
    enabled: ready && animalId !== null,
  });
  const rows = events.data?.pages.flat() ?? [];

  function consult(event: FormEvent) {
    event.preventDefault();
    if (!ready || events.isFetching) return;
    if (!isUuid(draft)) {
      setFormError(operationsCopy.elAnimalDebeSerUnUuid);
      return;
    }
    const next = draft.trim().toLowerCase();
    setFormError(null);
    setAnimalId(next);
    if (animalId === next) void events.refetch();
  }

  return (
    <div className="grid gap-4">
      <p className="text-sm">{operationsCopy.eventosDeUnAnimalActivoSanidad}</p>
      <section className={cardClass}>
        <h2 className="text-lg font-semibold">{operationsCopy.historial}</h2>
        <p className="text-sm">GET /operations/animals/{"{animal_id}"}/events, de 20 en 20.</p>
        <form className="grid gap-2" onSubmit={consult}>
          <Field label={operationsCopy.idDelAnimal}>
            <input value={draft} onChange={(event) => setDraft(event.target.value)} autoComplete="off" className={inputClass} />
          </Field>
          <button
            type="submit"
            disabled={!ready || events.isFetching}
            aria-describedby={ready ? undefined : SESSION}
            className={secondaryButtonClass}
          >
            {events.isFetching ? shellCopy.loading : operationsCopy.consultarEventos}
          </button>
          <FormError message={formError} />
        </form>
        {animalId ? (
          <PagedResult
            ready={ready}
            sessionId={SESSION}
            query={events}
            count={rows.length}
            one={operationsCopy.evento}
            many={operationsCopy.eventos}
            emptyMessage={operationsCopy.esteAnimalNoTieneEventos}
          >
            <ul className="grid gap-2">
              {rows.map((item) => (
                <li key={item.id} className="break-all text-sm">
                  {formatDate(item.occurred_on)}. {EVENT_LABELS[item.event_kind]}. {describeMetrics(item.event_kind, item.metrics)}
                  {item.notes ? `${operationsCopy.nota}${item.notes}.` : ""} {formatWhen(item.created_at)}.
                </li>
              ))}
            </ul>
          </PagedResult>
        ) : (
          <p role="status">{operationsCopy.escribeElUuidDelAnimalPara}</p>
        )}
      </section>
      <EventForm ready={ready} farmId={farmId} animalId={animalId} />
    </div>
  );
}

function EventForm({
  ready,
  farmId,
  animalId,
}: {
  ready: boolean;
  farmId: string;
  animalId: string | null;
}) {
  const queryClient = useQueryClient();
  const [kind, setKind] = useState<EventKind>("SANIDAD");
  const [occurredOn, setOccurredOn] = useState("");
  const [notes, setNotes] = useState("");
  const [liters, setLiters] = useState("");
  const [reason, setReason] = useState("");
  const [result, setResult] = useState<ReproductionResult>("SERVICIO");
  const [restrictionCode, setRestrictionCode] = useState("");
  const [restrictionUntil, setRestrictionUntil] = useState("");
  const [productCode, setProductCode] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const create = useWrite(
    (body: { animalId: string; event: Parameters<typeof createEvent>[1] }, key: string) =>
      createEvent(body.animalId, body.event, key),
  );
  const created = create.isSuccess ? create.data : null;

  function submit(event: FormEvent) {
    event.preventDefault();
    if (create.isPending) return;
    if (!ready) {
      setFormError(shellCopy.missingSession);
      return;
    }
    if (!animalId) {
      setFormError(operationsCopy.primeroConsultaUnAnimalValido);
      return;
    }
    try {
      const parsed = readEventCreate({
        kind,
        occurredOn,
        notes,
        liters,
        reason,
        result,
        restrictionCode,
        restrictionUntil,
        productCode,
      });
      setFormError(null);
      create.mutate(
        { animalId, event: parsed },
        {
          onSuccess: () => {
            void queryClient.invalidateQueries({ queryKey: ["operations", farmId, "events", animalId] });
          },
        },
      );
    } catch (error) {
      setFormError(formMessage(error));
    }
  }

  return (
    <form className={cardClass} onSubmit={submit}>
      <h2 className="text-lg font-semibold">{operationsCopy.registro}</h2>
      <p className="text-sm">
        POST /operations/animals/{"{animal_id}"}/events sobre el animal consultado. Si no se confirma,
        el reintento manual usa la misma clave.
      </p>
      <Field label={operationsCopy.tipo}>
        <select value={kind} onChange={(event) => setKind(event.target.value as EventKind)} className={inputClass}>
          {EVENT_KINDS.map((item) => (
            <option key={item} value={item}>
              {EVENT_LABELS[item]}
            </option>
          ))}
        </select>
      </Field>
      <Field label={operationsCopy.fecha}>
        <input type="date" value={occurredOn} onChange={(event) => setOccurredOn(event.target.value)} className={inputClass} />
      </Field>
      {kind === "ORDENO" ? (
        <Field label={operationsCopy.litros}>
          <input value={liters} onChange={(event) => setLiters(event.target.value)} inputMode="decimal" autoComplete="off" className={inputClass} />
        </Field>
      ) : null}
      {kind === "REPRODUCCION" ? (
        <Field label={operationsCopy.resultado}>
          <select value={result} onChange={(event) => setResult(event.target.value as ReproductionResult)} className={inputClass}>
            {REPRODUCTION_RESULTS.map((item) => (
              <option key={item} value={item}>
                {REPRODUCTION_LABELS[item]}
              </option>
            ))}
          </select>
        </Field>
      ) : null}
      {kind === "SANIDAD" ? (
        <>
          <Field label={operationsCopy.motivoSiNoLoEscribesEn}>
            <input value={reason} onChange={(event) => setReason(event.target.value)} autoComplete="off" className={inputClass} />
          </Field>
          <Field label={operationsCopy.codigoDeDestinoDelRetiroSi}>
            <input value={restrictionCode} onChange={(event) => setRestrictionCode(event.target.value)} autoComplete="off" className={inputClass} />
          </Field>
          <Field label={operationsCopy.elRetiroRigeHasta}>
            <input type="date" value={restrictionUntil} onChange={(event) => setRestrictionUntil(event.target.value)} className={inputClass} />
          </Field>
          <Field label={operationsCopy.codigoDeProductoDelRetiroSi}>
            <input value={productCode} onChange={(event) => setProductCode(event.target.value)} autoComplete="off" className={inputClass} />
          </Field>
        </>
      ) : null}
      <Field label={operationsCopy.notaSiAplica}>
        <input value={notes} onChange={(event) => setNotes(event.target.value)} autoComplete="off" className={inputClass} />
      </Field>
      <button
        type="submit"
        disabled={!ready || !animalId || create.isPending}
        aria-describedby={ready ? undefined : SESSION}
        className={primaryButtonClass}
      >
        {create.isPending ? shellCopy.sending : operationsCopy.registrarEvento}
      </button>
      <FormError message={formError} />
      <MutationNotice
        pending={create.isPending}
        paused={create.isPaused}
        error={create.isError ? create.error : null}
        success={created ? `${operationsCopy.eventoRegistradoId}${created.id}.` : null}
      />
    </form>
  );
}

function describeMetrics(kind: EventKind, metrics: Record<string, unknown>): string {
  if (kind === "ORDENO") {
    const liters = metricText(metrics.liters);
    return liters ? `${operationsCopy.litros2}${liters}.` : operationsCopy.sinLitros;
  }
  if (kind === "REPRODUCCION") {
    const result = metricText(metrics.result);
    const label = REPRODUCTION_RESULTS.find((item) => item === result);
    return `${operationsCopy.resultado2}${label ? REPRODUCTION_LABELS[label] : result || operationsCopy.sinDato}.`;
  }
  const reason = metricText(metrics.reason);
  const count = Array.isArray(metrics.restrictions) ? metrics.restrictions.length : 0;
  return `${reason ? `Motivo ${reason}. ` : ""}${count === 0 ? operationsCopy.sinRestricciones : `${count} restricciones.`}`;
}

function metricText(value: unknown): string {
  if (typeof value === "string" || typeof value === "number") return String(value);
  return "";
}
