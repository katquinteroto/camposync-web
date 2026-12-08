"use client";

import { useInfiniteQuery, useQuery, useQueryClient } from "@tanstack/react-query";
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
  CONTRACT_TYPES,
  CONTRACT_TYPE_LABELS,
  CONTRACT_STATUS_LABELS,
  GOVERNANCE_PAGE_SIZE,
  createContract,
  readContractRates,
  readContractVigencia,
  updateContractRate,
  type ContractType,
  type PermissionException,
} from "@/lib/api/governance";
import { formatDate, yesNo } from "@/lib/format";
import { readContractCreate, readContractId, readRateUpdate } from "@/lib/governance-form";
import { governanceCopy } from "@/lib/copy/governance";
import { shellCopy } from "@/lib/copy/shell";

export function ContractsSection({ ready, farmId }: { ready: boolean; farmId: string }) {
  const vigencia = useQuery({
    queryKey: ["governance", farmId, "vigencia"],
    queryFn: ({ signal }) => readContractVigencia(signal),
    enabled: ready,
  });
  const rows = vigencia.data ?? [];

  return (
    <div className="grid gap-4">
      <section className={cardClass}>
        <h2 className="text-lg font-semibold">{governanceCopy.vigencia}</h2>
        <p className="text-sm">{governanceCopy.getGovernanceContractsVigenciaDeLa}</p>
        <QueryState
          enabled={ready}
          query={vigencia}
          empty={vigencia.isSuccess && rows.length === 0}
          emptyMessage={governanceCopy.noHayContratosParaEstaFinca}
        >
          <p role="status">
            {`${governanceCopy.mostrando}${rows.length} ${rows.length === 1 ? "contrato" : "contratos"}.`}
          </p>
          <ul className="grid gap-2">
            {rows.map((item) => (
              <li key={item.contract_id} className="break-words text-sm">
                <span className="font-semibold">{CONTRACT_STATUS_LABELS[item.status]}</span>
                {" · "}
                {item.contract_id}
                {governanceCopy.persona}
                {item.user_id}
                {governanceCopy.inicio}
                {formatDate(item.start_date)}
                {governanceCopy.fin}
                {formatDate(item.end_date)}
                {governanceCopy.gracia}
                {formatDate(item.grace_until)}
                {governanceCopy.subida}
                {yesNo(item.allows_upload)}
                {governanceCopy.cambiosOperativos}
                {yesNo(item.allows_operational_changes)}
                {governanceCopy.activo}
                {yesNo(item.is_active)}.
              </li>
            ))}
          </ul>
        </QueryState>
      </section>
      <ContractCreate ready={ready} farmId={farmId} />
      <RateUpdate ready={ready} farmId={farmId} />
      <RateHistory ready={ready} farmId={farmId} />
    </div>
  );
}

