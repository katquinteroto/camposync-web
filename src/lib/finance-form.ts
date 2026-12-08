import {
  ACCOUNT_KINDS,
  type AccountCreateBody,
  type AccountKind,
  type DisbursementCreateBody,
  type TransferCreateBody,
} from "@/lib/api/finance";
import { optionalText, requireChoice, requireDate, requireText, requireUuid } from "@/lib/fields";
import { requireScaled } from "@/lib/money";

export function readAccountCreate(input: {
  code: string;
  name: string;
  kind: string;
  currency: string;
  openingBalance: string;
  active: boolean;
}): AccountCreateBody {
  return {
    code: requireText(input.code, "Escribe el código de la cuenta", 64),
    name: requireText(input.name, "Escribe el nombre de la cuenta", 200),
    kind: requireChoice<AccountKind>(input.kind, ACCOUNT_KINDS, "Elige caja o banco"),
    currency: requireCurrency(input.currency),
    opening_balance: requireScaled(input.openingBalance.trim() || "0", 2, "El saldo inicial", true),
    attributes: {},
    active: input.active,
  };
}

export function readTransferCreate(input: {
  sourceId: string;
  destinationId: string;
  amount: string;
  occurredOn: string;
  reference: string;
  note: string;
}): TransferCreateBody {
  const source = requireUuid(input.sourceId, "La cuenta de origen");
  const destination = requireUuid(input.destinationId, "La cuenta de destino");
  if (source === destination) throw new Error("La transferencia no puede usar la misma cuenta");
  const reference = optionalText(input.reference, 64);
  const note = optionalText(input.note, 500);
  return {
    source_account_id: source,
    destination_account_id: destination,
    amount: requireScaled(input.amount, 2, "El monto", false),
    occurred_on: requireDate(input.occurredOn, "La fecha"),
    ...(reference ? { reference } : {}),
    ...(note ? { note } : {}),
  };
}

export function readDisbursementCreate(input: {
  accountId: string;
  contractId: string;
  amount: string;
  occurredOn: string;
  reference: string;
}): DisbursementCreateBody {
  const reference = optionalText(input.reference, 64);
  return {
    account_id: requireUuid(input.accountId, "La cuenta"),
    contract_id: requireUuid(input.contractId, "El contrato"),
    amount: requireScaled(input.amount, 2, "El monto", false),
    occurred_on: requireDate(input.occurredOn, "La fecha"),
    ...(reference ? { reference } : {}),
  };
}

export function readDisbursementId(value: string): string {
  return requireUuid(value, "El desembolso");
}

function requireCurrency(value: string): string {
  const code = value.trim().toUpperCase();
  if (!/^[A-Z]{3}$/.test(code)) throw new Error("La moneda debe ser un código de tres letras");
  return code;
}
