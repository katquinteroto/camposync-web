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
  ANIMAL_SEXES,
  LEAVING_STATUSES,
  OPERATIONS_PAGE_SIZE,
  SEX_LABELS,
  STATUS_LABELS,
  createAnimal,
  readAnimals,
  updateAnimalStatus,
  type AnimalSex,
  type LeavingStatus,
} from "@/lib/api/operations";
import { readAnimalCreate, readAnimalStatus } from "@/lib/operations-form";
import { formatWhen } from "@/lib/format";
import { slowReadOptions } from "@/providers/query-provider";

const SESSION = "operations-session";

export function AnimalsSection({ ready, farmId }: { ready: boolean; farmId: string }) {
  return (
    <div className="grid gap-4">
      <p className="text-sm">
        Animales de la finca. La especie tiene que ser un catálogo ESPECIE activo. La unidad, si la
        indicas, tiene que ser de esta finca. El alta queda activo.
      </p>
      <AnimalList ready={ready} farmId={farmId} />
      <AnimalForm ready={ready} farmId={farmId} />
      <StatusForm ready={ready} farmId={farmId} />
    </div>
  );
}

function AnimalList({ ready, farmId }: { ready: boolean; farmId: string }) {
  const [draft, setDraft] = useState("");
  const [unitId, setUnitId] = useState<string | undefined>(undefined);
  const [formError, setFormError] = useState<string | null>(null);
  const animals = useInfiniteQuery({
    ...slowReadOptions,
    queryKey: ["operations", farmId, "animals", unitId ?? ""],
    initialPageParam: 0,
    queryFn: ({ pageParam, signal }) =>
      readAnimals({ unitId, limit: OPERATIONS_PAGE_SIZE, offset: pageParam, signal }),
    getNextPageParam: (lastPage, _pages, lastParam) =>
      nextOffset(lastPage, lastParam, OPERATIONS_PAGE_SIZE),
    enabled: ready,
  });
  const rows = animals.data?.pages.flat() ?? [];

  function consult(event: FormEvent) {
    event.preventDefault();
    if (!ready || animals.isFetching) return;
    const next = draft.trim();
    if (next && !isUuid(next)) {
      setFormError("La unidad debe ser un UUID");
      return;
    }
    const normalized = next ? next.toLowerCase() : undefined;
    setFormError(null);
    setUnitId(normalized);
    if (unitId === normalized) void animals.refetch();
  }

  return (
    <section className={cardClass}>
      <h2 className="text-lg font-semibold">Consulta</h2>
      <p className="text-sm">GET /operations/animals, de 20 en 20. El filtro por unidad es opcional.</p>
      <form className="grid gap-2" onSubmit={consult}>
        <Field label="Id de la unidad, si quieres filtrar">
          <input value={draft} onChange={(event) => setDraft(event.target.value)} autoComplete="off" className={inputClass} />
        </Field>
        <button
          type="submit"
          disabled={!ready || animals.isFetching}
          aria-describedby={ready ? undefined : SESSION}
          className={secondaryButtonClass}
        >
          {animals.isFetching ? "Consultando…" : "Consultar animales"}
        </button>
        <FormError message={formError} />
      </form>
      <PagedResult
        ready={ready}
        sessionId={SESSION}
        query={animals}
        count={rows.length}
        one="animal"
        many="animales"
        emptyMessage="No hay animales para este filtro."
      >
        <ul className="grid gap-2">
          {rows.map((item) => (
            <li key={item.id} className="break-all text-sm">
              <span className="font-semibold">{item.identifier}</span>
              {`. ${item.species_name}. ${SEX_LABELS[item.sex]}. ${STATUS_LABELS[item.status]}. ${item.unit_name ? `Unidad ${item.unit_name}.` : "Sin unidad."} ${formatWhen(item.created_at)}. Id ${item.id}.`}
            </li>
          ))}
        </ul>
      </PagedResult>
    </section>
  );
}