function ContractCreate({ ready, farmId }: { ready: boolean; farmId: string }) {
  const queryClient = useQueryClient();
  const [userId, setUserId] = useState("");
  const [contractType, setContractType] = useState<ContractType>("MONTHLY");
  const [baseSalary, setBaseSalary] = useState("");
  const [rate, setRate] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [effectiveDate, setEffectiveDate] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [exceptions, setExceptions] = useState<PermissionException[]>([]);
  const [formError, setFormError] = useState<string | null>(null);
  const create = useWrite(createContract);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (create.isPending) return;
    if (!ready) {
      setFormError(shellCopy.missingSession);
      return;
    }
    try {
      const body = readContractCreate({
        userId,
        contractType,
        baseSalary,
        ratePerUnit: rate,
        startDate,
        endDate,
        effectiveDate,
        isActive,
        exceptions,
      });
      setFormError(null);
      create.mutate(body, {
        onSuccess: () => {
          void queryClient.invalidateQueries({ queryKey: ["governance", farmId, "vigencia"] });
        },
      });
    } catch (error) {
      setFormError(formMessage(error));
    }
  }

  return (
    <form className={cardClass} onSubmit={submit}>
      <h2 className="text-lg font-semibold">{governanceCopy.crearContrato}</h2>
      <p className="text-sm">{governanceCopy.postGovernanceContractsConUnaSola}</p>
      <Field label={governanceCopy.idDeLaPersona}>
        <input value={userId} onChange={(event) => setUserId(event.target.value)} autoComplete="off" className={inputClass} />
      </Field>
      <Field label={governanceCopy.tipo}>
        <select
          value={contractType}
          onChange={(event) => setContractType(event.target.value as ContractType)}
          className={inputClass}
        >
          {CONTRACT_TYPES.map((type) => (
            <option key={type} value={type}>
              {CONTRACT_TYPE_LABELS[type]}
            </option>
          ))}
        </select>
      </Field>
      <Field label={governanceCopy.salarioBase}>
        <input value={baseSalary} onChange={(event) => setBaseSalary(event.target.value)} inputMode="decimal" autoComplete="off" className={inputClass} />
      </Field>
      <Field label={governanceCopy.tarifaPorUnidad}>
        <input value={rate} onChange={(event) => setRate(event.target.value)} inputMode="decimal" autoComplete="off" className={inputClass} />
      </Field>
      <Field label={governanceCopy.inicio2}>
        <input type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} className={inputClass} />
      </Field>
      <Field label={governanceCopy.finSiTiene}>
        <input type="date" value={endDate} onChange={(event) => setEndDate(event.target.value)} className={inputClass} />
      </Field>
      <Field label={governanceCopy.fechaEfectivaDeLaTarifa}>
        <input type="date" value={effectiveDate} onChange={(event) => setEffectiveDate(event.target.value)} className={inputClass} />
      </Field>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={isActive} onChange={(event) => setIsActive(event.target.checked)} />{governanceCopy.contratoActivo}</label>
      <div className="grid gap-2">
        <p className="text-sm font-semibold">{governanceCopy.excepcionesDePermiso}</p>
        {exceptions.map((item, index) => (
          <div key={index} className="grid gap-2 sm:grid-cols-[1fr_8rem_auto]">
            <input
              value={item.permission}
              onChange={(event) =>
                setExceptions(exceptions.map((row, rowIndex) =>
                  rowIndex === index ? { ...row, permission: event.target.value } : row,
                ))
              }
              placeholder={governanceCopy.moduloPermiso}
              autoComplete="off"
              className={inputClass}
            />
            <select
              value={item.effect}
              onChange={(event) =>
                setExceptions(exceptions.map((row, rowIndex) =>
                  rowIndex === index
                    ? { ...row, effect: event.target.value === "DENY" ? "DENY" : "GRANT" }
                    : row,
                ))
              }
              className={inputClass}
            >
              <option value="GRANT">{governanceCopy.conceder}</option>
              <option value="DENY">{governanceCopy.denegar}</option>
            </select>
            <button
              type="button"
              className={secondaryButtonClass}
              onClick={() => setExceptions(exceptions.filter((_, rowIndex) => rowIndex !== index))}
            >{governanceCopy.quitar}</button>
          </div>
        ))}
        <button
          type="button"
          className={secondaryButtonClass}
          onClick={() => setExceptions([...exceptions, { permission: "", effect: "GRANT" }])}
        >{governanceCopy.anadirExcepcion}</button>
      </div>
      <button
        type="submit"
        disabled={!ready || create.isPending}
        aria-describedby={ready ? undefined : "governance-session"}
        className={primaryButtonClass}
      >
        {create.isPending ? shellCopy.sending : governanceCopy.crearContrato}
      </button>
      <FormError message={formError} />
      <MutationNotice
        pending={create.isPending}
        paused={create.isPaused}
        error={create.isError ? create.error : null}
        success={
          create.isSuccess && create.data
            ? `${governanceCopy.contratoCreado}${create.data.id}. ${CONTRACT_TYPE_LABELS[create.data.contract_type]}.`
            : null
        }
      />
    </form>
  );
}

