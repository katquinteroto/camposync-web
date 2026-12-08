"use client";

import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import {
  Field,
  FormError,
  MutationNotice,
  cardClass,
  formMessage,
  inputClass,
  primaryButtonClass,
  secondaryButtonClass,
} from "@/components/api-state";
import { nextOffset, PagedResult } from "@/components/paged-result";
import { useWrite } from "@/components/use-write";
import {
  ACCOUNT_KIND_LABELS,
  ACCOUNT_KINDS,
  FINANCE_PAGE_SIZE,
  createAccount,
  readAccounts,
  type AccountKind,
} from "@/lib/api/finance";
import { readAccountCreate } from "@/lib/finance-form";
import { formatWhen } from "@/lib/format";
import { slowReadOptions } from "@/providers/query-provider";
import { financeCopy } from "@/lib/copy/finance";
import { shellCopy } from "@/lib/copy/shell";

const SESSION = "finance-session";

export function AccountsSection({ ready, farmId }: { ready: boolean; farmId: string }) {
  return (
    <div className="grid gap-4">
      <p className="text-sm">{financeCopy.cuentasDeCajaOBancoDe}</p>
      <AccountList ready={ready} farmId={farmId} />
      <AccountForm ready={ready} farmId={farmId} />
    </div>
  );
}

function AccountList({ ready, farmId }: { ready: boolean; farmId: string }) {
  const accounts = useInfiniteQuery({
    ...slowReadOptions,
    queryKey: ["finance", farmId, "accounts"],
    initialPageParam: 0,
    queryFn: ({ pageParam, signal }) =>
      readAccounts({ limit: FINANCE_PAGE_SIZE, offset: pageParam, signal }),
    getNextPageParam: (lastPage, _pages, lastParam) =>
      nextOffset(lastPage, lastParam, FINANCE_PAGE_SIZE),
    enabled: ready,
  });
  const rows = accounts.data?.pages.flat() ?? [];

  return (
    <section className={cardClass}>
      <h2 className="text-lg font-semibold">{financeCopy.consulta}</h2>
      <p className="text-sm">{financeCopy.getFinanceAccountsDe20En}</p>
      <button
        type="button"
        disabled={!ready || accounts.isFetching}
        aria-describedby={ready ? undefined : SESSION}
        onClick={() => void accounts.refetch()}
        className={secondaryButtonClass}
      >
        {accounts.isFetching ? shellCopy.loading : financeCopy.actualizarCuentas}
      </button>
      <PagedResult
        ready={ready}
        sessionId={SESSION}
        query={accounts}
        count={rows.length}
        one={financeCopy.cuenta}
        many={financeCopy.cuentas}
        emptyMessage={financeCopy.estaFincaNoTieneCuentas}
      >
        <ul className="grid gap-2">
          {rows.map((item) => (
            <li key={item.id} className="break-all text-sm">
              <span className="font-semibold">{item.name}</span>
              {`. ${item.code}. ${ACCOUNT_KIND_LABELS[item.kind]}. ${item.currency}${financeCopy.saldo}${item.balance}. ${item.active ? financeCopy.activa : financeCopy.inactiva} ${formatWhen(item.created_at)}${financeCopy.id}${item.id}.`}
            </li>
          ))}
        </ul>
      </PagedResult>
    </section>
  );
}

function AccountForm({ ready, farmId }: { ready: boolean; farmId: string }) {
  const queryClient = useQueryClient();
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [kind, setKind] = useState<AccountKind>("CAJA");
  const [currency, setCurrency] = useState("COP");
  const [openingBalance, setOpeningBalance] = useState("0");
  const [active, setActive] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);
  const create = useWrite(createAccount);
  const created = create.isSuccess ? create.data : null;

  function submit(event: FormEvent) {
    event.preventDefault();
    if (create.isPending) return;
    if (!ready) {
      setFormError(shellCopy.missingSession);
      return;
    }
    try {
      const body = readAccountCreate({ code, name, kind, currency, openingBalance, active });
      setFormError(null);
      create.mutate(body, {
        onSuccess: () => {
          void queryClient.invalidateQueries({ queryKey: ["finance", farmId, "accounts"] });
        },
      });
    } catch (error) {
      setFormError(formMessage(error));
    }
  }

  return (
    <form className={cardClass} onSubmit={submit}>
      <h2 className="text-lg font-semibold">{financeCopy.alta}</h2>
      <p className="text-sm">{financeCopy.postFinanceAccountsSiNoSe}</p>
      <Field label={financeCopy.codigo}>
        <input value={code} onChange={(event) => setCode(event.target.value)} autoComplete="off" className={inputClass} />
      </Field>
      <Field label={financeCopy.nombre}>
        <input value={name} onChange={(event) => setName(event.target.value)} autoComplete="off" className={inputClass} />
      </Field>
      <Field label={financeCopy.tipo}>
        <select value={kind} onChange={(event) => setKind(event.target.value as AccountKind)} className={inputClass}>
          {ACCOUNT_KINDS.map((item) => (
            <option key={item} value={item}>
              {ACCOUNT_KIND_LABELS[item]}
            </option>
          ))}
        </select>
      </Field>
      <Field label={financeCopy.moneda}>
        <input value={currency} onChange={(event) => setCurrency(event.target.value)} autoComplete="off" className={inputClass} />
      </Field>
      <Field label={financeCopy.saldoInicial}>
        <input value={openingBalance} onChange={(event) => setOpeningBalance(event.target.value)} inputMode="decimal" autoComplete="off" className={inputClass} />
      </Field>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={active} onChange={(event) => setActive(event.target.checked)} />{financeCopy.cuentaActiva}</label>
      <button
        type="submit"
        disabled={!ready || create.isPending}
        aria-describedby={ready ? undefined : SESSION}
        className={primaryButtonClass}
      >
        {create.isPending ? shellCopy.sending : financeCopy.crearCuenta}
      </button>
      <FormError message={formError} />
      <MutationNotice
        pending={create.isPending}
        paused={create.isPaused}
        error={create.isError ? create.error : null}
        success={created ? `${financeCopy.cuentaCreada}${created.code}${financeCopy.saldo}${created.balance}${financeCopy.id}${created.id}.` : null}
      />
    </form>
  );
}
