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
      setFormError("Falta el token o la finca activa.");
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
      <h2 className="text-lg font-semibold">Enviar</h2>
      <p className="text-sm">
        POST /sync/push. El contrato no declara la clave de idempotencia: el botón queda bloqueado
        mientras el envío está en curso y un reintento manual usa la misma clave. La respuesta dice
        cuántos conflictos hubo. Este formulario manda un cambio, o ninguno si dejas el cambio en blanco.
      </p>
      <Field label="Dispositivo">
        <input value={deviceId} onChange={(event) => setDeviceId(event.target.value)} autoComplete="off" className={inputClass} />
      </Field>
      <Field label="Cursor del dispositivo">
        <input
          value={cursor}
          onChange={(event) => setCursor(event.target.value)}
          autoComplete="off"
          placeholder="2026-01-01T00:00:00Z"
          className={inputClass}
        />
      </Field>
      <Field label="Entidad, si envías un cambio">
        <input value={entityName} onChange={(event) => setEntityName(event.target.value)} autoComplete="off" className={inputClass} />
      </Field>
      <Field label="Acción">
        <select value={action} onChange={(event) => setAction(event.target.value)} className={inputClass}>
          <option value="">Sin cambio</option>
          {SYNC_ACTIONS.map((item) => (
            <option key={item} value={item}>
              {SYNC_ACTION_LABELS[item]}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Id de cliente">
        <input value={clientId} onChange={(event) => setClientId(event.target.value)} autoComplete="off" className={inputClass} />
      </Field>
      <Field label="Carga JSON">
        <textarea value={payload} onChange={(event) => setPayload(event.target.value)} rows={4} className={inputClass} />
      </Field>
      <Field label="Fecha del cambio">
        <input
          value={clientTimestamp}
          onChange={(event) => setClientTimestamp(event.target.value)}
          autoComplete="off"
          placeholder="2026-01-01T00:00:00Z"
          className={inputClass}
        />
      </Field>
      <button
        type="submit"
        disabled={!ready || push.isPending}
        aria-describedby={ready ? undefined : SESSION}
        className={primaryButtonClass}
      >
        {push.isPending ? "Enviando…" : "Enviar lote"}
      </button>
      <FormError message={formError} />
      <MutationNotice
        pending={push.isPending}
        paused={push.isPaused}
        error={doubt ? null : push.isError ? push.error : null}
        success={
          sent
            ? `Envío ${PUSH_STATUS_LABELS[sent.status]}. Procesados ${sent.processed_count}. Conflictos ${sent.conflicts_count}. Corte ${formatWhen(sent.server_timestamp)}.`
            : null
        }
      />
      {doubt ? (
        <p className="text-sm text-red-800" role="alert">
          {describeApiError(push.error)} {doubt}
        </p>
      ) : null}
    </form>
  );
}

function pushDoubt(error: unknown): string | null {
  if (!isApiError(error)) return null;
  if (error.status === 503) {
    return "El lote puede haber quedado guardado. El contrato no confirma si la cola lo recibió.";
  }
  if (error.kind === "network") {
    return "No se pudo confirmar si el lote llegó. Un reintento puede repetirlo, porque esta ruta no lee la clave.";
  }
  return null;
}