function RateUpdate({ ready, farmId }: { ready: boolean; farmId: string }) {
  const queryClient = useQueryClient();
  const [contractId, setContractId] = useState("");
  const [newRate, setNewRate] = useState("");
  const [effectiveDate, setEffectiveDate] = useState("");
  const [reason, setReason] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const update = useWrite(
    (body: { contractId: string; rate: Parameters<typeof updateContractRate>[1] }, key: string) =>
      updateContractRate(body.contractId, body.rate, key),
  );

  function submit(event: FormEvent) {
    event.preventDefault();
    if (update.isPending) return;
    if (!ready) {
      setFormError(shellCopy.missingSession);
      return;
    }
    try {
      const parsed = readRateUpdate({ contractId, newRate, effectiveDate, reason });
      setFormError(null);
      update.mutate(
        { contractId: parsed.contractId, rate: parsed.body },
        {
          onSuccess: () => {
            void queryClient.invalidateQueries({
              queryKey: ["governance", farmId, "rates", parsed.contractId],
            });
          },
        },
      );
    } catch (error) {
      setFormError(formMessage(error));
    }
  }

  return (
    <form className={cardClass} onSubmit={submit}>
      <h2 className="text-lg font-semibold">{governanceCopy.cambiarTarifa}</h2>
      <p className="text-sm">PATCH /governance/contracts/{"{contract_id}"}/rate.</p>
      <Field label={governanceCopy.idDelContrato}>
        <input value={contractId} onChange={(event) => setContractId(event.target.value)} autoComplete="off" className={inputClass} />
      </Field>
      <Field label={governanceCopy.nuevaTarifa}>
        <input value={newRate} onChange={(event) => setNewRate(event.target.value)} inputMode="decimal" autoComplete="off" className={inputClass} />
      </Field>
      <Field label={governanceCopy.fechaEfectiva}>
        <input type="date" value={effectiveDate} onChange={(event) => setEffectiveDate(event.target.value)} className={inputClass} />
      </Field>
      <Field label={governanceCopy.motivoSiAplica}>
        <input value={reason} onChange={(event) => setReason(event.target.value)} autoComplete="off" className={inputClass} />
      </Field>
      <button
        type="submit"
        disabled={!ready || update.isPending}
        aria-describedby={ready ? undefined : "governance-session"}
        className={primaryButtonClass}
      >
        {update.isPending ? shellCopy.sending : governanceCopy.guardarTarifa}
      </button>
      <FormError message={formError} />
      <MutationNotice
        pending={update.isPending}
        paused={update.isPaused}
        error={update.isError ? update.error : null}
        success={
          update.isSuccess && update.data
            ? `${governanceCopy.tarifa}${update.data.rate_per_unit}${governanceCopy.desde}${formatDate(update.data.effective_date)}.`
            : null
        }
      />
    </form>
  );
}

function RateHistory({ ready, farmId }: { ready: boolean; farmId: string }) {
  const [draft, setDraft] = useState("");
  const [contractId, setContractId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const rates = useInfiniteQuery({
    queryKey: ["governance", farmId, "rates", contractId],
    initialPageParam: 0,
    queryFn: ({ pageParam, signal }) =>
      readContractRates({
        contractId: contractId ?? "",
        limit: GOVERNANCE_PAGE_SIZE,
        offset: pageParam,
        signal,
      }),
    getNextPageParam: (lastPage, _pages, lastParam) =>
      lastPage.length < GOVERNANCE_PAGE_SIZE ? undefined : lastParam + GOVERNANCE_PAGE_SIZE,
    enabled: ready && contractId !== null,
  });
  const rows = rates.data?.pages.flat() ?? [];

  function consult(event: FormEvent) {
    event.preventDefault();
    if (!ready) return;
    try {
      const next = readContractId(draft);
      setFormError(null);
      setContractId(next);
      if (contractId === next) void rates.refetch();
    } catch (error) {
      setFormError(formMessage(error));
    }
  }

  return (
    <section className={cardClass}>
      <h2 className="text-lg font-semibold">{governanceCopy.historialDeTarifas}</h2>
      <p className="text-sm">GET /governance/contracts/{"{contract_id}"}/rates.</p>
      <form className="grid gap-2" onSubmit={consult}>
        <Field label={governanceCopy.idDelContrato}>
          <input value={draft} onChange={(event) => setDraft(event.target.value)} autoComplete="off" className={inputClass} />
        </Field>
        <button
          type="submit"
          disabled={!ready}
          aria-describedby={ready ? undefined : "governance-session"}
          className={secondaryButtonClass}
        >{governanceCopy.consultarTarifas}</button>
        <FormError message={formError} />
      </form>
      {contractId ? (
        <QueryState
          enabled={ready}
          query={rates}
          empty={rates.isSuccess && rows.length === 0}
          emptyMessage={governanceCopy.esteContratoNoTieneTarifasRegistradas}
        >
          <p role="status">
            {`${governanceCopy.mostrando}${rows.length} ${rows.length === 1 ? "tarifa" : "tarifas"}.`}
          </p>
          <ul className="grid gap-2 text-sm">
            {rows.map((item) => (
              <li key={item.id}>
                {item.rate_per_unit} desde {formatDate(item.effective_date)}
                {item.reason ? `. ${item.reason}` : ""}.
              </li>
            ))}
          </ul>
          {rates.hasNextPage ? (
            <button
              type="button"
              disabled={!ready || rates.isFetching}
              onClick={() => void rates.fetchNextPage()}
              className={secondaryButtonClass}
            >
              {rates.isFetchingNextPage ? shellCopy.loadingMore : shellCopy.loadMore}
            </button>) : null}</QueryState>
      ) : (
        <p role="status">{governanceCopy.escribeElUuidDelContratoPara}</p>
      )}
    </section>
  );
}
