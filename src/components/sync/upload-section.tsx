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
import { syncCopy } from "@/lib/copy/sync";
import { shellCopy } from "@/lib/copy/shell";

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
      setFormError(shellCopy.missingSession);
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
      <h2 className="text-lg font-semibold">{syncCopy.subida}</h2>
      <p className="text-sm">{syncCopy.postSyncMediaUploadUrlPide}</p>
      <Field label={syncCopy.nombreDelArchivo}>
        <input value={fileName} onChange={(event) => setFileName(event.target.value)} autoComplete="off" className={inputClass} />
      </Field>
      <Field label={syncCopy.tipoMime}>
        <input value={mimeType} onChange={(event) => setMimeType(event.target.value)} autoComplete="off" placeholder={syncCopy.imageJpeg} className={inputClass} />
      </Field>
      <Field label={syncCopy.tipoDeEntidad}>
        <input value={entityType} onChange={(event) => setEntityType(event.target.value)} autoComplete="off" className={inputClass} />
      </Field>
      <Field label={syncCopy.idDeLaEntidad}>
        <input value={entityId} onChange={(event) => setEntityId(event.target.value)} autoComplete="off" className={inputClass} />
      </Field>
      <button
        type="submit"
        disabled={!ready || upload.isPending}
        aria-describedby={ready ? undefined : SESSION}
        className={primaryButtonClass}
      >
        {upload.isPending ? shellCopy.sending : syncCopy.pedirUrl}
      </button>
      <FormError message={formError} />
      <MutationNotice
        pending={upload.isPending}
        paused={upload.isPaused}
        error={doubt ? null : upload.isError ? upload.error : null}
        success={created ? `${syncCopy.urlListaVenceEn}${created.expires_in}${syncCopy.segundos}` : null}
      />
      {created ? (
        <p className="break-all text-sm">
          Clave {created.file_key}. URL {created.upload_url}
        </p>
      ) : null}
      {doubt ? (
        <p className="text-sm text-red-800" role="alert">
          {describeApiError(upload.error)} {doubt}
        </p>) : null}</form>
  );
}

function uploadDoubt(error: unknown): string | null {
  if (!isApiError(error) || error.kind !== "network") return null;
  return syncCopy.noSePudoConfirmarSiLa;
}
