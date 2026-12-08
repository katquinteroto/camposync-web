"use client";

import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import {
  Field,
  FormError,
  MutationNotice,
  QueryState,
  cardClass,
  formMessage,
  inputClass,
  primaryButtonClass,
  secondaryButtonClass,
} from "@/components/api-state";
import { nextOffset } from "@/components/paged-result";
import { useWrite } from "@/components/use-write";
import { isApiError, describeApiError } from "@/lib/api/errors";
import {
  INTELLIGENCE_PAGE_SIZE,
  TASK_STATUSES,
  TASK_STATUS_LABELS,
  createTask,
  readTasks,
  type TaskStatus,
} from "@/lib/api/intelligence";
import { readTaskCreate } from "@/lib/intelligence-form";
import { formatDate, formatWhen } from "@/lib/format";
import { slowReadOptions } from "@/providers/query-provider";

const SESSION = "intelligence-session";

export function TasksSection({ ready, farmId }: { ready: boolean; farmId: string }) {
  return (
    <div className="grid gap-4">
      <p className="text-sm">
        Tareas de la finca. El alta queda pendiente. No hay una ruta para marcarla hecha o cancelarla.
      </p>
      <TaskList ready={ready} farmId={farmId} />
      <TaskForm ready={ready} farmId={farmId} />
    </div>
  );
}

function TaskList({ ready, farmId }: { ready: boolean; farmId: string }) {
  const [draft, setDraft] = useState<"" | TaskStatus>("");
  const [status, setStatus] = useState<"" | TaskStatus>("");
  const tasks = useInfiniteQuery({
    ...slowReadOptions,
    queryKey: ["intelligence", farmId, "tasks", status],
    initialPageParam: 0,
    queryFn: ({ pageParam, signal }) =>
      readTasks({
        limit: INTELLIGENCE_PAGE_SIZE,
        offset: pageParam,
        status: status || undefined,
        signal,
      }),
    getNextPageParam: (lastPage, _pages, lastParam) =>
      nextOffset(lastPage, lastParam, INTELLIGENCE_PAGE_SIZE),
    enabled: ready,
  });
  const rows = tasks.data?.pages.flat() ?? [];

  function consult(event: FormEvent) {
    event.preventDefault();
    if (!ready || tasks.isFetching) return;
    setStatus(draft);
    if (status === draft) void tasks.refetch();
  }

  return (
    <section className={cardClass}>
      <h2 className="text-lg font-semibold">Consulta</h2>
      <p className="text-sm">GET /intelligence/tasks, de 20 en 20. Puedes filtrar por estado.</p>
      <form className="grid gap-2" onSubmit={consult}>
        <Field label="Estado">
          <select
            value={draft}
            onChange={(event) => setDraft(event.target.value as "" | TaskStatus)}
            className={inputClass}
          >
            <option value="">Todos</option>
            {TASK_STATUSES.map((item) => (
              <option key={item} value={item}>
                {TASK_STATUS_LABELS[item]}
              </option>
            ))}
          </select>
        </Field>
        <button
          type="submit"
          disabled={!ready || tasks.isFetching}
          aria-describedby={ready ? undefined : SESSION}
          className={secondaryButtonClass}
        >
          {tasks.isFetching ? "Consultando…" : "Consultar tareas"}
        </button>
      </form>
      <QueryState
        enabled={ready}
        query={tasks}
        empty={tasks.isSuccess && rows.length === 0}
        emptyMessage="Esta finca no tiene tareas con ese filtro."
      >
        <p role="status">
          {tasks.isFetching && !tasks.isLoading
            ? "Consultando…"
            : `Mostrando ${rows.length} ${rows.length === 1 ? "tarea" : "tareas"}.`}
        </p>
        <ul className="grid gap-2">
          {rows.map((item) => (
            <li key={item.id} className="break-all text-sm">
              <span className="font-semibold">{item.location}</span>
              {`. ${item.task_type}. ${TASK_STATUS_LABELS[item.status]}. Vence ${formatDate(item.due_on)}. `}
              {item.notes ? `Notas: ${item.notes}. ` : ""}
              {`${formatWhen(item.created_at)}. Id ${item.id}.`}
            </li>
          ))}
        </ul>
        {tasks.hasNextPage ? (
          <button
            type="button"
            disabled={!ready || tasks.isFetching}
            aria-describedby={ready ? undefined : SESSION}
            onClick={() => void tasks.fetchNextPage()}
            className={secondaryButtonClass}
          >
            {tasks.isFetching ? "Cargando…" : "Cargar más"}
          </button>
        ) : null}
      </QueryState>
    </section>
  );
}

function TaskForm({ ready, farmId }: { ready: boolean; farmId: string }) {
  const queryClient = useQueryClient();
  const [location, setLocation] = useState("");
  const [taskType, setTaskType] = useState("");
  const [notes, setNotes] = useState("");
  const [dueOn, setDueOn] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const create = useWrite(createTask);
  const created = create.isSuccess ? create.data : null;
  const doubt = create.isError ? writeDoubt(create.error) : null;

  function submit(event: FormEvent) {
    event.preventDefault();
    if (create.isPending) return;
    if (!ready) {
      setFormError("Falta el token o la finca activa.");
      return;
    }
    try {
      const body = readTaskCreate({ location, taskType, notes, dueOn });
      setFormError(null);
      create.mutate(body, {
        onSuccess: () => {
          void queryClient.invalidateQueries({ queryKey: ["intelligence", farmId, "tasks"] });
        },
      });
    } catch (error) {
      setFormError(formMessage(error));
    }
  }

  return (
    <form className={cardClass} onSubmit={submit}>
      <h2 className="text-lg font-semibold">Alta</h2>
      <p className="text-sm">
        POST /intelligence/tasks. El contrato no declara la clave de idempotencia. El botón queda
        bloqueado durante el envío y el reintento manual usa la misma clave.
      </p>
      <Field label="Ubicación">
        <input value={location} onChange={(event) => setLocation(event.target.value)} autoComplete="off" className={inputClass} />
      </Field>
      <Field label="Tipo">
        <input value={taskType} onChange={(event) => setTaskType(event.target.value)} autoComplete="off" className={inputClass} />
      </Field>
      <Field label="Notas, si aplican">
        <input value={notes} onChange={(event) => setNotes(event.target.value)} autoComplete="off" className={inputClass} />
      </Field>
      <Field label="Fecha">
        <input value={dueOn} onChange={(event) => setDueOn(event.target.value)} autoComplete="off" placeholder="2026-01-15" className={inputClass} />
      </Field>
      <button
        type="submit"
        disabled={!ready || create.isPending}
        aria-describedby={ready ? undefined : SESSION}
        className={primaryButtonClass}
      >
        {create.isPending ? "Enviando…" : "Crear tarea"}
      </button>
      <FormError message={formError} />
      <MutationNotice
        pending={create.isPending}
        paused={create.isPaused}
        error={doubt ? null : create.isError ? create.error : null}
        success={
          created
            ? `Tarea creada. ${TASK_STATUS_LABELS[created.status]}. Id ${created.id}.`
            : null
        }
      />
      {doubt ? (
        <p className="text-sm text-red-800" role="alert">
          {describeApiError(create.error)} {doubt}
        </p>
      ) : null}
    </form>
  );
}

function writeDoubt(error: unknown): string | null {
  if (!isApiError(error) || error.kind !== "network") return null;
  return "No se pudo confirmar si la tarea quedó creada. Un reintento puede repetirla, porque esta ruta no lee la clave.";
}
