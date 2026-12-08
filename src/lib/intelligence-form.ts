import { RULE_CODES, type RuleCode, type RuleUpsertBody, type TaskCreateBody } from "@/lib/api/intelligence";
import { fieldLabel, validation } from "@/lib/copy/validation";
import { optionalText, requireChoice, requireDate, requireText } from "@/lib/fields";

export function readTaskCreate(input: {
  location: string;
  taskType: string;
  notes: string;
  dueOn: string;
}): TaskCreateBody {
  const notes = optionalText(input.notes, 500);
  return {
    location: requireText(input.location, fieldLabel.location, 200),
    task_type: requireText(input.taskType, fieldLabel.taskType, 64),
    ...(notes ? { notes } : {}),
    due_on: requireDate(input.dueOn, fieldLabel.date),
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
  const ruleCode = requireChoice(input.ruleCode, RULE_CODES, fieldLabel.ruleMissing);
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
    const lookahead = optionalInt(input.lookaheadDays, fieldLabel.lookahead, 0, 30);
    return lookahead === undefined ? {} : { lookahead_days: lookahead };
  }
  const parameters: Record<string, string | number> = {};
  const ratio = optionalRatio(input.dropRatio);
  const samples = optionalInt(input.minSamples, fieldLabel.minSamples, 2, 30);
  const recent = optionalInt(input.recentDays, fieldLabel.recentDays, 1, 30);
  const baseline = optionalInt(input.baselineDays, fieldLabel.baselineDays, 1, 180);
  if (ratio !== undefined) parameters.drop_ratio = ratio;
  if (samples !== undefined) parameters.min_samples = samples;
  if (recent !== undefined) parameters.recent_days = recent;
  if (baseline !== undefined) parameters.baseline_days = baseline;
  return parameters;
}

function optionalInt(value: string, label: string, low: number, high: number): number | undefined {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  if (!/^\d+$/.test(trimmed)) throw new Error(validation.integer(label));
  const parsed = Number(trimmed);
  if (parsed < low || parsed > high) throw new Error(validation.outOfRange(label));
  return parsed;
}

function optionalRatio(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  if (!/^(0|[1-9]\d*)(\.\d+)?$/.test(trimmed)) {
    throw new Error(validation.dropRatio);
  }
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed <= 0 || parsed >= 1) {
    throw new Error(validation.dropRatio);
  }
  return trimmed;
}
