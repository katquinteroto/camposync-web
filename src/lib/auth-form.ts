import { fieldLabel } from "@/lib/copy/validation";
import {
  optionalPhone,
  requireEmail,
  requireFullName,
  requirePassword,
  requireUsername,
  requireUuid,
} from "@/lib/fields";

const FARM_ID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi;

export type LoginBody = {
  username: string;
  password: string;
  farm_id?: string;
};

export type RegisterBody = {
  username: string;
  password: string;
  full_name: string;
  email: string;
  phone?: string;
};

export function readLogin(input: {
  username: string;
  password: string;
  farmId: string;
}): LoginBody {
  const body: LoginBody = {
    username: requireUsername(input.username),
    password: requirePassword(input.password),
  };
  const farmId = input.farmId.trim();
  if (farmId) body.farm_id = requireUuid(farmId, fieldLabel.loginFarm);
  return body;
}

export function readRegister(input: {
  username: string;
  password: string;
  fullName: string;
  email: string;
  phone: string;
}): RegisterBody {
  const body: RegisterBody = {
    username: requireUsername(input.username),
    password: requirePassword(input.password),
    full_name: requireFullName(input.fullName),
    email: requireEmail(input.email),
  };
  const phone = optionalPhone(input.phone);
  if (phone) body.phone = phone;
  return body;
}

export function farmIdsFromConflict(detail: string): string[] {
  const found = detail.match(FARM_ID) ?? [];
  return [...new Set(found.map((item) => item.toLowerCase()))];
}

export function nextFarmChoice(detail: string, current: string): { farms: string[]; choice: string } {
  const farms = farmIdsFromConflict(detail);
  return { farms, choice: current || farms[0] || "" };
}
