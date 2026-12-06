import { apiRequest, type ApiRequest } from "./client";
import { ApiError } from "./errors";

export const GOVERNANCE_PAGE_SIZE = 20;
export const GOVERNANCE_PREVIEW_SIZE = 5;

export const ROLE_CODES = ["ADMIN", "VETERINARIAN", "MAYORDOMO", "OPERATOR", "AUDITOR"] as const;
export const CONTRACT_TYPES = ["HOURLY", "DAILY", "MONTHLY", "PIECEWORK"] as const;
export const APPROVAL_MODULES = ["INVENTORY", "FINANCE", "OPERATIONS"] as const;
export const CONTRACT_STATUSES = ["ACTIVO", "PERIODO_GRACIA_UPLOAD", "BLOQUEADO"] as const;
export const CONFLICT_STATUSES = ["PENDING", "RESOLVED_CLIENT", "RESOLVED_SERVER"] as const;

export type RoleCode = (typeof ROLE_CODES)[number];
export type ContractType = (typeof CONTRACT_TYPES)[number];
export type ApprovalModule = (typeof APPROVAL_MODULES)[number];
export type ContractStatus = (typeof CONTRACT_STATUSES)[number];
export type ConflictStatus = (typeof CONFLICT_STATUSES)[number];
export type ApprovalRole = Exclude<RoleCode, "AUDITOR">;

export const ROLE_LABELS: Record<RoleCode, string> = {
  ADMIN: "Administrador",
  VETERINARIAN: "Veterinario",
  MAYORDOMO: "Mayordomo",
  OPERATOR: "Operario",
  AUDITOR: "Contador / Auditor",
};

export const CONTRACT_TYPE_LABELS: Record<ContractType, string> = {
  HOURLY: "Por hora",
  DAILY: "Por día",
  MONTHLY: "Mensual",
  PIECEWORK: "A destajo",
};

export const APPROVAL_MODULE_LABELS: Record<ApprovalModule, string> = {
  INVENTORY: "Inventario",
  FINANCE: "Finanzas",
  OPERATIONS: "Operaciones",
};

export const CONTRACT_STATUS_LABELS: Record<ContractStatus, string> = {
  ACTIVO: "Activo",
  PERIODO_GRACIA_UPLOAD: "Periodo de gracia (solo subida)",
  BLOQUEADO: "Bloqueado",
};

export const CONFLICT_STATUS_LABELS: Record<ConflictStatus, string> = {
  PENDING: "Pendiente",
  RESOLVED_CLIENT: "Resuelto con el cliente",
  RESOLVED_SERVER: "Resuelto con el servidor",
};

const UUID_TEXT =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
  return UUID_TEXT.test(value.trim());
}

export type GeoPoint = {
  type: "Point";
  coordinates: [number, number];
};

export type Farm = {
  id: string;
  organization_id: string;
  name: string;
  hectares_total: string;
  location_gis: GeoPoint;
  created_at: string;
};

export type FarmCreateBody = {
  name: string;
  hectares_total: string;
  location_gis: GeoPoint;
  organization_id?: string;
  organization_name?: string;
  tax_id?: string;
};

export type RoleCatalogEntry = {
  role_code: RoleCode;
  label: string;
  base_permissions: string[];
  can_alter_operational_records: boolean;
};

export type RoleAssignment = {
  id: string;
  farm_id: string;
  user_id: string;
  role_code: RoleCode;
  base_permissions: string[];
};

export type RolesOverview = {
  catalog: RoleCatalogEntry[];
  assignments: RoleAssignment[];
};

export type RoleCreateBody = {
  user_id: string;
  role_code: RoleCode;
};

export type AppliedException = {
  permission: string;
  effect: "GRANT" | "DENY";
  applied: boolean;
  reason: string | null;
};

export type EffectivePermissions = {
  user_id: string;
  role_codes: RoleCode[];
  base_permissions: string[];
  exceptions: AppliedException[];
  effective_permissions: string[];
  can_alter_operational_records: boolean;
  contract_status: ContractStatus | null;
};

export type PermissionException = {
  permission: string;
  effect: "GRANT" | "DENY";
};

export type ContractVigencia = {
  contract_id: string;
  user_id: string;
  status: ContractStatus;
  is_active: boolean;
  start_date: string;
  end_date: string | null;
  grace_until: string | null;
  allows_upload: boolean;
  allows_operational_changes: boolean;
};

export type Contract = {
  id: string;
  farm_id: string;
  user_id: string;
  contract_type: ContractType;
  base_salary: string;
  is_active: boolean;
  start_date: string;
  end_date: string | null;
  rate_per_unit: string;
  effective_date: string;
  permission_exceptions: PermissionException[];
};