function AnimalForm({ ready, farmId }: { ready: boolean; farmId: string }) {
  const queryClient = useQueryClient();
  const [speciesId, setSpeciesId] = useState("");
  const [unitId, setUnitId] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [sex, setSex] = useState<AnimalSex>("SIN_DEFINIR");
  const [formError, setFormError] = useState<string | null>(null);
  const create = useWrite(createAnimal);
  const created = create.isSuccess ? create.data : null;

  function submit(event: FormEvent) {
    event.preventDefault();
    if (create.isPending) return;
    if (!ready) {
      setFormError("Falta el token o la finca activa.");
      return;
    }
    try {
      const body = readAnimalCreate({ speciesId, unitId, identifier, sex });
      setFormError(null);
      create.mutate(body, {
        onSuccess: () => {
          void queryClient.invalidateQueries({ queryKey: ["operations", farmId, "animals"] });
        },
      });
    } catch (error) {
      setFormError(formMessage(error));
    }
  }

  return (
    <form className={cardClass} onSubmit={submit}>
      <h2 className="text-lg font-semibold">Alta</h2>
      <p className="text-sm">POST /operations/animals. Si no se confirma, el reintento manual usa la misma clave.</p>
      <Field label="Id de la especie">
        <input value={speciesId} onChange={(event) => setSpeciesId(event.target.value)} autoComplete="off" className={inputClass} />
      </Field>
      <Field label="Id de la unidad, si aplica">
        <input value={unitId} onChange={(event) => setUnitId(event.target.value)} autoComplete="off" className={inputClass} />
      </Field>
      <Field label="Identificador">
        <input value={identifier} onChange={(event) => setIdentifier(event.target.value)} autoComplete="off" className={inputClass} />
      </Field>
      <Field label="Sexo">
        <select value={sex} onChange={(event) => setSex(event.target.value as AnimalSex)} className={inputClass}>
          {ANIMAL_SEXES.map((item) => (
            <option key={item} value={item}>
              {SEX_LABELS[item]}
            </option>
          ))}
        </select>
      </Field>
      <button
        type="submit"
        disabled={!ready || create.isPending}
        aria-describedby={ready ? undefined : SESSION}
        className={primaryButtonClass}
      >
        {create.isPending ? "Enviando…" : "Registrar animal"}
      </button>
      <FormError message={formError} />
      <MutationNotice
        pending={create.isPending}
        paused={create.isPaused}
        error={create.isError ? create.error : null}
        success={created ? `Animal registrado: ${created.identifier}. Id ${created.id}.` : null}
      />
    </form>
  );
}

function StatusForm({ ready, farmId }: { ready: boolean; farmId: string }) {
  const queryClient = useQueryClient();
  const [animalId, setAnimalId] = useState("");
  const [status, setStatus] = useState<LeavingStatus>("VENDIDO");
  const [reason, setReason] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const update = useWrite(
    (body: { animalId: string; status: Parameters<typeof readAnimalStatus>[0] }, key: string) =>
      updateAnimalStatus(body.animalId, readAnimalStatus(body.status), key),
  );
  const updated = update.isSuccess ? update.data : null;

  function submit(event: FormEvent) {
    event.preventDefault();
    if (update.isPending) return;
    if (!ready) {
      setFormError("Falta el token o la finca activa.");
      return;
    }
    try {
      if (!isUuid(animalId)) throw new Error("El animal debe ser un UUID");
      const parsed = readAnimalStatus({ status, reason });
      setFormError(null);
      update.mutate(
        { animalId: animalId.trim().toLowerCase(), status: { status: parsed.status, reason: parsed.reason } },
        {
          onSuccess: () => {
            void queryClient.invalidateQueries({ queryKey: ["operations", farmId, "animals"] });
          },
        },
      );
    } catch (error) {
      setFormError(formMessage(error));
    }
  }

  return (
    <form className={cardClass} onSubmit={submit}>
      <h2 className="text-lg font-semibold">Salida del inventario</h2>
      <p className="text-sm">
        POST /operations/animals/{"{animal_id}"}/status. El contrato no vuelve a dejar el animal
        activo. Si no se confirma, el reintento manual usa la misma clave.
      </p>
      <Field label="Id del animal">
        <input value={animalId} onChange={(event) => setAnimalId(event.target.value)} autoComplete="off" className={inputClass} />
      </Field>
      <Field label="Estado">
        <select value={status} onChange={(event) => setStatus(event.target.value as LeavingStatus)} className={inputClass}>
          {LEAVING_STATUSES.map((item) => (
            <option key={item} value={item}>
              {STATUS_LABELS[item]}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Motivo">
        <input value={reason} onChange={(event) => setReason(event.target.value)} autoComplete="off" className={inputClass} />
      </Field>
      <button
        type="submit"
        disabled={!ready || update.isPending}
        aria-describedby={ready ? undefined : SESSION}
        className={primaryButtonClass}
      >
        {update.isPending ? "Enviando…" : "Cambiar estado"}
      </button>
      <FormError message={formError} />
      <MutationNotice
        pending={update.isPending}
        paused={update.isPaused}
        error={update.isError ? update.error : null}
        success={
          updated
            ? `Estado actualizado: ${updated.identifier}. ${STATUS_LABELS[updated.status]}.`
            : null
        }
      />
    </form>
  );
}
