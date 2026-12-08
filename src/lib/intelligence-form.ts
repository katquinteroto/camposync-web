import { RULE_CODES, type RuleCode, type RuleUpsertBody, type TaskCreateBody } from "@/lib/api/intelligence";
import { optionalText, requireChoice, requireDate, requireText } from "@/lib/fields";

export function readTaskCreate(input: {
  location: string;
  taskType: string;
  notes: string;
  dueOn: string;
}): TaskCreateBody {
  const notes = optionalText(input.notes, 500);
  return {
    location: requireText(input.location, "Falta la ubicación", 200),
    task_type: requireText(input.taskType, "Falta el tipo de tarea", 64),
    ...(notes ? { notes } : {}),
    due_on: requireDate(input.dueOn, "La fecha"),
  };
}

export function readRuleUpsert(input: {
  ruleCode: string;
  enabled: boolean;
  dropRatio: string;
  minSamples: string;
  recentDays: string;
  baselineDays: string;
  lookaheadDays: string;
}): RuleUpsertBody {
  const ruleCode = requireChoice(input.ruleCode, RULE_CODES, "La regla no existe");
  return {
    ruleCode,
    enabled: input.enabled,
    parameters: readParameters(ruleCode, input),
  };
}

function readParameters(
  ruleCode: RuleCode,
  input: {
    dropRatio: string;
    minSamples: string;
    recentDays: string;
    baselineDays: string;
    lookaheadDays: string;
  },
): Record<string, string | number> {
  if (ruleCode === "RETIRO_SANITARIO") return {};
  if (ruleCode === "TAREA_PROXIMA") {
    const lookahead = optionalInt(input.lookaheadDays, "Los días de anticipación", 0, 30);
    return lookahead === undefined ? {} : { lookahead_days: lookahead };
  }
  const parameters: Record<string, string | number> = {};
  const ratio = optionalRatio(input.dropRatio);
  const samples = optionalInt(input.minSamples, "Las muestras mínimas", 2, 30);
  const recent = optionalInt(input.recentDays, "Los días recientes", 1, 30);
  const baseline = optionalInt(input.baselineDays, "Los días de base", 1, 180);
  if (ratio !== undefined) parameters.drop_ratio = ratio;
  if (samples !== undefined) parameters.min_samples = samples;
  if (recent !== undefined) parameters.recent_days = recent;
  if (baseline !== undefined) parameters.baseline_days = baseline;
  return parameters;
}

function optionalInt(value: string, label: string, low: number, high: number): number | undefined {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  if (!/^\d+$/.test(trimmed)) throw new Error(`${label} debe ser un entero`);
  const parsed = Number(trimmed);
  if (parsed < low || parsed > high) throw new Error(`${label} está fuera de rango`);
  return parsed;
}

function optionalRatio(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  if (!/^(0|[1-9]\d*)(\.\d+)?$/.test(trimmed)) {
    throw new Error("La caída debe ser un decimal mayor que 0 y menor que 1");
  }
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed <= 0 || parsed >= 1) {
    throw new Error("La caída debe ser un decimal mayor que 0 y menor que 1");
  }
  return trimmed;
}
