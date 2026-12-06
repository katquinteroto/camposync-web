import {
  APPROVAL_MODULES,
  CONTRACT_TYPES,
  ROLE_CODES,
  isUuid,
  type ApprovalMatrixBody,
  type ContractCreateBody,
  type FarmCreateBody,
  type PermissionException,
  type RateUpdateBody,
  type RoleCreateBody,
} from "@/lib/api/governance";

const AMOUNT = /^\d+(\.\d+)?$/;
const DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const PERMISSION = /^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/;

export type FarmCreateInput = {
  name: string;
  hectares: string;
  longitude: string;
  latitude: string;
  organizationMode: "nueva" | "existente";
  organizationId: string;
  organizationName: string;
  taxId: string;
};

export type ContractCreateInput = {
  userId: string;
  contractType: string;
  baseSalary: string;
  ratePerUnit: string;
  startDate: string;
  endDate: string;
  effectiveDate: string;
  isActive: boolean;
  exceptions: PermissionException[];
};

export function readFarmCreate(input: FarmCreateInput): FarmCreateBody {
  const name = requireText(input.name, "Escribe el nombre de la finca", 200);
  const hectares = requireAmount(input.hectares, 2, "Las hectáreas", false);
  const longitude = requireCoordinate(input.longitude, -180, 180, "La longitud");
  const latitude = requireCoordinate(input.latitude, -90, 90, "La latitud");
  const body: FarmCreateBody = {
    name,
    hectares_total: hectares,
    location_gis: { type: "Point", coordinates: [longitude, latitude] },
  };
  if (input.organizationMode === "existente") {
    body.organization_id = requireUuid(input.organizationId, "La organización");
    return body;
  }
  body.organization_name = requireText(input.organizationName, "Escribe el nombre de la organización", 200);
  body.tax_id = requireText(input.taxId, "Escribe el NIT", 32);
  return body;
}

export function readRoleCreate(userId: string, roleCode: string): RoleCreateBody {
  return {
    user_id: requireUuid(userId, "La persona"),
    role_code: requireChoice(roleCode, ROLE_CODES, "Elige un rol"),
  };
}

export function readContractCreate(input: ContractCreateInput): ContractCreateBody {
  const startDate = requireDate(input.startDate, "La fecha de inicio");
  const effectiveDate = requireDate(input.effectiveDate, "La fecha efectiva");
  const endDate = input.endDate.trim() ? requireDate(input.endDate, "La fecha final") : undefined;
  if (endDate && endDate < startDate) {
    throw new Error("La fecha final no puede ser anterior al inicio");
  }
  const exceptions = input.exceptions.map((item) => ({
    permission: requirePermission(item.permission),
    effect: item.effect === "DENY" ? ("DENY" as const) : ("GRANT" as const),
  }));
  const names = exceptions.map((item) => item.permission);
  if (new Set(names).size !== names.length) {
    throw new Error("Cada permiso solo puede tener una excepción en el contrato");
  }
  return {
    user_id: requireUuid(input.userId, "La persona"),
    contract_type: requireChoice(input.contractType, CONTRACT_TYPES, "Elige el tipo de contrato"),
    base_salary: requireAmount(input.baseSalary, 2, "El salario", true),
    is_active: input.isActive,
    start_date: startDate,
    end_date: endDate,
    rate_per_unit: requireAmount(input.ratePerUnit, 4, "La tarifa", true),
    effective_date: effectiveDate,
    permission_exceptions: exceptions,
  };
}

export function readRateUpdate(input: {
  contractId: string;
  newRate: string;
  effectiveDate: string;
  reason: string;
}): { contractId: string; body: RateUpdateBody } {
  const reason = input.reason.trim();
  if (reason.length > 500) throw new Error("El motivo es demasiado largo");
  return {
    contractId: requireUuid(input.contractId, "El contrato"),
    body: {
      new_rate: requireAmount(input.newRate, 4, "La tarifa", true),
      effective_date: requireDate(input.effectiveDate, "La fecha efectiva"),
      reason: reason || undefined,
    },
  };
}

export function readApprovalMatrix(input: {
  module: string;
  cap: string;
  role: string;
}): ApprovalMatrixBody {
  if (input.role === "AUDITOR") {
    throw new Error("El perfil Contador / Auditor no puede ser el rol de aprobación");
  }
  const role = requireChoice(input.role, ROLE_CODES, "Elige el rol de aprobación");
  if (role === "AUDITOR") {
    throw new Error("El perfil Contador / Auditor no puede ser el rol de aprobación");
  }
  return {
    module: requireChoice(input.module, APPROVAL_MODULES, "Elige el módulo"),
    max_amount_auto_approval: requireAmount(input.cap, 2, "El tope", true),
    required_role: role,
  };
}

export function readUserId(value: string): string {
  return requireUuid(value, "La persona");
}

export function readContractId(value: string): string {
  return requireUuid(value, "El contrato");
}

export function readEntityId(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  if (trimmed.length > 64) throw new Error("El id de la entidad es demasiado largo");
  return trimmed;
}

function requireText(value: string, emptyMessage: string, max: number): string {
  const trimmed = value.trim();
  if (!trimmed) throw new Error(emptyMessage);
  if (trimmed.length > max) throw new Error("El texto es demasiado largo");
  return trimmed;
}

export function requireUuid(value: string, label: string): string {
  const trimmed = value.trim();
  if (!isUuid(trimmed)) throw new Error(`${label} debe ser un UUID`);
  return trimmed.toLowerCase();
}

function requireAmount(value: string, scale: number, label: string, allowZero: boolean): string {
  const trimmed = value.trim();
  if (!AMOUNT.test(trimmed)) throw new Error(`${label} debe ser un número`);
  const [whole, fraction = ""] = trimmed.split(".");
  if (fraction.length > scale) throw new Error(`${label} excede la escala permitida`);
  const zero = /^0+$/.test(whole) && /^0*$/.test(fraction);
  if (zero && !allowZero) throw new Error(`${label} debe ser mayor que cero`);
  return `${whole}.${fraction.padEnd(scale, "0")}`;
}

function requireCoordinate(value: string, min: number, max: number, label: string): number {
  const trimmed = value.trim();
  if (!/^-?\d+(\.\d+)?$/.test(trimmed)) throw new Error(`${label} no es válida`);
  const number = Number(trimmed);
  if (!Number.isFinite(number) || number < min || number > max) throw new Error(`${label} no es válida`);
  return number;
}

function requireDate(value: string, label: string): string {
  const match = DATE.exec(value);
  if (!match) throw new Error(`${label} no es válida`);
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    throw new Error(`${label} no es válida`);
  }
  return value;
}

function requirePermission(value: string): string {
  const trimmed = value.trim();
  if (!PERMISSION.test(trimmed) || trimmed.length > 64) {
    throw new Error("El permiso no tiene el formato del contrato");
  }
  return trimmed;
}

function requireChoice<T extends string>(value: string, allowed: readonly T[], message: string): T {
  if ((allowed as readonly string[]).includes(value)) return value as T;
  throw new Error(message);
}