export type ContractCreateBody = {
  user_id: string;
  contract_type: ContractType;
  base_salary: string;
  is_active: boolean;
  start_date: string;
  end_date?: string;
  rate_per_unit: string;
  effective_date: string;
  permission_exceptions: PermissionException[];
};

export type ContractRate = {
  id: string;
  contract_id: string;
  rate_per_unit: string;
  effective_date: string;
  reason: string | null;
};

export type RateUpdateBody = {
  new_rate: string;
  effective_date: string;
  reason?: string;
};

export type ApprovalMatrix = {
  id: string;
  farm_id: string;
  module: ApprovalModule;
  max_amount_auto_approval: string;
  required_role: RoleCode;
};

export type ApprovalMatrixBody = {
  module: ApprovalModule;
  max_amount_auto_approval: string;
  required_role: ApprovalRole;
};

export type AuditEntry = {
  id: string;
  farm_id: string;
  user_id: string | null;
  auth_user_id: string | null;
  device_id: string | null;
  action: string;
  entity_name: string;
  entity_id: string;
  payload_before: Record<string, unknown> | null;
  payload_after: Record<string, unknown> | null;
  timestamp: string;
};

export type Conflict = {
  id: string;
  farm_id: string;
  entity_name: string;
  client_id: string;
  client_payload: Record<string, unknown>;
  server_payload: Record<string, unknown>;
  status: ConflictStatus;
  created_at: string;
};

export type ConflictResolutionBody = {
  resolution: "CLIENT" | "SERVER";
};

export function readFarm(farmId: string, signal?: AbortSignal): Promise<Farm> {
  return read(`/governance/farms/${encodeURIComponent(farmId)}`, signal).then((body) =>
    parseFarm(body, "/governance/farms/{farm_id}"),
  );
}

export function createFarm(body: FarmCreateBody, idempotencyKey: string): Promise<Farm> {
  return write("/governance/farms", "POST", body, idempotencyKey).then((response) =>
    parseFarm(response, "/governance/farms"),
  );
}

export function readRolesOverview(signal?: AbortSignal): Promise<RolesOverview> {
  return read("/governance/roles", signal).then((body) => parseRoles(body));
}

export function createRole(body: RoleCreateBody, idempotencyKey: string): Promise<RoleAssignment> {
  return write("/governance/roles", "POST", body, idempotencyKey).then((response) =>
    parseAssignment(response, "/governance/roles"),
  );
}

export function readEffectivePermissions(
  userId: string,
  signal?: AbortSignal,
): Promise<EffectivePermissions> {
  return read(`/governance/roles/effective/${encodeURIComponent(userId)}`, signal).then((body) =>
    parseEffective(body),
  );
}

export function readContractVigencia(signal?: AbortSignal): Promise<ContractVigencia[]> {
  return read("/governance/contracts/vigencia", signal).then((body) =>
    parseList(body, "/governance/contracts/vigencia", parseVigencia),
  );
}

export function createContract(body: ContractCreateBody, idempotencyKey: string): Promise<Contract> {
  return write("/governance/contracts", "POST", body, idempotencyKey).then((response) =>
    parseContract(response),
  );
}

export function updateContractRate(
  contractId: string,
  body: RateUpdateBody,
  idempotencyKey: string,
): Promise<ContractRate> {
  return write(
    `/governance/contracts/${encodeURIComponent(contractId)}/rate`,
    "PATCH",
    body,
    idempotencyKey,
  ).then((response) => parseRate(response, "/governance/contracts/{contract_id}/rate"));
}

export function readContractRates(input: {
  contractId: string;
  limit: number;
  offset: number;
  signal?: AbortSignal;
}): Promise<ContractRate[]> {
  const path = withQuery(`/governance/contracts/${encodeURIComponent(input.contractId)}/rates`, {
    limit: input.limit,
    offset: input.offset,
  });
  return read(path, input.signal).then((body) =>
    parseList(body, "/governance/contracts/{contract_id}/rates", (item) =>
      parseRate(item, "/governance/contracts/{contract_id}/rates"),
    ),
  );
}

export function saveApprovalMatrix(
  body: ApprovalMatrixBody,
  idempotencyKey: string,
): Promise<ApprovalMatrix> {
  return write("/governance/approval-matrix", "PUT", body, idempotencyKey).then((response) =>
    parseMatrix(response),
  );
}

export function readAudit(input: {
  entityId?: string;
  limit: number;
  offset: number;
  signal?: AbortSignal;
}): Promise<AuditEntry[]> {
  const path = withQuery("/governance/audit", {
    entity_id: input.entityId,
    limit: input.limit,
    offset: input.offset,
  });
  return read(path, input.signal).then((body) => parseList(body, "/governance/audit", parseAudit));
}

