"use client";

import { useQueryClient } from "@tanstack/react-query";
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
import {
  DISBURSEMENT_STATUS_LABELS,
  createDisbursement,
  releaseDisbursement,
} from "@/lib/api/finance";
import { isApiError, describeApiError } from "@/lib/api/errors";
import { readDisbursementCreate, readDisbursementId } from "@/lib/finance-form";
import { formatDate, formatWhen } from "@/lib/format";

const SESSION = "finance-session";

export function DisbursementsSection({ ready, farmId }: { ready: boolean; farmId: string }) {
  return (
    <div className="grid gap-4">
      <p className="text-sm">
        El contrato registra un pago a un contrato de la finca y permite liberar uno retenido. No hay
        listado de desembolsos: queda el que acabas de enviar.
      </p>
      <DisbursementForm ready={ready} farmId={farmId} />
      <ReleaseForm ready={ready} farmId={farmId} />
    </div>
  );
}

function DisbursementForm({ ready, farmId }: { ready: boolean; farmId: string }) {
  const queryClient = useQueryClient();
  const [accountId, setAccountId] = useState("");
  const [contractId, setContractId] = useState("");
  const [amount, setAmount] = useState("");
  const [occurredOn, setOccurredOn] = useState("");
  const [reference, setReference] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const create = useWrite(createDisbursement);
  const created = create.isSuccess ? create.data : null;

  function submit(event: FormEvent) {
    event.preventDefault();
    if (create.isPending) return;
    if (!ready) {
      setFormError("Falta el token o la finca activa.");
      return;
    }
    try {
      const body = readDisbursementCreate({ accountId, contractId, amount, occurredOn, reference });
      setFormError(null);
      create.mutate(body, {
        onSuccess: () => {
          void queryClient.invalidateQueries({ queryKey: ["finance", farmId, "accounts"] });
          void queryClient.invalidateQueries({ queryKey: ["finance", farmId, "movements"] });
        },
      });
    } catch (error) {
      setFormError(formMessage(error));
    }
  }

  return (
    <form className={cardClass} onSubmit={submit}>
      <h2 className="text-lg font-semibold">Pago</h2>
      <p className="text-sm">
        POST /finance/disbursements. Exige una tarifa vigente en esa fecha. Si la finca tiene
        sincronización pendiente, el pago queda retenido y el saldo no se mueve. Si no se confirma, el
        reintento manual usa la misma clave.
      </p>
      <Field label="Id de la cuenta">
        <input value={accountId} onChange={(event) => setAccountId(event.target.value)} autoComplete="off" className={inputClass} />
      </Field>
      <Field label="Id del contrato">
        <input value={contractId} onChange={(event) => setContractId(event.target.value)} autoComplete="off" className={inputClass} />
      </Field>
      <Field label="Monto">
        <input value={amount} onChange={(event) => setAmount(event.target.value)} inputMode="decimal" autoComplete="off" className={inputClass} />
      </Field>
      <Field label="Fecha">
        <input type="date" value={occurredOn} onChange={(event) => setOccurredOn(event.target.value)} className={inputClass} />
      </Field>
      <Field label="Referencia, si aplica">
        <input value={reference} onChange={(event) => setReference(event.target.value)} autoComplete="off" className={inputClass} />
      </Field>
      <button
        type="submit"
        disabled={!ready || create.isPending}
        aria-describedby={ready ? undefined : SESSION}
        className={primaryButtonClass}
      >
        {create.isPending ? "Enviando…" : "Registrar desembolso"}
      </button>
      <FormError message={formError} />
      <MutationNotice
        pending={create.isPending}
        paused={create.isPaused}
        error={create.isError ? create.error : null}
        success={
          created
            ? `Desembolso ${created.amount} ${created.currency}. ${DISBURSEMENT_STATUS_LABELS[created.status]}. ${formatDate(created.occurred_on)}. Id ${created.id}.`
            : null
        }
      />
      {created ? (
        <p className="break-all text-sm">
          {created.balance_after ? `Saldo ${created.balance_after}. ` : "Sin movimiento de saldo. "}
          {formatWhen(created.created_at)}.
        </p>
      ) : null}
    </form>
  );
}

function ReleaseForm({ ready, farmId }: { ready: boolean; farmId: string }) {
  const queryClient = useQueryClient();
  const [disbursementId, setDisbursementId] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const release = useWrite(
    (body: { disbursementId: string }, key: string) => releaseDisbursement(body.disbursementId, key),
  );
  const released = release.isSuccess ? release.data : null;
  const doubt = release.isError ? releaseDoubt(release.error) : null;

  function submit(event: FormEvent) {
    event.preventDefault();
    if (release.isPending) return;
    if (!ready) {
      setFormError("Falta el token o la finca activa.");
      return;
    }
    try {
      const id = readDisbursementId(disbursementId);
      setFormError(null);
      release.mutate(
        { disbursementId: id },
        {
          onSuccess: () => {
            void queryClient.invalidateQueries({ queryKey: ["finance", farmId, "accounts"] });
            void queryClient.invalidateQueries({ queryKey: ["finance", farmId, "movements"] });
          },
        },
      );
    } catch (error) {
      setFormError(formMessage(error));
    }
  }

  return (
    <form className={cardClass} onSubmit={submit}>
      <h2 className="text-lg font-semibold">Liberar retenido</h2>
      <p className="text-sm">
        POST /finance/disbursements/{"{disbursement_id}"}/release. Solo aplica si sigue retenido. El
        botón queda bloqueado mientras el envío está en curso. Si la red falla después de enviarlo, o
        el API responde 409, no des por hecho que no se liberó: no hay un listado para comprobarlo.
      </p>
      <Field label="Id del desembolso">
        <input value={disbursementId} onChange={(event) => setDisbursementId(event.target.value)} autoComplete="off" className={inputClass} />
      </Field>
      <button
        type="submit"
        disabled={!ready || release.isPending}
        aria-describedby={ready ? undefined : SESSION}
        className={primaryButtonClass}
      >
        {release.isPending ? "Enviando…" : "Liberar desembolso"}
      </button>
      <FormError message={formError} />
      <MutationNotice
        pending={release.isPending}
        paused={release.isPaused}
        error={doubt ? null : release.isError ? release.error : null}
        success={
          released
            ? `Desembolso liberado. ${DISBURSEMENT_STATUS_LABELS[released.status]}. Id ${released.id}.`
            : null
        }
      />
      {doubt ? (
        <p className="text-sm text-red-800" role="alert">
          {describeApiError(release.error)} {doubt}
        </p>
      ) : null}
    </form>
  );
}

function releaseDoubt(error: unknown): string | null {
  if (!isApiError(error)) return null;
  if (error.status === 409) {
    return "Puede que la liberación ya se haya aplicado. Revisa los movimientos de la cuenta.";
  }
  if (error.kind === "network") {
    return "No se pudo confirmar si la liberación llegó al API. Si la repites y el desembolso ya no está retenido, la respuesta es 409. Revisa los movimientos de la cuenta.";
  }
  return null;
}
