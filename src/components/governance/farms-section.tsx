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
import { governanceCopy } from "@/lib/copy/governance";
import { shellCopy } from "@/lib/copy/shell";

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
      setFormError(governanceCopy.elIdDeLaFincaDebe);
      return;
    }
    setFormError(null);
    const normalized = next.toLowerCase();
    onLookup(normalized);
    if (requestedId === normalized) void query.refetch();
  }

  return (
    <section className={cardClass}>
      <h2 className="text-lg font-semibold">{governanceCopy.fincaActiva}</h2>
      <p className="text-sm">
        GET /governance/farms/{"{farm_id}"} usa el encabezado X-Farm-ID de la sesión. La ruta tiene
        que ser esa misma finca.
      </p>
      <form className="grid gap-2" onSubmit={consult}>
        <Field label={governanceCopy.idDeLaFinca}>
          <input
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder={isUuid(farmId) ? farmId : governanceCopy.uuidDeLaFincaActiva}
            autoComplete="off"
            className={inputClass}
          />
        </Field>
        <button
          type="submit"
          disabled={!ready}
          aria-describedby={ready ? undefined : "governance-session"}
          className={secondaryButtonClass}
        >{governanceCopy.consultarFinca}</button>
        <FormError message={formError} />
      </form>
      {requestedId === null ? (
        <p role="status">
          {ready
            ? governanceCopy.laFincaActivaNoEsUn
            : shellCopy.missingSession}
        </p>
      ) : (
        <QueryState enabled={ready} query={query} empty={false} emptyMessage="">
          {query.data ? <FarmCard farm={query.data} />: null}</QueryState>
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
        <dt className="font-semibold">{governanceCopy.nombre}</dt>
        <dd>{farm.name}</dd>
      </div>
      <div>
        <dt className="font-semibold">{governanceCopy.id}</dt>
        <dd className="break-all">{farm.id}</dd>
      </div>
      <div>
        <dt className="font-semibold">{governanceCopy.organizacion}</dt>
        <dd className="break-all">{farm.organization_id}</dd>
      </div>
      <div>
        <dt className="font-semibold">{governanceCopy.hectareas}</dt>
        <dd>{farm.hectares_total}</dd>
      </div>
      <div>
        <dt className="font-semibold">{governanceCopy.ubicacion}</dt>
        <dd>
          Longitud {longitude}. Latitud {latitude}.
        </dd>
      </div>
      <div>
        <dt className="font-semibold">{governanceCopy.creada}</dt>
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
      setFormError(shellCopy.missingSession);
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
      <h2 className="text-lg font-semibold">{governanceCopy.crearFinca}</h2>
      <p className="text-sm">{governanceCopy.postGovernanceFarmsViajaConX}</p>
      <Field label={governanceCopy.nombre}>
        <input
          value={form.name}
          onChange={(event) => setForm({ ...form, name: event.target.value })}
          autoComplete="off"
          className={inputClass}
        />
      </Field>
      <Field label={governanceCopy.hectareas}>
        <input
          value={form.hectares}
          onChange={(event) => setForm({ ...form, hectares: event.target.value })}
          inputMode="decimal"
          autoComplete="off"
          className={inputClass}
        />
      </Field>
      <Field label={governanceCopy.longitud}>
        <input
          value={form.longitude}
          onChange={(event) => setForm({ ...form, longitude: event.target.value })}
          inputMode="decimal"
          autoComplete="off"
          className={inputClass}
        />
      </Field>
      <Field label={governanceCopy.latitud}>
        <input
          value={form.latitude}
          onChange={(event) => setForm({ ...form, latitude: event.target.value })}
          inputMode="decimal"
          autoComplete="off"
          className={inputClass}
        />
      </Field>
      <fieldset className="grid gap-2">
        <legend className="text-sm font-semibold">{governanceCopy.organizacion}</legend>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="radio"
            name="organization-mode"
            checked={form.organizationMode === "nueva"}
            onChange={() => setForm({ ...form, organizationMode: "nueva" })}
          />{governanceCopy.nuevaConNombreYNit}</label>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="radio"
            name="organization-mode"
            checked={form.organizationMode === "existente"}
            onChange={() => setForm({ ...form, organizationMode: "existente" })}
          />{governanceCopy.existentePorUuid}</label>
      </fieldset>
      {form.organizationMode === "nueva" ? (
        <>
          <Field label={governanceCopy.nombreDeLaOrganizacion}>
            <input
              value={form.organizationName}
              onChange={(event) => setForm({ ...form, organizationName: event.target.value })}
              autoComplete="organization"
              className={inputClass}
            />
          </Field>
          <Field label={governanceCopy.nit}>
            <input
              value={form.taxId}
              onChange={(event) => setForm({ ...form, taxId: event.target.value })}
              autoComplete="off"
              className={inputClass}
            />
          </Field>
        </>
      ) : (
        <Field label={governanceCopy.idDeLaOrganizacion}>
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
        {create.isPending ? shellCopy.sending : governanceCopy.crearFinca}
      </button>
      <FormError message={formError} />
      <MutationNotice
        pending={create.isPending}
        paused={create.isPaused}
        error={create.isError ? create.error : null}
        success={
          created
            ? `${governanceCopy.fincaCreada}${created.name}${governanceCopy.id2}${created.id}.`
            : null
        }
      />
    </form>
  );
}
