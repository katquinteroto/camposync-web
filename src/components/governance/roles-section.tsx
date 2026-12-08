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
import {
  CONTRACT_STATUS_LABELS,
  ROLE_CODES,
  ROLE_LABELS,
  createRole,
  readEffectivePermissions,
  readRolesOverview,
  type RoleCode,
} from "@/lib/api/governance";
import { yesNo } from "@/lib/format";
import { readRoleCreate, readUserId } from "@/lib/governance-form";

export function RolesSection({ ready, farmId }: { ready: boolean; farmId: string }) {
  const roles = useQuery({
    queryKey: ["governance", farmId, "roles"],
    queryFn: ({ signal }) => readRolesOverview(signal),
    enabled: ready,
  });

  return (
    <div className="grid gap-4">
      <section className={cardClass}>
        <h2 className="text-lg font-semibold">Catálogo y asignaciones</h2>
        <p className="text-sm">GET /governance/roles de la finca en X-Farm-ID.</p>
        <QueryState
          enabled={ready}
          query={roles}
          empty={false}
          emptyMessage=""
        >
          {roles.data ? (
            <div className="grid gap-3">
              <p role="status">
                Catálogo {roles.data.catalog.length}. Asignaciones {roles.data.assignments.length}.
              </p>
              <ul className="grid gap-2">
                {roles.data.catalog.map((entry) => (
                  <li key={entry.role_code} className="text-sm">
                    <span className="font-semibold">{entry.label}</span>
                    {entry.can_alter_operational_records
                      ? " Puede cambiar registros operativos."
                      : " No cambia registros operativos."}{" "}
                    {entry.base_permissions.length} permisos base.
                  </li>
                ))}
              </ul>
              {roles.data.assignments.length === 0 ? (
                <p>No hay roles asignados en esta finca.</p>
              ) : (
                <ul className="grid gap-2">
                  {roles.data.assignments.map((assignment) => (
                    <li key={assignment.id} className="break-words text-sm">
                      {ROLE_LABELS[assignment.role_code]} para {assignment.user_id}.{" "}
                      {assignment.base_permissions.length} permisos.
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : null}
        </QueryState>
      </section>
      <RoleCreate ready={ready} farmId={farmId} />
      <EffectiveLookup ready={ready} farmId={farmId} />
    </div>
  );
}

function RoleCreate({ ready, farmId }: { ready: boolean; farmId: string }) {
  const queryClient = useQueryClient();
  const [userId, setUserId] = useState("");
  const [roleCode, setRoleCode] = useState<RoleCode>("OPERATOR");
  const [formError, setFormError] = useState<string | null>(null);
  const create = useWrite(createRole);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (create.isPending) return;
    if (!ready) {
      setFormError("Falta el token o la finca activa.");
      return;
    }
    try {
      const body = readRoleCreate(userId, roleCode);
      setFormError(null);
      create.mutate(body, {
        onSuccess: () => {
          void queryClient.invalidateQueries({ queryKey: ["governance", farmId, "roles"] });
        },
      });
    } catch (error) {
      setFormError(formMessage(error));
    }
  }

  return (
    <form className={cardClass} onSubmit={submit}>
      <h2 className="text-lg font-semibold">Asignar rol</h2>
      <p className="text-sm">POST /governance/roles con X-Idempotency-Key reutilizable.</p>
      <Field label="Id de la persona">
        <input
          value={userId}
          onChange={(event) => setUserId(event.target.value)}
          autoComplete="off"
          className={inputClass}
        />
      </Field>
      <Field label="Rol">
        <select
          value={roleCode}
          onChange={(event) => setRoleCode(event.target.value as RoleCode)}
          className={inputClass}
        >
          {ROLE_CODES.map((code) => (
            <option key={code} value={code}>
              {ROLE_LABELS[code]}
            </option>
          ))}
        </select>
      </Field>
      <button
        type="submit"
        disabled={!ready || create.isPending}
        aria-describedby={ready ? undefined : "governance-session"}
        className={primaryButtonClass}
      >
        {create.isPending ? "Enviando…" : "Asignar rol"}
      </button>
      <FormError message={formError} />
      <MutationNotice
        pending={create.isPending}
        paused={create.isPaused}
        error={create.isError ? create.error : null}
        success={
          create.isSuccess && create.data
            ? `Rol asignado: ${ROLE_LABELS[create.data.role_code]}.`
            : null
        }
      />
    </form>
  );
}

function EffectiveLookup({ ready, farmId }: { ready: boolean; farmId: string }) {
  const [draft, setDraft] = useState("");
  const [userId, setUserId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const effective = useQuery({
    queryKey: ["governance", farmId, "effective", userId],
    queryFn: ({ signal }) => readEffectivePermissions(userId ?? "", signal),
    enabled: ready && userId !== null,
  });

  function consult(event: FormEvent) {
    event.preventDefault();
    if (!ready) return;
    try {
      const next = readUserId(draft);
      setFormError(null);
      setUserId(next);
      if (userId === next) void effective.refetch();
    } catch (error) {
      setFormError(formMessage(error));
    }
  }

  return (
    <section className={cardClass}>
      <h2 className="text-lg font-semibold">Permisos efectivos</h2>
      <p className="text-sm">GET /governance/roles/effective/{"{user_id}"}.</p>
      <form className="grid gap-2" onSubmit={consult}>
        <Field label="Id de la persona">
          <input
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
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
          Consultar permisos
        </button>
        <FormError message={formError} />
      </form>
      {userId ? (
        <QueryState enabled={ready} query={effective} empty={false} emptyMessage="">
          {effective.data ? (
            <div className="grid gap-1 text-sm">
              <p role="status">
                Roles:{" "}
                {effective.data.role_codes.length === 0
                  ? "ninguno"
                  : effective.data.role_codes.map((code) => ROLE_LABELS[code]).join(", ")}
                .
              </p>
              <p>
                Puede cambiar registros operativos: {yesNo(effective.data.can_alter_operational_records)}.
              </p>
              <p>
                Contrato:{" "}
                {effective.data.contract_status
                  ? CONTRACT_STATUS_LABELS[effective.data.contract_status]
                  : "sin estado"}
                .
              </p>
              <p>Permisos efectivos: {effective.data.effective_permissions.length}.</p>
              {effective.data.exceptions.length === 0 ? (
                <p>Sin excepciones de permiso.</p>
              ) : (
                <ul>
                  {effective.data.exceptions.map((item) => (
                    <li key={`${item.permission}-${item.effect}`}>
                      {item.permission} {item.effect === "GRANT" ? "concedido" : "denegado"}
                      {item.applied ? ", aplicado" : ", no aplicado"}
                      {item.reason ? `. ${item.reason}` : ""}.
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : null}
        </QueryState>
      ) : (
        <p role="status">Escribe un UUID para consultar los permisos efectivos.</p>
      )}
    </section>
  );
}
