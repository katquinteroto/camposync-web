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
import { financeCopy } from "@/lib/copy/finance";
import { shellCopy } from "@/lib/copy/shell";

const SESSION = "finance-session";

export function DisbursementsSection({ ready, farmId }: { ready: boolean; farmId: string }) {
  return (
    <div className="grid gap-4">
      <p className="text-sm">{financeCopy.elContratoRegistraUnPagoA}</p>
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
      setFormError(shellCopy.missingSession);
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
      <h2 className="text-lg font-semibold">{financeCopy.pago}</h2>
      <p className="text-sm">{financeCopy.postFinanceDisbursementsExigeUnaTarifa}</p>
      <Field label={financeCopy.idDeLaCuenta}>
        <input value={accountId} onChange={(event) => setAccountId(event.target.value)} autoComplete="off" className={inputClass} />
      </Field>
      <Field label={financeCopy.idDelContrato}>
        <input value={contractId} onChange={(event) => setContractId(event.target.value)} autoComplete="off" className={inputClass} />
      </Field>
      <Field label={financeCopy.monto}>
        <input value={amount} onChange={(event) => setAmount(event.target.value)} inputMode="decimal" autoComplete="off" className={inputClass} />
      </Field>
      <Field label={financeCopy.fecha}>
        <input type="date" value={occurredOn} onChange={(event) => setOccurredOn(event.target.value)} className={inputClass} />
      </Field>
      <Field label={financeCopy.referenciaSiAplica}>
        <input value={reference} onChange={(event) => setReference(event.target.value)} autoComplete="off" className={inputClass} />
      </Field>
      <button
        type="submit"
        disabled={!ready || create.isPending}
        aria-describedby={ready ? undefined : SESSION}
        className={primaryButtonClass}
      >
        {create.isPending ? shellCopy.sending : financeCopy.registrarDesembolso}
      </button>
      <FormError message={formError} />
      <MutationNotice
        pending={create.isPending}
        paused={create.isPaused}
        error={create.isError ? create.error : null}
        success={
          created
            ? `${financeCopy.desembolso}${created.amount} ${created.currency}. ${DISBURSEMENT_STATUS_LABELS[created.status]}. ${formatDate(created.occurred_on)}${financeCopy.id}${created.id}.`
            : null
        }
      />
      {created ? (
        <p className="break-all text-sm">
          {created.balance_after ? `${financeCopy.saldo2}${created.balance_after}. ` : financeCopy.sinMovimientoDeSaldo}
          {formatWhen(created.created_at)}.
        </p>) : null}</form>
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
      setFormError(shellCopy.missingSession);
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
      <h2 className="text-lg font-semibold">{financeCopy.liberarRetenido}</h2>
      <p className="text-sm">
        POST /finance/disbursements/{"{disbursement_id}"}/release. Solo aplica si sigue retenido. El
        botón queda bloqueado mientras el envío está en curso. Si la red falla después de enviarlo, o
        el API responde 409, no des por hecho que no se liberó: no hay un listado para comprobarlo.
      </p>
      <Field label={financeCopy.idDelDesembolso}>
        <input value={disbursementId} onChange={(event) => setDisbursementId(event.target.value)} autoComplete="off" className={inputClass} />
      </Field>
      <button
        type="submit"
        disabled={!ready || release.isPending}
        aria-describedby={ready ? undefined : SESSION}
        className={primaryButtonClass}
      >
        {release.isPending ? shellCopy.sending : financeCopy.liberarDesembolso}
      </button>
      <FormError message={formError} />
      <MutationNotice
        pending={release.isPending}
        paused={release.isPaused}
        error={doubt ? null : release.isError ? release.error : null}
        success={
          released
            ? `${financeCopy.desembolsoLiberado}${DISBURSEMENT_STATUS_LABELS[released.status]}${financeCopy.id}${released.id}.`
            : null
        }
      />
      {doubt ? (
        <p className="text-sm text-red-800" role="alert">
          {describeApiError(release.error)} {doubt}
        </p>) : null}</form>
  );
}

function releaseDoubt(error: unknown): string | null {
  if (!isApiError(error)) return null;
  if (error.status === 409) {
    return financeCopy.puedeQueLaLiberacionYaSe;
  }
  if (error.kind === "network") {
    return financeCopy.noSePudoConfirmarSiLa;
  }
  return null;
}
