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
import { useWrite } from "@/components/use-write";
import {
  APPROVAL_MODULES,
  APPROVAL_MODULE_LABELS,
  CONFLICT_STATUS_LABELS,
  GOVERNANCE_PAGE_SIZE,
  ROLE_CODES,
  ROLE_LABELS,
  readAudit,
  readConflicts,
  resolveConflict,
  saveApprovalMatrix,
  type ApprovalModule,
  type ConflictResolutionBody,
  type RoleCode,
} from "@/lib/api/governance";
import { formatWhen } from "@/lib/format";
import { readApprovalMatrix, readEntityId } from "@/lib/governance-form";
import { governanceCopy } from "@/lib/copy/governance";
import { shellCopy } from "@/lib/copy/shell";

const APPROVAL_ROLES = ROLE_CODES.filter((code) => code !== "AUDITOR");

export function ControlSection({ ready, farmId }: { ready: boolean; farmId: string }) {
  return (
    <div className="grid gap-4">
      <MatrixForm ready={ready} />
      <AuditList ready={ready} farmId={farmId} />
      <ConflictList ready={ready} farmId={farmId} />
    </div>
  );
}

function MatrixForm({ ready }: { ready: boolean }) {
  const [module, setModule] = useState<ApprovalModule>("FINANCE");
  const [cap, setCap] = useState("");
  const [role, setRole] = useState<RoleCode>("ADMIN");
  const [formError, setFormError] = useState<string | null>(null);
  const save = useWrite(saveApprovalMatrix);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (save.isPending) return;
    if (!ready) {
      setFormError(shellCopy.missingSession);
      return;
    }
    try {
      const body = readApprovalMatrix({ module, cap, role });
      setFormError(null);
      save.mutate(body);
    } catch (error) {
      setFormError(formMessage(error));
    }
  }

  return (
    <form className={cardClass} onSubmit={submit}>
      <h2 className="text-lg font-semibold">{governanceCopy.matrizDeAprobacion}</h2>
      <p className="text-sm">{governanceCopy.putGovernanceApprovalMatrixElContrato}</p>
      <Field label={governanceCopy.modulo}>
        <select
          value={module}
          onChange={(event) => setModule(event.target.value as ApprovalModule)}
          className={inputClass}
        >
          {APPROVAL_MODULES.map((item) => (
            <option key={item} value={item}>
              {APPROVAL_MODULE_LABELS[item]}
            </option>
          ))}
        </select>
      </Field>
      <Field label={governanceCopy.topeDeAprobacionAutomatica}>
        <input
          value={cap}
          onChange={(event) => setCap(event.target.value)}
          inputMode="decimal"
          autoComplete="off"
          className={inputClass}
        />
      </Field>
      <Field label={governanceCopy.rolQueApruebaPorEncimaDel}>
        <select
          value={role}
          onChange={(event) => setRole(event.target.value as RoleCode)}
          className={inputClass}
        >
          {APPROVAL_ROLES.map((code) => (
            <option key={code} value={code}>
              {ROLE_LABELS[code]}
            </option>
          ))}
        </select>
      </Field>
      <button
        type="submit"
        disabled={!ready || save.isPending}
        aria-describedby={ready ? undefined : "governance-session"}
        className={primaryButtonClass}
      >
        {save.isPending ? shellCopy.sending : governanceCopy.guardarMatriz}
      </button>
      <FormError message={formError} />
      <MutationNotice
        pending={save.isPending}
        paused={save.isPaused}
        error={save.isError ? save.error : null}
        success={
          save.isSuccess && save.data
            ? `${governanceCopy.matrizGuardadaPara}${APPROVAL_MODULE_LABELS[save.data.module]}${governanceCopy.tope}${save.data.max_amount_auto_approval}${governanceCopy.rol}${ROLE_LABELS[save.data.required_role]}.`
            : null
        }
      />
    </form>
  );
}

function AuditList({ ready, farmId }: { ready: boolean; farmId: string }) {
  const [draft, setDraft] = useState("");
  const [entityId, setEntityId] = useState<string | undefined>(undefined);
  const [formError, setFormError] = useState<string | null>(null);
  const audit = useInfiniteQuery({
    queryKey: ["governance", farmId, "audit", entityId ?? ""],
    initialPageParam: 0,
    queryFn: ({ pageParam, signal }) =>
      readAudit({
        entityId,
        limit: GOVERNANCE_PAGE_SIZE,
        offset: pageParam,
        signal,
      }),
    getNextPageParam: (lastPage, _pages, lastParam) =>
      lastPage.length < GOVERNANCE_PAGE_SIZE ? undefined : lastParam + GOVERNANCE_PAGE_SIZE,
    enabled: ready,
  });
  const rows = audit.data?.pages.flat() ?? [];

  function filter(event: FormEvent) {
    event.preventDefault();
    if (!ready) return;
    try {
      const next = readEntityId(draft);
      setFormError(null);
      setEntityId(next);
      if ((entityId ?? undefined) === next) void audit.refetch();
    } catch (error) {
      setFormError(formMessage(error));
    }
  }

  return (
    <section className={cardClass}>
      <h2 className="text-lg font-semibold">{governanceCopy.auditoria}</h2>
      <p className="text-sm">{governanceCopy.getGovernanceAuditDe20En}</p>
      <form className="grid gap-2" onSubmit={filter}>
        <Field label={governanceCopy.idDeEntidadSiQuieresFiltrar}>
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
        >{governanceCopy.filtrarAuditoria}</button>
        <FormError message={formError} />
      </form>
      <QueryState
        enabled={ready}
        query={audit}
        empty={audit.isSuccess && rows.length === 0}
        emptyMessage={governanceCopy.noHayEventosDeAuditoriaPara}
      >
        <p role="status">
          {`${governanceCopy.mostrando}${rows.length} ${rows.length === 1 ? "evento" : "eventos"}.`}
        </p>
        <ul className="grid gap-2">
          {rows.map((entry) => (
            <li key={entry.id} className="text-sm">
              <p>
                {formatWhen(entry.timestamp)}. {entry.action}. {entry.entity_name} {entry.entity_id}.
              </p>
              <details className="mt-1">
                <summary>{governanceCopy.verCargas}</summary>
                <Payload title={governanceCopy.antes} value={entry.payload_before} />
                <Payload title={governanceCopy.despues} value={entry.payload_after} />
              </details>
            </li>
          ))}
        </ul>
        {audit.hasNextPage ? (
          <button
            type="button"
            disabled={!ready || audit.isFetching}
            onClick={() => void audit.fetchNextPage()}
            className={secondaryButtonClass}
          >
            {audit.isFetchingNextPage ? shellCopy.loadingMore : shellCopy.loadMore}
          </button>) : null}</QueryState>
    </section>
  );
}

