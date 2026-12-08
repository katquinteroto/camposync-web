import { apiRequest, type ApiRequest } from "./client";
import { ApiError } from "./errors";

export const OPERATIONS_PAGE_SIZE = 20;

export const CATALOG_CODES = ["ESPECIE", "RAZA", "TIPO_UNIDAD", "CENTRO_COSTO"] as const;
export const ANIMAL_SEXES = ["MACHO", "HEMBRA", "SIN_DEFINIR"] as const;
export const ANIMAL_STATUSES = ["ACTIVO", "VENDIDO", "MUERTO", "TRANSFERIDO"] as const;
export const LEAVING_STATUSES = ["VENDIDO", "MUERTO", "TRANSFERIDO"] as const;
export const EVENT_KINDS = ["SANIDAD", "REPRODUCCION", "ORDENO"] as const;
export const REPRODUCTION_RESULTS = ["PRENEZ", "VACIA", "PARTO", "SERVICIO"] as const;
export const WITHDRAWAL_OPERATIONS = ["ORDENO", "VENDIDO"] as const;

export type CatalogCode = (typeof CATALOG_CODES)[number];
export type AnimalSex = (typeof ANIMAL_SEXES)[number];
export type AnimalStatus = (typeof ANIMAL_STATUSES)[number];
export type LeavingStatus = (typeof LEAVING_STATUSES)[number];
export type EventKind = (typeof EVENT_KINDS)[number];
export type ReproductionResult = (typeof REPRODUCTION_RESULTS)[number];
export type WithdrawalOperation = (typeof WITHDRAWAL_OPERATIONS)[number];

export const CATALOG_LABELS: Record<CatalogCode, string> = {
  ESPECIE: "Especie",
  RAZA: "Raza",
  TIPO_UNIDAD: "Tipo de unidad",
  CENTRO_COSTO: "Centro de costo",
};

export const SEX_LABELS: Record<AnimalSex, string> = {
  MACHO: "Macho",
  HEMBRA: "Hembra",
  SIN_DEFINIR: "Sin definir",
};

export const STATUS_LABELS: Record<AnimalStatus, string> = {
  ACTIVO: "Activo",
  VENDIDO: "Vendido",
  MUERTO: "Muerto",
  TRANSFERIDO: "Transferido",
};

export const EVENT_LABELS: Record<EventKind, string> = {
  SANIDAD: "Sanidad",
  REPRODUCCION: "Reproducción",
  ORDENO: "Ordeño",
};

export const REPRODUCTION_LABELS: Record<ReproductionResult, string> = {
  PRENEZ: "Preñez",
  VACIA: "Vacía",
  PARTO: "Parto",
  SERVICIO: "Servicio",
};

export type Catalog = {
  id: string;
  organization_id: string;
  catalog_code: CatalogCode;
  code: string;
  name: string;
  attributes: Record<string, unknown>;
  active: boolean;
};

export type CatalogCreateBody = {
  catalog_code: CatalogCode;
  code: string;
  name: string;
  attributes: { withdrawal_rules?: Partial<Record<WithdrawalOperation, string[]>> };
};

export type Unit = {
  id: string;
  farm_id: string;
  catalog_id: string;
  parent_id: string | null;
  name: string;
  profile: Record<string, unknown>;
  active: boolean;
};

export type UnitCreateBody = {
  catalog_id: string;
  parent_id?: string;
  name: string;
  profile: Record<string, never>;
};

export type Animal = {
  id: string;
  farm_id: string;
  unit_id: string | null;
  unit_name: string | null;
  species_catalog_id: string;
  species_name: string;
  identifier: string;
  sex: AnimalSex;
  status: AnimalStatus;
  profile: Record<string, unknown>;
  created_at: string;
};

export type AnimalCreateBody = {
  species_catalog_id: string;
  unit_id?: string;
  identifier: string;
  sex: AnimalSex;
  profile: Record<string, never>;
};

export type AnimalStatusBody = {
  status: LeavingStatus;
  reason: string;
};

export type EventRestriction = {
  code: string;
  until: string;
  product_code?: string;
};

export type EventCreateBody = {
  event_kind: EventKind;
  occurred_on: string;
  metrics: Record<string, unknown>;
  notes?: string;
};

export type AnimalEvent = {
  id: string;
  farm_id: string;
  animal_id: string;
  event_kind: EventKind;
  occurred_on: string;
  metrics: Record<string, unknown>;
  notes: string | null;
  created_at: string;
};

