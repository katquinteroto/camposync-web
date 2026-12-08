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
import { isApiError, describeApiError } from "@/lib/api/errors";
import {
  RULE_CODES,
  RULE_LABELS,
  readRules,
  saveRule,
  type RuleCode,
} from "@/lib/api/intelligence";
import { readRuleUpsert } from "@/lib/intelligence-form";
import { yesNo } from "@/lib/format";
import { slowReadOptions } from "@/providers/query-provider";
import { intelligenceCopy } from "@/lib/copy/intelligence";
import { shellCopy } from "@/lib/copy/shell";

const SESSION = "intelligence-session";

const PARAMETER_LABELS: Record<string, string> = {
  drop_ratio: intelligenceCopy.caida,
  min_samples: intelligenceCopy.muestrasMinimas,
  recent_days: intelligenceCopy.diasRecientes,
  baseline_days: intelligenceCopy.diasDeBase,
  lookahead_days: intelligenceCopy.diasDeAnticipacion,
};

export function RulesSection({ ready, farmId }: { ready: boolean; farmId: string }) {
  return (
    <div className="grid gap-4">
      <p className="text-sm">{intelligenceCopy.configuracionGuardadaDeLasReglasDe}</p>
      <RuleList ready={ready} farmId={farmId} />
      <RuleForm ready={ready} farmId={farmId} />
    </div>
  );
}

function RuleList({ ready, farmId }: { ready: boolean; farmId: string }) {
  const rules = useQuery({
    ...slowReadOptions,
    queryKey: ["intelligence", farmId, "rules"],
    queryFn: ({ signal }) => readRules(signal),
    enabled: ready,
  });
  const rows = rules.data ?? [];

  return (
    <section className={cardClass}>
      <h2 className="text-lg font-semibold">{intelligenceCopy.consulta}</h2>
      <p className="text-sm">{intelligenceCopy.getIntelligenceRulesDevuelveLasReglas}</p>
      <button
        type="button"
        disabled={!ready || rules.isFetching}
        aria-describedby={ready ? undefined : SESSION}
        onClick={() => void rules.refetch()}
        className={secondaryButtonClass}
      >
        {rules.isFetching ? shellCopy.loading : intelligenceCopy.actualizarReglas}
      </button>
      <QueryState
        enabled={ready}
        query={rules}
        empty={rules.isSuccess && rows.length === 0}
        emptyMessage={intelligenceCopy.noHayReglasEnLaRespuesta}
      >
        <p role="status">
          {rules.isFetching && !rules.isLoading
            ? shellCopy.loading
            : `${intelligenceCopy.mostrando}${rows.length} ${rows.length === 1 ? "regla" : "reglas"}.`}
        </p>
        <ul className="grid gap-2">
          {rows.map((item) => (
            <li key={item.rule_code} className="break-all text-sm">
              <span className="font-semibold">{RULE_LABELS[item.rule_code]}</span>
              {`. ${item.enabled ? intelligenceCopy.activaEstado : intelligenceCopy.inactiva} ${item.stored ? intelligenceCopy.guardada : intelligenceCopy.sinGuardar} `}
              {showParameters(item.parameters)}
            </li>
          ))}
        </ul>
      </QueryState>
    </section>
  );
}