function ConflictList({ ready, farmId }: { ready: boolean; farmId: string }) {
  const queryClient = useQueryClient();
  const conflicts = useInfiniteQuery({
    queryKey: ["governance", farmId, "conflicts", "list"],
    initialPageParam: 0,
    queryFn: ({ pageParam, signal }) =>
      readConflicts({ limit: GOVERNANCE_PAGE_SIZE, offset: pageParam, signal }),
    getNextPageParam: (lastPage, _pages, lastParam) =>
      lastPage.length < GOVERNANCE_PAGE_SIZE ? undefined : lastParam + GOVERNANCE_PAGE_SIZE,
    enabled: ready,
  });
  const resolve = useWrite(
    (body: { conflictId: string; resolution: ConflictResolutionBody["resolution"] }, key: string) =>
      resolveConflict(body.conflictId, { resolution: body.resolution }, key),
  );
  const rows = conflicts.data?.pages.flat() ?? [];

  function resolveWith(conflictId: string, resolution: ConflictResolutionBody["resolution"]) {
    if (resolve.isPending) return;
    if (!ready) return;
    resolve.mutate(
      { conflictId, resolution },
      {
        onSuccess: () => {
          void queryClient.invalidateQueries({ queryKey: ["governance", farmId, "conflicts"] });
          void queryClient.invalidateQueries({ queryKey: ["governance", farmId, "audit"] });
        },
      },
    );
  }

  return (
    <section className={cardClass}>
      <h2 className="text-lg font-semibold">{governanceCopy.conflictosPendientes}</h2>
      <p className="text-sm">
        GET /governance/conflicts y POST /governance/conflicts/{"{conflict_id}"}/resolve. La misma
        clave de idempotencia cubre los reintentos de cada resolución.
      </p>
      <QueryState
        enabled={ready}
        query={conflicts}
        empty={conflicts.isSuccess && rows.length === 0}
        emptyMessage={governanceCopy.noHayConflictosPendientes}
      >
        <p role="status">
          {`${governanceCopy.mostrando}${rows.length} ${rows.length === 1 ? "conflicto" : "conflictos"}.`}
        </p>
        <ul className="grid gap-3">
          {rows.map((conflict) => (
            <li key={conflict.id} className="grid gap-2 border-t border-cs-text-primary/15 pt-3 text-sm">
              <p>
                {conflict.entity_name}. {CONFLICT_STATUS_LABELS[conflict.status]}.{" "}
                {formatWhen(conflict.created_at)}.
              </p>
              <p className="break-all">Cliente {conflict.client_id}.</p>
              <details>
                <summary>{governanceCopy.verCargas}</summary>
                <Payload title={governanceCopy.cliente} value={conflict.client_payload} />
                <Payload title={governanceCopy.servidor} value={conflict.server_payload} />
              </details>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={!ready || resolve.isPending}
                  onClick={() => resolveWith(conflict.id, "CLIENT")}
                  className={primaryButtonClass}
                >{governanceCopy.quedarseConElCliente}</button>
                <button
                  type="button"
                  disabled={!ready || resolve.isPending}
                  onClick={() => resolveWith(conflict.id, "SERVER")}
                  className={secondaryButtonClass}
                >{governanceCopy.quedarseConElServidor}</button>
              </div>
            </li>
          ))}
        </ul>
        {conflicts.hasNextPage ? (
          <button
            type="button"
            disabled={!ready || conflicts.isFetching || resolve.isPending}
            onClick={() => void conflicts.fetchNextPage()}
            className={secondaryButtonClass}
          >
            {conflicts.isFetchingNextPage ? shellCopy.loadingMore : shellCopy.loadMore}
          </button>) : null}</QueryState>
      <MutationNotice
        pending={resolve.isPending}
        paused={resolve.isPaused}
        error={resolve.isError ? resolve.error : null}
        success={
          resolve.isSuccess && resolve.data
            ? `${governanceCopy.conflictoResuelto}${CONFLICT_STATUS_LABELS[resolve.data.status]}.`
            : null
        }
      />
    </section>
  );
}

function Payload({ title, value }: { title: string; value: Record<string, unknown> | null }) {
  return (
    <div className="mt-2">
      <p className="font-semibold">{title}</p>
      {value ? (
        <pre className="overflow-x-auto whitespace-pre-wrap break-words text-xs">
          {JSON.stringify(value, null, 2)}
        </pre>
      ) : (
        <p>{governanceCopy.sinCarga}</p>
      )}
    </div>
  );
}
