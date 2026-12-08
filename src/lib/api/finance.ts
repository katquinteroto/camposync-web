import { apiRequest, type ApiRequest } from "./client";
import { ApiError } from "./errors";

export const FINANCE_PAGE_SIZE = 20;

export const ACCOUNT_KINDS = ["CAJA", "BANCO"] as const;
export const MOVEMENT_DIRECTIONS = ["IN", "OUT"] as const;
export const DISBURSEMENT_STATUSES = [
  "POSTED",
  "RETENIDO_SINCRONIZACION_PENDIENTE",
  "RELEASED",
] as const;

export type AccountKind = (typeof ACCOUNT_KINDS)[number];
export type MovementDirection = (typeof MOVEMENT_DIRECTIONS)[number];
export type DisbursementStatus = (typeof DISBURSEMENT_STATUSES)[number];

export const ACCOUNT_KIND_LABELS: Record<AccountKind, string> = {
  CAJA: "Caja",
  BANCO: "Banco",
};

export const DIRECTION_LABELS: Record<MovementDirection, string> = {
  IN: "Entrada",
  OUT: "Salida",
};

export const DISBURSEMENT_STATUS_LABELS: Record<DisbursementStatus, string> = {
  POSTED: "Contabilizado",
  RETENIDO_SINCRONIZACION_PENDIENTE: "Retenido por sincronización pendiente",
  RELEASED: "Liberado",
};

export type Account = {
  id: string;
  organization_id: string;
  farm_id: string;
  code: string;
  name: string;
  kind: AccountKind;
  currency: string;
  balance: string;
  attributes: Record<string, unknown>;
  active: boolean;
  created_at: string;
};

export type AccountCreateBody = {
  code: string;
  name: string;
  kind: AccountKind;
  currency: string;
  opening_balance: string;
  attributes: Record<string, never>;
  active: boolean;
};

export type Transfer = {
  id: string;
  organization_id: string;
  source_farm_id: string;
  source_account_id: string;
  source_account_code: string;
  destination_farm_id: string;
  destination_account_id: string;
  destination_account_code: string;
  amount: string;
  currency: string;
  reference: string | null;
  note: string | null;
  occurred_on: string;
  created_at: string;
};

export type TransferCreateBody = {
  source_account_id: string;
  destination_account_id: string;
  amount: string;
  occurred_on: string;
  reference?: string;
  note?: string;
};

export type AccountMovement = {
  id: string;
  account_id: string;
  transfer_id: string | null;
  disbursement_id: string | null;
  direction: MovementDirection;
  amount: string;
  balance_after: string;
  occurred_on: string;
  created_at: string;
};

export type Disbursement = {
  id: string;
  organization_id: string;
  farm_id: string;
  account_id: string;
  contract_id: string;
  payee_user_id: string;
  amount: string;
  currency: string;
  status: DisbursementStatus;
  occurred_on: string;
  rate_effective_from: string;
  rate_effective_to: string | null;
  reference: string | null;
  authorized_by: string | null;
  balance_after: string | null;
  created_at: string;
  released_at: string | null;
};

export type DisbursementCreateBody = {
  account_id: string;
  contract_id: string;
  amount: string;
  occurred_on: string;
  reference?: string;
};

export function createAccount(body: AccountCreateBody, idempotencyKey: string): Promise<Account> {
  return write("/finance/accounts", body, idempotencyKey).then(parseAccount);
}

export function readAccounts(input: {
  limit: number;
  offset: number;
  signal?: AbortSignal;
}): Promise<Account[]> {
  const path = withQuery("/finance/accounts", { limit: input.limit, offset: input.offset });
  return read(path, input.signal).then((body) => parseList(body, "/finance/accounts", parseAccount));
}

export function readMovements(input: {
  accountId: string;
  limit: number;
  offset: number;
  signal?: AbortSignal;
}): Promise<AccountMovement[]> {
  const path = withQuery(`/finance/accounts/${encodeURIComponent(input.accountId)}/movements`, {
    limit: input.limit,
    offset: input.offset,
  });
  return read(path, input.signal).then((body) =>
    parseList(body, "/finance/accounts/{account_id}/movements", parseMovement),
  );
}

