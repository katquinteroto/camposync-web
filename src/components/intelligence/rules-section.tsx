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

const SESSION = "intelligence-session";

const PARAMETER_LABELS: Record<string, string> = {
  drop_ratio: "Caída",
  min_samples: "Muestras mínimas",
  recent_days: "Días recientes",
  baseline_days: "Días de base",
  lookahead_days: "Días de anticipación",
};

export function RulesSection({ ready, farmId }: { ready: boolean; farmId: string }) {
  return (
    <div className="grid gap-4">
      <p className="text-sm">
        Configuración guardada de las reglas de la finca. Guardar una regla no la evalúa.
      </p>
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
      <h2 className="text-lg font-semibold">Consulta</h2>
      <p className="text-sm">GET /intelligence/rules. Devuelve las reglas conocidas de la finca.</p>
      <button
        type="button"
        disabled={!ready || rules.isFetching}
        aria-describedby={ready ? undefined : SESSION}
        onClick={() => void rules.refetch()}
        className={secondaryButtonClass}
      >
        {rules.isFetching ? "Consultando…" : "Actualizar reglas"}
      </button>
      <QueryState
        enabled={ready}
        query={rules}
        empty={rules.isSuccess && rows.length === 0}
        emptyMessage="No hay reglas en la respuesta."
      >
        <p role="status">
          {rules.isFetching && !rules.isLoading
            ? "Consultando…"
            : `Mostrando ${rows.length} ${rows.length === 1 ? "regla" : "reglas"}.`}
        </p>
        <ul className="grid gap-2">
          {rows.map((item) => (
            <li key={item.rule_code} className="break-all text-sm">
              <span className="font-semibold">{RULE_LABELS[item.rule_code]}</span>
              {`. ${item.enabled ? "Activa." : "Inactiva."} ${item.stored ? "Guardada." : "Sin guardar."} `}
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
      setFormError("Falta el token o la finca activa.");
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
      <h2 className="text-lg font-semibold">Guardar</h2>
      <p className="text-sm">
        PUT /intelligence/rules/{"{rule_code}"}. Los parámetros que dejes en blanco no se envían. El
        retiro sanitario no admite parámetros. El contrato no declara la clave de idempotencia: el
        botón queda bloqueado durante el envío y un reintento manual usa la misma clave.
      </p>
      <Field label="Regla">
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
        <input type="checkbox" checked={enabled} onChange={(event) => setEnabled(event.target.checked)} />
        Regla activa
      </label>
      {ruleCode === "CAIDA_PRODUCCION" ? (
        <>
          <Field label="Caída, mayor que 0 y menor que 1">
            <input value={dropRatio} onChange={(event) => setDropRatio(event.target.value)} autoComplete="off" inputMode="decimal" className={inputClass} />
          </Field>
          <Field label="Muestras mínimas, de 2 a 30">
            <input value={minSamples} onChange={(event) => setMinSamples(event.target.value)} autoComplete="off" inputMode="numeric" className={inputClass} />
          </Field>
          <Field label="Días recientes, de 1 a 30">
            <input value={recentDays} onChange={(event) => setRecentDays(event.target.value)} autoComplete="off" inputMode="numeric" className={inputClass} />
          </Field>
          <Field label="Días de base, de 1 a 180">
            <input value={baselineDays} onChange={(event) => setBaselineDays(event.target.value)} autoComplete="off" inputMode="numeric" className={inputClass} />
          </Field>
        </>
      ) : null}
      {ruleCode === "TAREA_PROXIMA" ? (
        <Field label="Días de anticipación, de 0 a 30">
          <input value={lookaheadDays} onChange={(event) => setLookaheadDays(event.target.value)} autoComplete="off" inputMode="numeric" className={inputClass} />
        </Field>
      ) : null}
      {ruleCode === "RETIRO_SANITARIO" ? (
        <p className="text-sm">Esta regla no admite parámetros.</p>
      ) : null}
      <button
        type="submit"
        disabled={!ready || save.isPending}
        aria-describedby={ready ? undefined : SESSION}
        className={primaryButtonClass}
      >
        {save.isPending ? "Enviando…" : "Guardar regla"}
      </button>
      <FormError message={formError} />
      <MutationNotice
        pending={save.isPending}
        paused={save.isPaused}
        error={doubt ? null : save.isError ? save.error : null}
        success={
          saved
            ? `Regla guardada. ${RULE_LABELS[saved.rule_code]}. Activa: ${yesNo(saved.enabled)}.`
            : null
        }
      />
      {doubt ? (
        <p className="text-sm text-red-800" role="alert">
          {describeApiError(save.error)} {doubt}
        </p>
      ) : null}
    </form>
  );
}

function showParameters(value: Record<string, unknown>): string {
  const entries = Object.entries(value);
  if (entries.length === 0) return "Sin parámetros.";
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
  return "No se pudo confirmar si la regla quedó guardada. Un reintento puede repetir el guardado, porque esta ruta no lee la clave.";
}