export function readConflicts(input: {
  limit: number;
  offset: number;
  signal?: AbortSignal;
}): Promise<Conflict[]> {
  const path = withQuery("/governance/conflicts", {
    limit: input.limit,
    offset: input.offset,
  });
  return read(path, input.signal).then((body) =>
    parseList(body, "/governance/conflicts", parseConflict),
  );
}

export function resolveConflict(
  conflictId: string,
  body: ConflictResolutionBody,
  idempotencyKey: string,
): Promise<Conflict> {
  return write(
    `/governance/conflicts/${encodeURIComponent(conflictId)}/resolve`,
    "POST",
    body,
    idempotencyKey,
  ).then((response) => parseConflict(response));
}

function read(path: string, signal?: AbortSignal): Promise<unknown> {
  return domain({ path, signal });
}

function write(
  path: string,
  method: "POST" | "PUT" | "PATCH",
  body: unknown,
  idempotencyKey: string,
): Promise<unknown> {
  return domain({
    path,
    method,
    body,
    idempotencyKey,
    requireIdempotency: true,
  });
}

function domain(request: ApiRequest): Promise<unknown> {
  return apiRequest({
    includeAuth: true,
    includeFarmId: true,
    ...request,
  });
}

function withQuery(
  path: string,
  params: Record<string, string | number | undefined>,
): string {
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
  const value = row[key];
  if (typeof value !== "boolean") throw contract(route);
  return value;
}

function money(row: Record<string, unknown>, key: string, route: string): string {
  const value = row[key];
  if (typeof value === "string" && value.trim()) return value.trim();
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  throw contract(route);
}

function words(value: unknown, route: string): string[] {
  if (!Array.isArray(value) || value.some((item) => typeof item !== "string")) throw contract(route);
  return value as string[];
}

function oneOf<T extends string>(value: unknown, allowed: readonly T[], route: string): T {
  if (typeof value === "string" && (allowed as readonly string[]).includes(value)) return value as T;
  throw contract(route);
}

function point(value: unknown, route: string): GeoPoint {
  const row = rec(value, route);
  if (row.type !== "Point" || !Array.isArray(row.coordinates) || row.coordinates.length < 2) {
    throw contract(route);
  }
  const [longitude, latitude] = row.coordinates;
  if (typeof longitude !== "number" || typeof latitude !== "number") throw contract(route);
  return { type: "Point", coordinates: [longitude, latitude] };
}

function payload(value: unknown, route: string, required: boolean): Record<string, unknown> | null {
  if (value === null || value === undefined) {
    if (required) throw contract(route);
    return null;
  }
  if (!value || typeof value !== "object" || Array.isArray(value)) throw contract(route);
  return value as Record<string, unknown>;
}

function parseList<T>(value: unknown, route: string, parseItem: (item: unknown) => T): T[] {
  if (!Array.isArray(value)) throw contract(route);
  return value.map(parseItem);
}

function parseFarm(value: unknown, route: string): Farm {
  const row = rec(value, route);
  return {
    id: text(row, "id", route),
    organization_id: text(row, "organization_id", route),
    name: text(row, "name", route),
    hectares_total: money(row, "hectares_total", route),
    location_gis: point(row.location_gis, route),
    created_at: text(row, "created_at", route),
  };
}

function parseRoles(value: unknown): RolesOverview {
  const route = "/governance/roles";
  const row = rec(value, route);
  if (!Array.isArray(row.catalog) || !Array.isArray(row.assignments)) throw contract(route);
  return {
    catalog: row.catalog.map((item) => parseCatalog(item)),
    assignments: row.assignments.map((item) => parseAssignment(item, route)),
  };
}

function parseCatalog(value: unknown): RoleCatalogEntry {
  const route = "/governance/roles";
  const row = rec(value, route);
  return {
    role_code: oneOf(row.role_code, ROLE_CODES, route),
    label: text(row, "label", route),
    base_permissions: words(row.base_permissions, route),
    can_alter_operational_records: flag(row, "can_alter_operational_records", route),
  };
}

function parseAssignment(value: unknown, route: string): RoleAssignment {
  const row = rec(value, route);
  return {
    id: text(row, "id", route),
    farm_id: text(row, "farm_id", route),
    user_id: text(row, "user_id", route),
    role_code: oneOf(row.role_code, ROLE_CODES, route),
    base_permissions: words(row.base_permissions, route),
  };
}

