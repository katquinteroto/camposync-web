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
import { centsOf, formatCents, requireScaled, splitEqualCents } from "@/lib/money";

export function readCatalogCreate(input: {
  catalogCode: string;
  code: string;
  name: string;
  milkingDestinations: string;
  saleDestinations: string;
}): CatalogCreateBody {
  const catalogCode = requireChoice(input.catalogCode, CATALOG_CODES, "Elige el catálogo");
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
    code: requireText(input.code, "Escribe el código", 64),
    name: requireText(input.name, "Escribe el nombre", 200),
    attributes,
  };
}

export function readUnitCreate(input: {
  catalogId: string;
  parentId: string;
  name: string;
}): UnitCreateBody {
  const parentId = optionalUuid(input.parentId, "La unidad padre");
  return {
    catalog_id: requireUuid(input.catalogId, "El tipo de unidad"),
    ...(parentId ? { parent_id: parentId } : {}),
    name: requireText(input.name, "Escribe el nombre de la unidad", 200),
    profile: {},
  };
}

export function readAnimalCreate(input: {
  speciesId: string;
  unitId: string;
  identifier: string;
  sex: string;
}): AnimalCreateBody {
  const unitId = optionalUuid(input.unitId, "La unidad");
  return {
    species_catalog_id: requireUuid(input.speciesId, "La especie"),
    ...(unitId ? { unit_id: unitId } : {}),
    identifier: requireText(input.identifier, "Escribe el identificador", 64),
    sex: requireChoice<AnimalSex>(input.sex, ANIMAL_SEXES, "Elige el sexo"),
    profile: {},
  };
}

export function readAnimalStatus(input: { status: string; reason: string }): AnimalStatusBody {
  return {
    status: requireChoice<LeavingStatus>(
      input.status,
      LEAVING_STATUSES,
      "El estado debe sacar al animal del inventario activo",
    ),
    reason: requireText(input.reason, "Escribe el motivo", 500),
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
  const occurredOn = requireDate(input.occurredOn, "La fecha del evento");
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
  if (input.animalIds.length === 0) throw new Error("El prorrateo requiere al menos un animal");
  const animalIds = input.animalIds.map((id) => requireUuid(id, "El animal"));
  if (new Set(animalIds).size !== animalIds.length) {
    throw new Error("El prorrateo no puede repetir un animal");
  }
  const reference = optionalText(input.reference, 64);
  return {
    amount: requireScaled(input.amount, 2, "El monto", false),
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
    return `Reparto igual: ${shares.map((share) => formatCents(share)).join(", ")}.`;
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
    return { liters: requireScaled(input.liters, 4, "Los litros", false) };
  }
  if (input.kind === "REPRODUCCION") {
    return {
      result: requireChoice<ReproductionResult>(
        input.result,
        REPRODUCTION_RESULTS,
        "El resultado reproductivo no es válido",
      ),
    };
  }
  const reason = optionalText(input.reason, 500);
  const notes = optionalText(input.notes, 500);
  if (!reason && !notes) throw new Error("El evento sanitario requiere un motivo");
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
  if (!code || code.length > 32) throw new Error("Escribe el código del destino");
  const end = requireDate(until, "La fecha del retiro");
  if (end < occurredOn) throw new Error("El retiro no puede terminar antes del evento");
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
  if (codes.some((code) => code.length > 32)) throw new Error("El código de destino es demasiado largo");
  if (new Set(codes).size !== codes.length) throw new Error("El retiro no puede repetir un destino");
  return codes;
}
