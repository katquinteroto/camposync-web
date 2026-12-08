"use client";

import { useState, type FormEvent } from "react";
import {
  Field,
  FormError,
  MutationNotice,
  cardClass,
  formMessage,
  inputClass,
  primaryButtonClass,
} from "@/components/api-state";
import { useWrite } from "@/components/use-write";
import { isApiError, describeApiError } from "@/lib/api/errors";
import { PUSH_STATUS_LABELS, SYNC_ACTIONS, SYNC_ACTION_LABELS, pushSync } from "@/lib/api/sync";
import { readSyncPush } from "@/lib/sync-form";
import { formatWhen } from "@/lib/format";
import { syncCopy } from "@/lib/copy/sync";
import { shellCopy } from "@/lib/copy/shell";

const SESSION = "sync-session";

export function PushSection({ ready }: { ready: boolean }) {
  const [deviceId, setDeviceId] = useState("");
  const [cursor, setCursor] = useState("");
  const [entityName, setEntityName] = useState("");
  const [action, setAction] = useState("");
  const [clientId, setClientId] = useState("");
  const [payload, setPayload] = useState("");
  const [clientTimestamp, setClientTimestamp] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const push = useWrite(pushSync);
  const sent = push.isSuccess ? push.data : null;
  const doubt = push.isError ? pushDoubt(push.error) : null;

  function submit(event: FormEvent) {
    event.preventDefault();
    if (push.isPending) return;
    if (!ready) {
      setFormError(shellCopy.missingSession);
      return;
    }
    try {
      const body = readSyncPush({
        deviceId,
        cursor,
        entityName,
        action,
        clientId,
        payload,
        clientTimestamp,
      });
      setFormError(null);
      push.mutate(body);
    } catch (error) {
      setFormError(formMessage(error));
    }
  }

  return (
    <form className={cardClass} onSubmit={submit}>
      <h2 className="text-lg font-semibold">{syncCopy.enviar}</h2>
      <p className="text-sm">{syncCopy.postSyncPushElContratoNo}</p>
      <Field label={syncCopy.dispositivo}>
        <input value={deviceId} onChange={(event) => setDeviceId(event.target.value)} autoComplete="off" className={inputClass} />
      </Field>
      <Field label={syncCopy.cursorDelDispositivo}>
        <input
          value={cursor}
          onChange={(event) => setCursor(event.target.value)}
          autoComplete="off"
          placeholder={syncCopy.n20260101t000000z}
          className={inputClass}
        />
      </Field>
      <Field label={syncCopy.entidadSiEnviasUnCambio}>
        <input value={entityName} onChange={(event) => setEntityName(event.target.value)} autoComplete="off" className={inputClass} />
      </Field>
      <Field label={syncCopy.accion}>
        <select value={action} onChange={(event) => setAction(event.target.value)} className={inputClass}>
          <option value="">{syncCopy.sinCambio}</option>
          {SYNC_ACTIONS.map((item) => (
            <option key={item} value={item}>
              {SYNC_ACTION_LABELS[item]}
            </option>
          ))}
        </select>
      </Field>
      <Field label={syncCopy.idDeCliente}>
        <input value={clientId} onChange={(event) => setClientId(event.target.value)} autoComplete="off" className={inputClass} />
      </Field>
      <Field label={syncCopy.cargaJson}>
        <textarea value={payload} onChange={(event) => setPayload(event.target.value)} rows={4} className={inputClass} />
      </Field>
      <Field label={syncCopy.fechaDelCambio}>
        <input
          value={clientTimestamp}
          onChange={(event) => setClientTimestamp(event.target.value)}
          autoComplete="off"
          placeholder={syncCopy.n20260101t000000z}
          className={inputClass}
        />
      </Field>
      <button
        type="submit"
        disabled={!ready || push.isPending}
        aria-describedby={ready ? undefined : SESSION}
        className={primaryButtonClass}
      >
        {push.isPending ? shellCopy.sending : syncCopy.enviarLote}
      </button>
      <FormError message={formError} />
      <MutationNotice
        pending={push.isPending}
        paused={push.isPaused}
        error={doubt ? null : push.isError ? push.error : null}
        success={
          sent
            ? `${syncCopy.envio}${PUSH_STATUS_LABELS[sent.status]}${syncCopy.procesados}${sent.processed_count}${syncCopy.conflictos}${sent.conflicts_count}${syncCopy.corte}${formatWhen(sent.server_timestamp)}.`
            : null
        }
      />
      {doubt ? (
        <p className="text-sm text-red-800" role="alert">
          {describeApiError(push.error)} {doubt}
        </p>) : null}</form>
  );
}

function pushDoubt(error: unknown): string | null {
  if (!isApiError(error)) return null;
  if (error.status === 503) {
    return syncCopy.elLotePuedeHaberQuedadoGuardado;
  }
  if (error.kind === "network") {
    return syncCopy.noSePudoConfirmarSiEl;
  }
  return null;
}
