import { fieldLabel, validation } from "@/lib/copy/validation";
import { requireChoice, requireText, requireUuid } from "@/lib/fields";
import {
  APPROVAL_MODULES,
  CONTRACT_TYPES,
  ROLE_CODES,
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
  const name = requireText(input.name, fieldLabel.farmName, 200);
  const hectares = requireAmount(input.hectares, 2, fieldLabel.hectares, false);
  const longitude = requireCoordinate(input.longitude, -180, 180, fieldLabel.longitude);
  const latitude = requireCoordinate(input.latitude, -90, 90, fieldLabel.latitude);
  const body: FarmCreateBody = {
    name,
    hectares_total: hectares,
    location_gis: { type: "Point", coordinates: [longitude, latitude] },
  };
  if (input.organizationMode === "existente") {
    body.organization_id = requireUuid(input.organizationId, fieldLabel.organization);
    return body;
  }
  body.organization_name = requireText(input.organizationName, fieldLabel.organizationName, 200);
  body.tax_id = requireText(input.taxId, fieldLabel.taxId, 32);
  return body;
}

export function readRoleCreate(userId: string, roleCode: string): RoleCreateBody {
  return {
    user_id: requireUuid(userId, fieldLabel.person),
    role_code: requireChoice(roleCode, ROLE_CODES, fieldLabel.role),
  };
}

export function readContractCreate(input: ContractCreateInput): ContractCreateBody {
  const startDate = requireDate(input.startDate, fieldLabel.startDate);
  const effectiveDate = requireDate(input.effectiveDate, fieldLabel.effectiveDate);
  const endDate = input.endDate.trim() ? requireDate(input.endDate, fieldLabel.endDate) : undefined;
  if (endDate && endDate < startDate) {
    throw new Error(validation.endBeforeStart);
  }
  const exceptions = input.exceptions.map((item) => ({
    permission: requirePermission(item.permission),
    effect: item.effect === "DENY" ? ("DENY" as const) : ("GRANT" as const),
  }));
  const names = exceptions.map((item) => item.permission);
  if (new Set(names).size !== names.length) {
    throw new Error(validation.permissionOnce);
  }
  return {
    user_id: requireUuid(input.userId, fieldLabel.person),
    contract_type: requireChoice(input.contractType, CONTRACT_TYPES, fieldLabel.contractType),
    base_salary: requireAmount(input.baseSalary, 2, fieldLabel.salary, true),
    is_active: input.isActive,
    start_date: startDate,
    end_date: endDate,
    rate_per_unit: requireAmount(input.ratePerUnit, 4, fieldLabel.rate, true),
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
  if (reason.length > 500) throw new Error(validation.reasonTooLong);
  return {
    contractId: requireUuid(input.contractId, fieldLabel.contract),
    body: {
      new_rate: requireAmount(input.newRate, 4, fieldLabel.rate, true),
      effective_date: requireDate(input.effectiveDate, fieldLabel.effectiveDate),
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
    throw new Error(validation.auditorCannotApprove);
  }
  const role = requireChoice(input.role, ROLE_CODES, fieldLabel.approvalRole);
  if (role === "AUDITOR") {
    throw new Error(validation.auditorCannotApprove);
  }
  return {
    module: requireChoice(input.module, APPROVAL_MODULES, fieldLabel.module),
    max_amount_auto_approval: requireAmount(input.cap, 2, fieldLabel.cap, true),
    required_role: role,
  };
}

export function readUserId(value: string): string {
  return requireUuid(value, fieldLabel.person);
}

export function readContractId(value: string): string {
  return requireUuid(value, fieldLabel.contract);
}

export function readEntityId(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  if (trimmed.length > 64) throw new Error(validation.entityIdTooLong);
  return trimmed;
}

function requireAmount(value: string, scale: number, label: string, allowZero: boolean): string {
  const trimmed = value.trim();
  if (!AMOUNT.test(trimmed)) throw new Error(validation.number(label));
  const [whole, fraction = ""] = trimmed.split(".");
  if (fraction.length > scale) throw new Error(validation.scale(label));
  const zero = /^0+$/.test(whole) && /^0*$/.test(fraction);
  if (zero && !allowZero) throw new Error(validation.positive(label));
  return `${whole}.${fraction.padEnd(scale, "0")}`;
}

function requireCoordinate(value: string, min: number, max: number, label: string): number {
  const trimmed = value.trim();
  if (!/^-?\d+(\.\d+)?$/.test(trimmed)) throw new Error(validation.notValidFeminine(label));
  const number = Number(trimmed);
  if (!Number.isFinite(number) || number < min || number > max) throw new Error(validation.notValidFeminine(label));
  return number;
}

function requireDate(value: string, label: string): string {
  const match = DATE.exec(value);
  if (!match) throw new Error(validation.notValidFeminine(label));
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    throw new Error(validation.notValidFeminine(label));
  }
  return value;
}

function requirePermission(value: string): string {
  const trimmed = value.trim();
  if (!PERMISSION.test(trimmed) || trimmed.length > 64) {
    throw new Error(validation.permissionShape);
  }
  return trimmed;
}