function RuleForm({ ready, farmId }: { ready: boolean; farmId: string }) {
  const queryClient = useQueryClient();
  const [ruleCode, setRuleCode] = useState<RuleCode>("CAIDA_PRODUCCION");
  const [enabled, setEnabled] = useState(true);
  const [dropRatio, setDropRatio] = useState("");
  const [minSamples, setMinSamples] = useState("");
  const [recentDays, setRecentDays] = useState("");
  const [baselineDays, setBaselineDays] = useState("");
  const [lookaheadDays, setLookaheadDays] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const save = useWrite(saveRule);
  const saved = save.isSuccess ? save.data : null;
  const doubt = save.isError ? writeDoubt(save.error) : null;

  function submit(event: FormEvent) {
    event.preventDefault();
    if (save.isPending) return;
    if (!ready) {
      setFormError(shellCopy.missingSession);
      return;
    }
    try {
      const body = readRuleUpsert({
        ruleCode,
        enabled,
        dropRatio,
        minSamples,
        recentDays,
        baselineDays,
        lookaheadDays,
      });
      setFormError(null);
      save.mutate(body, {
        onSuccess: () => {
          void queryClient.invalidateQueries({ queryKey: ["intelligence", farmId, "rules"] });
        },
      });
    } catch (error) {
      setFormError(formMessage(error));
    }
  }

  return (
    <form className={cardClass} onSubmit={submit}>
      <h2 className="text-lg font-semibold">{intelligenceCopy.guardar}</h2>
      <p className="text-sm">
        PUT /intelligence/rules/{"{rule_code}"}. Los parámetros que dejes en blanco no se envían. El
        retiro sanitario no admite parámetros. El contrato no declara la clave de idempotencia: el
        botón queda bloqueado durante el envío y un reintento manual usa la misma clave.
      </p>
      <Field label={intelligenceCopy.regla}>
        <select
          value={ruleCode}
          onChange={(event) => setRuleCode(event.target.value as RuleCode)}
          className={inputClass}
        >
          {RULE_CODES.map((item) => (
            <option key={item} value={item}>
              {RULE_LABELS[item]}
            </option>
          ))}
        </select>
      </Field>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={enabled} onChange={(event) => setEnabled(event.target.checked)} />{intelligenceCopy.reglaActiva}</label>
      {ruleCode === "CAIDA_PRODUCCION" ? (
        <>
          <Field label={intelligenceCopy.caidaMayorQue0YMenor}>
            <input value={dropRatio} onChange={(event) => setDropRatio(event.target.value)} autoComplete="off" inputMode="decimal" className={inputClass} />
          </Field>
          <Field label={intelligenceCopy.muestrasMinimasDe2A30}>
            <input value={minSamples} onChange={(event) => setMinSamples(event.target.value)} autoComplete="off" inputMode="numeric" className={inputClass} />
          </Field>
          <Field label={intelligenceCopy.diasRecientesDe1A30}>
            <input value={recentDays} onChange={(event) => setRecentDays(event.target.value)} autoComplete="off" inputMode="numeric" className={inputClass} />
          </Field>
          <Field label={intelligenceCopy.diasDeBaseDe1A}>
            <input value={baselineDays} onChange={(event) => setBaselineDays(event.target.value)} autoComplete="off" inputMode="numeric" className={inputClass} />
          </Field>
        </>
      ) : null}
      {ruleCode === "TAREA_PROXIMA" ? (
        <Field label={intelligenceCopy.diasDeAnticipacionDe0A}>
          <input value={lookaheadDays} onChange={(event) => setLookaheadDays(event.target.value)} autoComplete="off" inputMode="numeric" className={inputClass} />
        </Field>
      ) : null}
      {ruleCode === "RETIRO_SANITARIO" ? (
        <p className="text-sm">{intelligenceCopy.estaReglaNoAdmiteParametros}</p>) : null}<button
        type="submit"
        disabled={!ready || save.isPending}
        aria-describedby={ready ? undefined : SESSION}
        className={primaryButtonClass}
      >
        {save.isPending ? shellCopy.sending : intelligenceCopy.guardarRegla}
      </button>
      <FormError message={formError} />
      <MutationNotice
        pending={save.isPending}
        paused={save.isPaused}
        error={doubt ? null : save.isError ? save.error : null}
        success={
          saved
            ? `${intelligenceCopy.reglaGuardada}${RULE_LABELS[saved.rule_code]}${intelligenceCopy.activa}${yesNo(saved.enabled)}.`
            : null
        }
      />
      {doubt ? (
        <p className="text-sm text-red-800" role="alert">
          {describeApiError(save.error)} {doubt}
        </p>) : null}</form>
  );
}

function showParameters(value: Record<string, unknown>): string {
  const entries = Object.entries(value);
  if (entries.length === 0) return intelligenceCopy.sinParametros;
  return `${entries
    .map(([key, item]) => `${PARAMETER_LABELS[key] ?? key}: ${showValue(item)}`)
    .join(". ")}.`;
}

function showValue(value: unknown): string {
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  return JSON.stringify(value);
}

function writeDoubt(error: unknown): string | null {
  if (!isApiError(error) || error.kind !== "network") return null;
  return intelligenceCopy.noSePudoConfirmarSiLa;
}