export type AllocationLine = {
  animal_id: string;
  share_amount: string;
};

export type Allocation = {
  id: string;
  farm_id: string;
  amount: string;
  basis: "IGUAL";
  reference: string | null;
  lines: AllocationLine[];
  created_at: string;
};

export type AllocationCreateBody = {
  amount: string;
  basis: "IGUAL";
  animal_ids: string[];
  reference?: string;
};

export function createCatalog(body: CatalogCreateBody, idempotencyKey: string): Promise<Catalog> {
  return write("/operations/catalogs", body, idempotencyKey).then(parseCatalog);
}

export function readCatalogs(input: {
  catalogCode?: CatalogCode;
  limit: number;
  offset: number;
  signal?: AbortSignal;
}): Promise<Catalog[]> {
  const path = withQuery("/operations/catalogs", {
    catalog_code: input.catalogCode,
    limit: input.limit,
    offset: input.offset,
  });
  return read(path, input.signal).then((body) => parseList(body, "/operations/catalogs", parseCatalog));
}

export function createUnit(body: UnitCreateBody, idempotencyKey: string): Promise<Unit> {
  return write("/operations/units", body, idempotencyKey).then(parseUnit);
}

export function readUnits(input: {
  limit: number;
  offset: number;
  signal?: AbortSignal;
}): Promise<Unit[]> {
  const path = withQuery("/operations/units", { limit: input.limit, offset: input.offset });
  return read(path, input.signal).then((body) => parseList(body, "/operations/units", parseUnit));
}

export function createAnimal(body: AnimalCreateBody, idempotencyKey: string): Promise<Animal> {
  return write("/operations/animals", body, idempotencyKey).then(parseAnimal);
}

export function readAnimals(input: {
  unitId?: string;
  limit: number;
  offset: number;
  signal?: AbortSignal;
}): Promise<Animal[]> {
  const path = withQuery("/operations/animals", {
    unit_id: input.unitId,
    limit: input.limit,
    offset: input.offset,
  });
  return read(path, input.signal).then((body) => parseList(body, "/operations/animals", parseAnimal));
}

export function updateAnimalStatus(
  animalId: string,
  body: AnimalStatusBody,
  idempotencyKey: string,
): Promise<Animal> {
  return write(
    `/operations/animals/${encodeURIComponent(animalId)}/status`,
    body,
    idempotencyKey,
  ).then(parseAnimal);
}

export function createEvent(
  animalId: string,
  body: EventCreateBody,
  idempotencyKey: string,
): Promise<AnimalEvent> {
  return write(
    `/operations/animals/${encodeURIComponent(animalId)}/events`,
    body,
    idempotencyKey,
  ).then(parseEvent);
}

export function readEvents(input: {
  animalId: string;
  limit: number;
  offset: number;
  signal?: AbortSignal;
}): Promise<AnimalEvent[]> {
  const path = withQuery(`/operations/animals/${encodeURIComponent(input.animalId)}/events`, {
    limit: input.limit,
    offset: input.offset,
  });
  return read(path, input.signal).then((body) =>
    parseList(body, "/operations/animals/{animal_id}/events", parseEvent),
  );
}

export function createAllocation(
  body: AllocationCreateBody,
  idempotencyKey: string,
): Promise<Allocation> {
  return write("/operations/allocations", body, idempotencyKey).then(parseAllocation);
}

export function readAllocations(input: {
  limit: number;
  offset: number;
  signal?: AbortSignal;
}): Promise<Allocation[]> {
  const path = withQuery("/operations/allocations", { limit: input.limit, offset: input.offset });
  return read(path, input.signal).then((body) =>
    parseList(body, "/operations/allocations", parseAllocation),
  );
}

function read(path: string, signal?: AbortSignal): Promise<unknown> {
  return domain({ path, signal });
}

function write(path: string, body: unknown, idempotencyKey: string): Promise<unknown> {
  return domain({
    path,
    method: "POST",
    body,
    idempotencyKey,
    requireIdempotency: true,
  });
}

function domain(request: ApiRequest): Promise<unknown> {
  return apiRequest({ includeAuth: true, includeFarmId: true, ...request });
}

function withQuery(path: string, params: Record<string, string | number | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === "") continue;
    search.set(key, String(value));
  }
  const query = search.toString();
  return query ? `${path}?${query}` : path;
}