export function createTransfer(body: TransferCreateBody, idempotencyKey: string): Promise<Transfer> {
  return write("/finance/transfers", body, idempotencyKey).then(parseTransfer);
}

export function readTransfers(input: {
  limit: number;
  offset: number;
  signal?: AbortSignal;
}): Promise<Transfer[]> {
  const path = withQuery("/finance/transfers", { limit: input.limit, offset: input.offset });
  return read(path, input.signal).then((body) => parseList(body, "/finance/transfers", parseTransfer));
}

export function createDisbursement(
  body: DisbursementCreateBody,
  idempotencyKey: string,
): Promise<Disbursement> {
  return write("/finance/disbursements", body, idempotencyKey).then(parseDisbursement);
}

export function releaseDisbursement(disbursementId: string, idempotencyKey: string): Promise<Disbursement> {
  return write(
    `/finance/disbursements/${encodeURIComponent(disbursementId)}/release`,
    undefined,
    idempotencyKey,
  ).then(parseDisbursement);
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

function parseAccount(value: unknown): Account {
  const route = "/finance/accounts";
  const row = rec(value, route);
  return {
    id: text(row, "id", route),
    organization_id: text(row, "organization_id", route),
    farm_id: text(row, "farm_id", route),
    code: text(row, "code", route),
    name: text(row, "name", route),
    kind: oneOf(row.kind, ACCOUNT_KINDS, route),
    currency: text(row, "currency", route),
    balance: money(row, "balance", route),
    attributes: record(row, "attributes", route),
    active: flag(row, "active", route),
    created_at: text(row, "created_at", route),
  };
}

function parseTransfer(value: unknown): Transfer {
  const route = "/finance/transfers";
  const row = rec(value, route);
  return {
    id: text(row, "id", route),
    organization_id: text(row, "organization_id", route),
    source_farm_id: text(row, "source_farm_id", route),
    source_account_id: text(row, "source_account_id", route),
    source_account_code: text(row, "source_account_code", route),
    destination_farm_id: text(row, "destination_farm_id", route),
    destination_account_id: text(row, "destination_account_id", route),
    destination_account_code: text(row, "destination_account_code", route),
    amount: money(row, "amount", route),
    currency: text(row, "currency", route),
    reference: optText(row, "reference", route),
    note: optText(row, "note", route),
    occurred_on: text(row, "occurred_on", route),
    created_at: text(row, "created_at", route),
  };
}

function parseMovement(value: unknown): AccountMovement {
  const route = "/finance/accounts/{account_id}/movements";
  const row = rec(value, route);
  return {
    id: text(row, "id", route),
    account_id: text(row, "account_id", route),
    transfer_id: optText(row, "transfer_id", route),
    disbursement_id: optText(row, "disbursement_id", route),
    direction: oneOf(row.direction, MOVEMENT_DIRECTIONS, route),
    amount: money(row, "amount", route),
    balance_after: money(row, "balance_after", route),
    occurred_on: text(row, "occurred_on", route),
    created_at: text(row, "created_at", route),
  };
}

function parseDisbursement(value: unknown): Disbursement {
  const route = "/finance/disbursements";
  const row = rec(value, route);
  return {
    id: text(row, "id", route),
    organization_id: text(row, "organization_id", route),
    farm_id: text(row, "farm_id", route),
    account_id: text(row, "account_id", route),
    contract_id: text(row, "contract_id", route),
    payee_user_id: text(row, "payee_user_id", route),
    amount: money(row, "amount", route),
    currency: text(row, "currency", route),
    status: oneOf(row.status, DISBURSEMENT_STATUSES, route),
    occurred_on: text(row, "occurred_on", route),
    rate_effective_from: text(row, "rate_effective_from", route),
    rate_effective_to: optText(row, "rate_effective_to", route),
    reference: optText(row, "reference", route),
    authorized_by: optText(row, "authorized_by", route),
    balance_after: optMoney(row, "balance_after", route),
    created_at: text(row, "created_at", route),
    released_at: optText(row, "released_at", route),
  };
}

function optMoney(row: Record<string, unknown>, key: string, route: string): string | null {
  const value = row[key];
  if (value === undefined || value === null) return null;
  if (typeof value === "string" && value.trim()) return value.trim();
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  throw contract(route);
}
