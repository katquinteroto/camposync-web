import {
  ANIMAL_SEXES,
  CATALOG_CODES,
  LEAVING_STATUSES,
  REPRODUCTION_RESULTS,
  type AllocationCreateBody,
  type AnimalCreateBody,
  type AnimalSex,
  type AnimalStatusBody,
  type CatalogCreateBody,
  type EventCreateBody,
  type EventKind,
  type LeavingStatus,
  type ReproductionResult,
  type UnitCreateBody,
  type WithdrawalOperation,
} from "@/lib/api/operations";
import { optionalText, optionalUuid, requireChoice, requireDate, requireText, requireUuid } from "@/lib/fields";
import { fieldLabel, validation } from "@/lib/copy/validation";
import { centsOf, formatCents, requireScaled, splitEqualCents } from "@/lib/money";

export function readCatalogCreate(input: {
  catalogCode: string;
  code: string;
  name: string;
  milkingDestinations: string;
  saleDestinations: string;
}): CatalogCreateBody {
  const catalogCode = requireChoice(input.catalogCode, CATALOG_CODES, fieldLabel.catalog);
  const attributes: CatalogCreateBody["attributes"] = {};
  if (catalogCode === "ESPECIE") {
    const rules: Partial<Record<WithdrawalOperation, string[]>> = {};
    const milking = destinationCodes(input.milkingDestinations);
    const sale = destinationCodes(input.saleDestinations);
    if (milking.length > 0) rules.ORDENO = milking;
    if (sale.length > 0) rules.VENDIDO = sale;
    if (milking.length > 0 || sale.length > 0) attributes.withdrawal_rules = rules;
  }
  return {
    catalog_code: catalogCode,
    code: requireText(input.code, fieldLabel.code, 64),
    name: requireText(input.name, fieldLabel.name, 200),
    attributes,
  };
}

export function readUnitCreate(input: {
  catalogId: string;
  parentId: string;
  name: string;
}): UnitCreateBody {
  const parentId = optionalUuid(input.parentId, fieldLabel.parentUnit);
  return {
    catalog_id: requireUuid(input.catalogId, fieldLabel.unitType),
    ...(parentId ? { parent_id: parentId } : {}),
    name: requireText(input.name, fieldLabel.unitName, 200),
    profile: {},
  };
}

export function readAnimalCreate(input: {
  speciesId: string;
  unitId: string;
  identifier: string;
  sex: string;
}): AnimalCreateBody {
  const unitId = optionalUuid(input.unitId, fieldLabel.unit);
  return {
    species_catalog_id: requireUuid(input.speciesId, fieldLabel.species),
    ...(unitId ? { unit_id: unitId } : {}),
    identifier: requireText(input.identifier, fieldLabel.identifier, 64),
    sex: requireChoice<AnimalSex>(input.sex, ANIMAL_SEXES, fieldLabel.sex),
    profile: {},
  };
}

export function readAnimalStatus(input: { status: string; reason: string }): AnimalStatusBody {
  return {
    status: requireChoice<LeavingStatus>(
      input.status,
      LEAVING_STATUSES,
      fieldLabel.leavingStatus,
    ),
    reason: requireText(input.reason, fieldLabel.reason, 500),
  };
}

export function readEventCreate(input: {
  kind: EventKind;
  occurredOn: string;
  notes: string;
  liters: string;
  reason: string;
  result: string;
  restrictionCode: string;
  restrictionUntil: string;
  productCode: string;
}): EventCreateBody {
  const occurredOn = requireDate(input.occurredOn, fieldLabel.eventDate);
  const notes = optionalText(input.notes, 500);
  const metrics = metricsFor(input, occurredOn);
  return {
    event_kind: input.kind,
    occurred_on: occurredOn,
    metrics,
    ...(notes ? { notes } : {}),
  };
}

export function readAllocationCreate(input: {
  amount: string;
  reference: string;
  animalIds: string[];
}): AllocationCreateBody {
  if (input.animalIds.length === 0) throw new Error(validation.allocationNeedsAnimal);
  const animalIds = input.animalIds.map((id) => requireUuid(id, fieldLabel.animal));
  if (new Set(animalIds).size !== animalIds.length) {
    throw new Error(validation.allocationRepeatsAnimal);
  }
  const reference = optionalText(input.reference, 64);
  return {
    amount: requireScaled(input.amount, 2, fieldLabel.amount, false),
    basis: "IGUAL",
    animal_ids: animalIds,
    ...(reference ? { reference } : {}),
  };
}

export function previewAllocation(amount: string, animalIds: string[]): string | null {
  const filled = animalIds.map((id) => id.trim()).filter(Boolean);
  if (!amount.trim() || filled.length === 0) return null;
  try {
    const body = readAllocationCreate({ amount, reference: "", animalIds: filled });
    const shares = splitEqualCents(centsOf(body.amount), body.animal_ids.length);
    return validation.equalSplit(shares.map((share) => formatCents(share)).join(", "));
  } catch {
    return null;
  }
}

function metricsFor(
  input: {
    kind: EventKind;
    notes: string;
    liters: string;
    reason: string;
    result: string;
    restrictionCode: string;
    restrictionUntil: string;
    productCode: string;
  },
  occurredOn: string,
): Record<string, unknown> {
  if (input.kind === "ORDENO") {
    return { liters: requireScaled(input.liters, 4, fieldLabel.liters, false) };
  }
  if (input.kind === "REPRODUCCION") {
    return {
      result: requireChoice<ReproductionResult>(
        input.result,
        REPRODUCTION_RESULTS,
        fieldLabel.reproduction,
      ),
    };
  }
  const reason = optionalText(input.reason, 500);
  const notes = optionalText(input.notes, 500);
  if (!reason && !notes) throw new Error(validation.healthNeedsReason);
  const metrics: Record<string, unknown> = {};
  if (reason) metrics.reason = reason;
  const restriction = restrictionOf(input, occurredOn);
  if (restriction) metrics.restrictions = [restriction];
  return metrics;
}

function restrictionOf(
  input: { restrictionCode: string; restrictionUntil: string; productCode: string },
  occurredOn: string,
): { code: string; until: string; product_code?: string } | null {
  const code = input.restrictionCode.trim().toUpperCase();
  const until = input.restrictionUntil.trim();
  const product = input.productCode.trim();
  if (!code && !until && !product) return null;
  if (!code || code.length > 32) throw new Error(validation.destinationCode);
  const end = requireDate(until, fieldLabel.withdrawalDate);
  if (end < occurredOn) throw new Error(validation.withdrawalBeforeEvent);
  const productCode = optionalText(product, 64);
  return {
    code,
    until: end,
    ...(productCode ? { product_code: productCode } : {}),
  };
}

function destinationCodes(value: string): string[] {
  const codes = value
    .split(",")
    .map((item) => item.trim().toUpperCase())
    .filter(Boolean);
  if (codes.some((code) => code.length > 32)) throw new Error(validation.destinationTooLong);
  if (new Set(codes).size !== codes.length) throw new Error(validation.destinationRepeated);
  return codes;
}