function parseEffective(value: unknown): EffectivePermissions {
  const route = "/governance/roles/effective/{user_id}";
  const row = rec(value, route);
  const status = row.contract_status;
  return {
    user_id: text(row, "user_id", route),
    role_codes: words(row.role_codes, route).map((code) => oneOf(code, ROLE_CODES, route)),
    base_permissions: words(row.base_permissions, route),
    exceptions: parseList(row.exceptions, route, (item) => parseException(item, route)),
    effective_permissions: words(row.effective_permissions, route),
    can_alter_operational_records: flag(row, "can_alter_operational_records", route),
    contract_status:
      status === undefined || status === null ? null : oneOf(status, CONTRACT_STATUSES, route),
  };
}

function parseException(value: unknown, route: string): AppliedException {
  const row = rec(value, route);
  return {
    permission: text(row, "permission", route),
    effect: oneOf(row.effect, ["GRANT", "DENY"] as const, route),
    applied: flag(row, "applied", route),
    reason: optText(row, "reason", route),
  };
}

function parseVigencia(value: unknown): ContractVigencia {
  const route = "/governance/contracts/vigencia";
  const row = rec(value, route);
  return {
    contract_id: text(row, "contract_id", route),
    user_id: text(row, "user_id", route),
    status: oneOf(row.status, CONTRACT_STATUSES, route),
    is_active: flag(row, "is_active", route),
    start_date: text(row, "start_date", route),
    end_date: optText(row, "end_date", route),
    grace_until: optText(row, "grace_until", route),
    allows_upload: flag(row, "allows_upload", route),
    allows_operational_changes: flag(row, "allows_operational_changes", route),
  };
}

function parseContract(value: unknown): Contract {
  const route = "/governance/contracts";
  const row = rec(value, route);
  return {
    id: text(row, "id", route),
    farm_id: text(row, "farm_id", route),
    user_id: text(row, "user_id", route),
    contract_type: oneOf(row.contract_type, CONTRACT_TYPES, route),
    base_salary: money(row, "base_salary", route),
    is_active: flag(row, "is_active", route),
    start_date: text(row, "start_date", route),
    end_date: optText(row, "end_date", route),
    rate_per_unit: money(row, "rate_per_unit", route),
    effective_date: text(row, "effective_date", route),
    permission_exceptions: parseList(row.permission_exceptions ?? [], route, (item) => {
      const exception = rec(item, route);
      return {
        permission: text(exception, "permission", route),
        effect: oneOf(exception.effect, ["GRANT", "DENY"] as const, route),
      };
    }),
  };
}

function parseRate(value: unknown, route: string): ContractRate {
  const row = rec(value, route);
  return {
    id: text(row, "id", route),
    contract_id: text(row, "contract_id", route),
    rate_per_unit: money(row, "rate_per_unit", route),
    effective_date: text(row, "effective_date", route),
    reason: optText(row, "reason", route),
  };
}

function parseMatrix(value: unknown): ApprovalMatrix {
  const route = "/governance/approval-matrix";
  const row = rec(value, route);
  return {
    id: text(row, "id", route),
    farm_id: text(row, "farm_id", route),
    module: oneOf(row.module, APPROVAL_MODULES, route),
    max_amount_auto_approval: money(row, "max_amount_auto_approval", route),
    required_role: oneOf(row.required_role, ROLE_CODES, route),
  };
}

function parseAudit(value: unknown): AuditEntry {
  const route = "/governance/audit";
  const row = rec(value, route);
  return {
    id: text(row, "id", route),
    farm_id: text(row, "farm_id", route),
    user_id: optText(row, "user_id", route),
    auth_user_id: optText(row, "auth_user_id", route),
    device_id: optText(row, "device_id", route),
    action: text(row, "action", route),
    entity_name: text(row, "entity_name", route),
    entity_id: text(row, "entity_id", route),
    payload_before: payload(row.payload_before, route, false),
    payload_after: payload(row.payload_after, route, false),
    timestamp: text(row, "timestamp", route),
  };
}

function parseConflict(value: unknown): Conflict {
  const route = "/governance/conflicts";
  const row = rec(value, route);
  const clientPayload = payload(row.client_payload, route, true);
  const serverPayload = payload(row.server_payload, route, true);
  if (!clientPayload || !serverPayload) throw contract(route);
  return {
    id: text(row, "id", route),
    farm_id: text(row, "farm_id", route),
    entity_name: text(row, "entity_name", route),
    client_id: text(row, "client_id", route),
    client_payload: clientPayload,
    server_payload: serverPayload,
    status: oneOf(row.status, CONFLICT_STATUSES, route),
    created_at: text(row, "created_at", route),
  };
}
