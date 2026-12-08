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
import { createUploadUrl } from "@/lib/api/sync";
import { readUploadUrl } from "@/lib/sync-form";

const SESSION = "sync-session";

export function UploadSection({ ready }: { ready: boolean }) {
  const [fileName, setFileName] = useState("");
  const [mimeType, setMimeType] = useState("");
  const [entityType, setEntityType] = useState("");
  const [entityId, setEntityId] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const upload = useWrite(createUploadUrl);
  const created = upload.isSuccess ? upload.data : null;
  const doubt = upload.isError ? uploadDoubt(upload.error) : null;

  function submit(event: FormEvent) {
    event.preventDefault();
    if (upload.isPending) return;
    if (!ready) {
      setFormError("Falta el token o la finca activa.");
      return;
    }
    try {
      const body = readUploadUrl({ fileName, mimeType, entityType, entityId });
      setFormError(null);
      upload.mutate(body);
    } catch (error) {
      setFormError(formMessage(error));
    }
  }

  return (
    <form className={cardClass} onSubmit={submit}>
      <h2 className="text-lg font-semibold">Subida</h2>
      <p className="text-sm">
        POST /sync/media/upload-url. Pide una URL firmada para un archivo. El contrato no sube el
        archivo. El botón queda bloqueado mientras el pedido está en curso. Un reintento crea otra URL.
      </p>
      <Field label="Nombre del archivo">
        <input value={fileName} onChange={(event) => setFileName(event.target.value)} autoComplete="off" className={inputClass} />
      </Field>
      <Field label="Tipo MIME">
        <input value={mimeType} onChange={(event) => setMimeType(event.target.value)} autoComplete="off" placeholder="image/jpeg" className={inputClass} />
      </Field>
      <Field label="Tipo de entidad">
        <input value={entityType} onChange={(event) => setEntityType(event.target.value)} autoComplete="off" className={inputClass} />
      </Field>
      <Field label="Id de la entidad">
        <input value={entityId} onChange={(event) => setEntityId(event.target.value)} autoComplete="off" className={inputClass} />
      </Field>
      <button
        type="submit"
        disabled={!ready || upload.isPending}
        aria-describedby={ready ? undefined : SESSION}
        className={primaryButtonClass}
      >
        {upload.isPending ? "Enviando…" : "Pedir URL"}
      </button>
      <FormError message={formError} />
      <MutationNotice
        pending={upload.isPending}
        paused={upload.isPaused}
        error={doubt ? null : upload.isError ? upload.error : null}
        success={created ? `URL lista. Vence en ${created.expires_in} segundos.` : null}
      />
      {created ? (
        <p className="break-all text-sm">
          Clave {created.file_key}. URL {created.upload_url}
        </p>
      ) : null}
      {doubt ? (
        <p className="text-sm text-red-800" role="alert">
          {describeApiError(upload.error)} {doubt}
        </p>
      ) : null}
    </form>
  );
}

function uploadDoubt(error: unknown): string | null {
  if (!isApiError(error) || error.kind !== "network") return null;
  return "No se pudo confirmar si la URL ya se creó. Un reintento crea otra.";
}
