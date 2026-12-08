"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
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
import { useWrite } from "@/components/use-write";
import { createFarm, readFarm } from "@/lib/api/governance";
import { isUuid } from "@/lib/fields";
import { formatWhen } from "@/lib/format";
import { readFarmCreate, type FarmCreateInput } from "@/lib/governance-form";

export function FarmsSection({ ready, farmId }: { ready: boolean; farmId: string }) {
  const [lookupId, setLookupId] = useState<string | null>(null);
  const requestedId = lookupId ?? (isUuid(farmId) ? farmId : null);
  const farm = useQuery({
    queryKey: ["governance", farmId, "farm", requestedId],
    queryFn: ({ signal }) => readFarm(requestedId ?? "", signal),
    enabled: ready && requestedId !== null,
  });

  return (
    <div className="grid gap-4">
      <FarmLookup
        ready={ready}
        farmId={farmId}
        requestedId={requestedId}
        onLookup={setLookupId}
        query={farm}
      />
      <FarmCreate ready={ready} farmId={farmId} />
    </div>
  );
}

function FarmLookup({
  ready,
  farmId,
  requestedId,
  onLookup,
  query,
}: {
  ready: boolean;
  farmId: string;
  requestedId: string | null;
  onLookup: (farmId: string) => void;
  query: ReturnType<typeof useQuery<Awaited<ReturnType<typeof readFarm>>>>;
}) {
  const [draft, setDraft] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  function consult(event: FormEvent) {
    event.preventDefault();
    if (!ready) return;
    const next = (draft.trim() || farmId).trim();
    if (!isUuid(next)) {
      setFormError("El id de la finca debe ser un UUID");
      return;
    }
    setFormError(null);
    const normalized = next.toLowerCase();
    onLookup(normalized);
    if (requestedId === normalized) void query.refetch();
  }

  return (
    <section className={cardClass}>
      <h2 className="text-lg font-semibold">Finca activa</h2>
      <p className="text-sm">
        GET /governance/farms/{"{farm_id}"} usa el encabezado X-Farm-ID de la sesión. La ruta tiene
        que ser esa misma finca.
      </p>
      <form className="grid gap-2" onSubmit={consult}>
        <Field label="Id de la finca">
          <input
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder={isUuid(farmId) ? farmId : "UUID de la finca activa"}
            autoComplete="off"
            className={inputClass}
          />
        </Field>
        <button
          type="submit"
          disabled={!ready}
          aria-describedby={ready ? undefined : "governance-session"}
          className={secondaryButtonClass}
        >
          Consultar finca
        </button>
        <FormError message={formError} />
      </form>
      {requestedId === null ? (
        <p role="status">
          {ready
            ? "La finca activa no es un UUID, así que esta consulta no aplica."
            : "Falta el token o la finca activa."}
        </p>
      ) : (
        <QueryState enabled={ready} query={query} empty={false} emptyMessage="">
          {query.data ? <FarmCard farm={query.data} /> : null}
        </QueryState>
      )}
    </section>
  );
}

function FarmCard({ farm }: { farm: Awaited<ReturnType<typeof readFarm>> }) {
  const [longitude, latitude] = farm.location_gis.coordinates;
  return (
    <>
    <p role="status">{farm.name}.</p>
    <dl className="grid gap-1 text-sm">
      <div>
        <dt className="font-semibold">Nombre</dt>
        <dd>{farm.name}</dd>
      </div>
      <div>
        <dt className="font-semibold">Id</dt>
        <dd className="break-all">{farm.id}</dd>
      </div>
      <div>
        <dt className="font-semibold">Organización</dt>
        <dd className="break-all">{farm.organization_id}</dd>
      </div>
      <div>
        <dt className="font-semibold">Hectáreas</dt>
        <dd>{farm.hectares_total}</dd>
      </div>
      <div>
        <dt className="font-semibold">Ubicación</dt>
        <dd>
          Longitud {longitude}. Latitud {latitude}.
        </dd>
      </div>
      <div>
        <dt className="font-semibold">Creada</dt>
        <dd>{formatWhen(farm.created_at)}</dd>
      </div>
    </dl>
    </>
  );
}

