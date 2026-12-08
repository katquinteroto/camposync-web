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
import { isUuid } from "@/lib/api/inventory";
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
      setFormError("El animal debe ser un UUID");
      return;
    }
    const next = draft.trim().toLowerCase();
    setFormError(null);
    setAnimalId(next);
    if (animalId === next) void events.refetch();
  }

  return (
    <div className="grid gap-4">
      <p className="text-sm">
        Eventos de un animal activo: sanidad, reproducción u ordeño. El ordeño puede quedar bloqueado
        por un retiro vigente de la especie.
      </p>
      <section className={cardClass}>
        <h2 className="text-lg font-semibold">Historial</h2>
        <p className="text-sm">GET /operations/animals/{"{animal_id}"}/events, de 20 en 20.</p>
        <form className="grid gap-2" onSubmit={consult}>
          <Field label="Id del animal">
            <input value={draft} onChange={(event) => setDraft(event.target.value)} autoComplete="off" className={inputClass} />
          </Field>
          <button
            type="submit"
            disabled={!ready || events.isFetching}
            aria-describedby={ready ? undefined : SESSION}
            className={secondaryButtonClass}
          >
            {events.isFetching ? "Consultando…" : "Consultar eventos"}
          </button>
          <FormError message={formError} />
        </form>
        {animalId ? (
          <PagedResult
            ready={ready}
            sessionId={SESSION}
            query={events}
            count={rows.length}
            one="evento"
            many="eventos"
            emptyMessage="Este animal no tiene eventos."
          >
            <ul className="grid gap-2">
              {rows.map((item) => (
                <li key={item.id} className="break-all text-sm">
                  {formatDate(item.occurred_on)}. {EVENT_LABELS[item.event_kind]}. {describeMetrics(item.event_kind, item.metrics)}
                  {item.notes ? ` Nota ${item.notes}.` : ""} {formatWhen(item.created_at)}.
                </li>
              ))}
            </ul>
          </PagedResult>
        ) : (
          <p role="status">Escribe el UUID del animal para ver sus eventos.</p>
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
      setFormError("Falta el token o la finca activa.");
      return;
    }
    if (!animalId) {
      setFormError("Primero consulta un animal válido.");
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
      <h2 className="text-lg font-semibold">Registro</h2>
      <p className="text-sm">
        POST /operations/animals/{"{animal_id}"}/events sobre el animal consultado. Si no se confirma,
        el reintento manual usa la misma clave.
      </p>
      <Field label="Tipo">
        <select value={kind} onChange={(event) => setKind(event.target.value as EventKind)} className={inputClass}>
          {EVENT_KINDS.map((item) => (
            <option key={item} value={item}>
              {EVENT_LABELS[item]}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Fecha">
        <input type="date" value={occurredOn} onChange={(event) => setOccurredOn(event.target.value)} className={inputClass} />
      </Field>
      {kind === "ORDENO" ? (
        <Field label="Litros">
          <input value={liters} onChange={(event) => setLiters(event.target.value)} inputMode="decimal" autoComplete="off" className={inputClass} />
        </Field>
      ) : null}
      {kind === "REPRODUCCION" ? (
        <Field label="Resultado">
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
          <Field label="Motivo, si no lo escribes en la nota">
            <input value={reason} onChange={(event) => setReason(event.target.value)} autoComplete="off" className={inputClass} />
          </Field>
          <Field label="Código de destino del retiro, si aplica">
            <input value={restrictionCode} onChange={(event) => setRestrictionCode(event.target.value)} autoComplete="off" className={inputClass} />
          </Field>
          <Field label="El retiro rige hasta">
            <input type="date" value={restrictionUntil} onChange={(event) => setRestrictionUntil(event.target.value)} className={inputClass} />
          </Field>
          <Field label="Código de producto del retiro, si aplica">
            <input value={productCode} onChange={(event) => setProductCode(event.target.value)} autoComplete="off" className={inputClass} />
          </Field>
        </>
      ) : null}
      <Field label="Nota, si aplica">
        <input value={notes} onChange={(event) => setNotes(event.target.value)} autoComplete="off" className={inputClass} />
      </Field>
      <button
        type="submit"
        disabled={!ready || !animalId || create.isPending}
        aria-describedby={ready ? undefined : SESSION}
        className={primaryButtonClass}
      >
        {create.isPending ? "Enviando…" : "Registrar evento"}
      </button>
      <FormError message={formError} />
      <MutationNotice
        pending={create.isPending}
        paused={create.isPaused}
        error={create.isError ? create.error : null}
        success={created ? `Evento registrado. Id ${created.id}.` : null}
      />
    </form>
  );
}

function describeMetrics(kind: EventKind, metrics: Record<string, unknown>): string {
  if (kind === "ORDENO") {
    const liters = metricText(metrics.liters);
    return liters ? `Litros ${liters}.` : "Sin litros.";
  }
  if (kind === "REPRODUCCION") {
    const result = metricText(metrics.result);
    const label = REPRODUCTION_RESULTS.find((item) => item === result);
    return `Resultado ${label ? REPRODUCTION_LABELS[label] : result || "sin dato"}.`;
  }
  const reason = metricText(metrics.reason);
  const count = Array.isArray(metrics.restrictions) ? metrics.restrictions.length : 0;
  return `${reason ? `Motivo ${reason}. ` : ""}${count === 0 ? "Sin restricciones." : `${count} restricciones.`}`;
}

function metricText(value: unknown): string {
  if (typeof value === "string" || typeof value === "number") return String(value);
  return "";
}
