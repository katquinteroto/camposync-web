import {
  ACCOUNT_KINDS,
  type AccountCreateBody,
  type AccountKind,
  type DisbursementCreateBody,
  type TransferCreateBody,
} from "@/lib/api/finance";
import { optionalText, requireChoice, requireDate, requireText, requireUuid } from "@/lib/fields";
import { fieldLabel, validation } from "@/lib/copy/validation";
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
    code: requireText(input.code, fieldLabel.accountCode, 64),
    name: requireText(input.name, fieldLabel.accountName, 200),
    kind: requireChoice<AccountKind>(input.kind, ACCOUNT_KINDS, fieldLabel.accountKind),
    currency: requireCurrency(input.currency),
    opening_balance: requireScaled(input.openingBalance.trim() || "0", 2, fieldLabel.openingBalance, true),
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
  const source = requireUuid(input.sourceId, fieldLabel.sourceAccount);
  const destination = requireUuid(input.destinationId, fieldLabel.destinationAccount);
  if (source === destination) throw new Error(validation.sameAccount);
  const reference = optionalText(input.reference, 64);
  const note = optionalText(input.note, 500);
  return {
    source_account_id: source,
    destination_account_id: destination,
    amount: requireScaled(input.amount, 2, fieldLabel.amount, false),
    occurred_on: requireDate(input.occurredOn, fieldLabel.date),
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
    account_id: requireUuid(input.accountId, fieldLabel.account),
    contract_id: requireUuid(input.contractId, fieldLabel.contract),
    amount: requireScaled(input.amount, 2, fieldLabel.amount, false),
    occurred_on: requireDate(input.occurredOn, fieldLabel.date),
    ...(reference ? { reference } : {}),
  };
}

export function readDisbursementId(value: string): string {
  return requireUuid(value, fieldLabel.disbursement);
}

function requireCurrency(value: string): string {
  const code = value.trim().toUpperCase();
  if (!/^[A-Z]{3}$/.test(code)) throw new Error(validation.currencyCode);
  return code;
}