function FarmCreate({ ready, farmId }: { ready: boolean; farmId: string }) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<FarmCreateInput>({
    name: "",
    hectares: "",
    longitude: "",
    latitude: "",
    organizationMode: "nueva",
    organizationId: "",
    organizationName: "",
    taxId: "",
  });
  const [formError, setFormError] = useState<string | null>(null);
  const create = useWrite(createFarm);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (create.isPending) return;
    if (!ready) {
      setFormError("Falta el token o la finca activa.");
      return;
    }
    try {
      const body = readFarmCreate(form);
      setFormError(null);
      create.mutate(body, {
        onSuccess: () => {
          void queryClient.invalidateQueries({ queryKey: ["governance", farmId] });
        },
      });
    } catch (error) {
      setFormError(formMessage(error));
    }
  }

  const created = create.isSuccess ? create.data : null;

  return (
    <form className={cardClass} onSubmit={submit}>
      <h2 className="text-lg font-semibold">Crear finca</h2>
      <p className="text-sm">
        POST /governance/farms viaja con X-Farm-ID y una X-Idempotency-Key estable. El id nuevo no
        reemplaza el token.
      </p>
      <Field label="Nombre">
        <input
          value={form.name}
          onChange={(event) => setForm({ ...form, name: event.target.value })}
          autoComplete="off"
          className={inputClass}
        />
      </Field>
      <Field label="Hectáreas">
        <input
          value={form.hectares}
          onChange={(event) => setForm({ ...form, hectares: event.target.value })}
          inputMode="decimal"
          autoComplete="off"
          className={inputClass}
        />
      </Field>
      <Field label="Longitud">
        <input
          value={form.longitude}
          onChange={(event) => setForm({ ...form, longitude: event.target.value })}
          inputMode="decimal"
          autoComplete="off"
          className={inputClass}
        />
      </Field>
      <Field label="Latitud">
        <input
          value={form.latitude}
          onChange={(event) => setForm({ ...form, latitude: event.target.value })}
          inputMode="decimal"
          autoComplete="off"
          className={inputClass}
        />
      </Field>
      <fieldset className="grid gap-2">
        <legend className="text-sm font-semibold">Organización</legend>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="radio"
            name="organization-mode"
            checked={form.organizationMode === "nueva"}
            onChange={() => setForm({ ...form, organizationMode: "nueva" })}
          />
          Nueva, con nombre y NIT
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="radio"
            name="organization-mode"
            checked={form.organizationMode === "existente"}
            onChange={() => setForm({ ...form, organizationMode: "existente" })}
          />
          Existente, por UUID
        </label>
      </fieldset>
      {form.organizationMode === "nueva" ? (
        <>
          <Field label="Nombre de la organización">
            <input
              value={form.organizationName}
              onChange={(event) => setForm({ ...form, organizationName: event.target.value })}
              autoComplete="organization"
              className={inputClass}
            />
          </Field>
          <Field label="NIT">
            <input
              value={form.taxId}
              onChange={(event) => setForm({ ...form, taxId: event.target.value })}
              autoComplete="off"
              className={inputClass}
            />
          </Field>
        </>
      ) : (
        <Field label="Id de la organización">
          <input
            value={form.organizationId}
            onChange={(event) => setForm({ ...form, organizationId: event.target.value })}
            autoComplete="off"
            className={inputClass}
          />
        </Field>
      )}
      <button
        type="submit"
        disabled={!ready || create.isPending}
        aria-describedby={ready ? undefined : "governance-session"}
        className={primaryButtonClass}
      >
        {create.isPending ? "Enviando…" : "Crear finca"}
      </button>
      <FormError message={formError} />
      <MutationNotice
        pending={create.isPending}
        paused={create.isPaused}
        error={create.isError ? create.error : null}
        success={
          created
            ? `Finca creada: ${created.name}. Id ${created.id}.`
            : null
        }
      />
    </form>
  );
}