function contract(route: string): ApiError {
  return new ApiError(0, `La respuesta de ${route} no coincide con el contrato`, "http");
}

function rec(value: unknown, route: string): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw contract(route);
  return value as Record<string, unknown>;
}

function text(row: Record<string, unknown>, key: string, route: string): string {
  const value = row[key];
  if (typeof value !== "string" || !value.trim()) throw contract(route);
  return value;
}

function optText(row: Record<string, unknown>, key: string, route: string): string | null {
  const value = row[key];
  if (value === undefined || value === null) return null;
  if (typeof value !== "string") throw contract(route);
  return value;
}

function flag(row: Record<string, unknown>, key: string, route: string): boolean {
  if (typeof row[key] !== "boolean") throw contract(route);
  return row[key] as boolean;
}

function money(row: Record<string, unknown>, key: string, route: string): string {
  const value = row[key];
  if (typeof value === "string" && value.trim()) return value.trim();
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  throw contract(route);
}

function record(row: Record<string, unknown>, key: string, route: string): Record<string, unknown> {
  const value = row[key];
  if (!value || typeof value !== "object" || Array.isArray(value)) throw contract(route);
  return value as Record<string, unknown>;
}

function oneOf<T extends string>(value: unknown, allowed: readonly T[], route: string): T {
  if (typeof value === "string" && (allowed as readonly string[]).includes(value)) return value as T;
  throw contract(route);
}

function parseList<T>(value: unknown, route: string, parseItem: (item: unknown) => T): T[] {
  if (!Array.isArray(value)) throw contract(route);
  return value.map(parseItem);
}

function parseCatalog(value: unknown): Catalog {
  const route = "/operations/catalogs";
  const row = rec(value, route);
  return {
    id: text(row, "id", route),
    organization_id: text(row, "organization_id", route),
    catalog_code: oneOf(row.catalog_code, CATALOG_CODES, route),
    code: text(row, "code", route),
    name: text(row, "name", route),
    attributes: record(row, "attributes", route),
    active: flag(row, "active", route),
  };
}

function parseUnit(value: unknown): Unit {
  const route = "/operations/units";
  const row = rec(value, route);
  return {
    id: text(row, "id", route),
    farm_id: text(row, "farm_id", route),
    catalog_id: text(row, "catalog_id", route),
    parent_id: optText(row, "parent_id", route),
    name: text(row, "name", route),
    profile: record(row, "profile", route),
    active: flag(row, "active", route),
  };
}

function parseAnimal(value: unknown): Animal {
  const route = "/operations/animals";
  const row = rec(value, route);
  return {
    id: text(row, "id", route),
    farm_id: text(row, "farm_id", route),
    unit_id: optText(row, "unit_id", route),
    unit_name: optText(row, "unit_name", route),
    species_catalog_id: text(row, "species_catalog_id", route),
    species_name: text(row, "species_name", route),
    identifier: text(row, "identifier", route),
    sex: oneOf(row.sex, ANIMAL_SEXES, route),
    status: oneOf(row.status, ANIMAL_STATUSES, route),
    profile: record(row, "profile", route),
    created_at: text(row, "created_at", route),
  };
}

function parseEvent(value: unknown): AnimalEvent {
  const route = "/operations/animals/{animal_id}/events";
  const row = rec(value, route);
  return {
    id: text(row, "id", route),
    farm_id: text(row, "farm_id", route),
    animal_id: text(row, "animal_id", route),
    event_kind: oneOf(row.event_kind, EVENT_KINDS, route),
    occurred_on: text(row, "occurred_on", route),
    metrics: record(row, "metrics", route),
    notes: optText(row, "notes", route),
    created_at: text(row, "created_at", route),
  };
}

function parseAllocation(value: unknown): Allocation {
  const route = "/operations/allocations";
  const row = rec(value, route);
  const lines = row.lines;
  if (!Array.isArray(lines)) throw contract(route);
  return {
    id: text(row, "id", route),
    farm_id: text(row, "farm_id", route),
    amount: money(row, "amount", route),
    basis: oneOf(row.basis, ["IGUAL"] as const, route),
    reference: optText(row, "reference", route),
    lines: lines.map((item) => {
      const line = rec(item, route);
      return {
        animal_id: text(line, "animal_id", route),
        share_amount: money(line, "share_amount", route),
      };
    }),
    created_at: text(row, "created_at", route),
  };
}
