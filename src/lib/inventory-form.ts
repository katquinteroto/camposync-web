import { fieldLabel, validation } from "@/lib/copy/validation";
import { requireText, requireUuid } from "@/lib/fields";
import {
  UNITS,
  type InvoiceCreateBody,
  type InvoiceItemBody,
  type OutflowCreateBody,
  type OutflowLineBody,
  type PaymentCreateBody,
  type ProductCreateBody,
  type UnitOfMeasure,
  type WarehouseCreateBody,
  type CategoryCreateBody,
} from "@/lib/api/inventory";

const AMOUNT = /^\d+(\.\d+)?$/;

export type InvoiceLineInput = {
  productId: string;
  warehouseId: string;
  quantity: string;
  unitPrice: string;
};

export type OutflowLineInput = {
  productId: string;
  quantity: string;
};

export function readCategoryCreate(name: string, description: string): CategoryCreateBody {
  const body: CategoryCreateBody = {
    name: requireText(name, fieldLabel.categoryName, 120),
  };
  const detail = description.trim();
  if (detail) body.description = requireText(detail, fieldLabel.description, 500);
  return body;
}

export function readProductCreate(input: {
  categoryId: string;
  name: string;
  unit: string;
  ingredient: string;
  withholdingDays: string;
  minStock: string;
}): ProductCreateBody {
  const ingredient = input.ingredient.trim();
  const body: ProductCreateBody = {
    category_id: requireUuid(input.categoryId, fieldLabel.category),
    name: requireText(input.name, fieldLabel.productName, 200),
    unit_of_measure: requireUnit(input.unit),
    withholding_period_days: requireDays(input.withholdingDays),
    min_stock_threshold: requireAmount(input.minStock.trim() || "0", 4, fieldLabel.minStock, true),
  };
  if (ingredient) body.active_ingredient = requireText(ingredient, fieldLabel.ingredient, 200);
  return body;
}

export function readWarehouseCreate(name: string, location: string): WarehouseCreateBody {
  const body: WarehouseCreateBody = {
    name: requireText(name, fieldLabel.warehouseName, 200),
  };
  const detail = location.trim();
  if (detail) body.location_description = requireText(detail, fieldLabel.warehouseLocation, 500);
  return body;
}

export function readInvoiceCreate(input: {
  supplierTaxId: string;
  invoiceNumber: string;
  items: InvoiceLineInput[];
}): InvoiceCreateBody {
  if (input.items.length === 0) throw new Error(validation.invoiceNeedsItem);
  const items = input.items.map(readInvoiceItem);
  return {
    supplier_tax_id: requireText(input.supplierTaxId, fieldLabel.supplierTaxId, 32),
    invoice_number: requireText(input.invoiceNumber, fieldLabel.invoiceNumber, 64),
    total_amount: formatScaled(items.reduce((sum, item) => sum + item.cents, BigInt(0)), 2),
    items: items.map((item) => item.body),
  };
}

export function previewInvoiceTotal(items: InvoiceLineInput[]): string | null {
  if (items.length === 0) return null;
  try {
    const cents = items.map(readInvoiceItem).reduce((sum, item) => sum + item.cents, BigInt(0));
    return formatScaled(cents, 2);
  } catch {
    return null;
  }
}

export function readPaymentCreate(input: {
  invoiceId: string;
  amount: string;
  reference: string;
}): { invoiceId: string; body: PaymentCreateBody } {
  const reference = input.reference.trim();
  return {
    invoiceId: requireUuid(input.invoiceId, fieldLabel.invoice),
    body: {
      amount: requireAmount(input.amount, 2, fieldLabel.payment, false),
      reference: reference ? requireText(reference, fieldLabel.paymentReference, 64) : undefined,
    },
  };
}

export function readOutflowCreate(input: {
  warehouseId: string;
  referenceId: string;
  allowNegative: boolean;
  reason: string;
  lines: OutflowLineInput[];
}): OutflowCreateBody {
  if (input.lines.length === 0) throw new Error(validation.outflowNeedsLine);
  const reason = input.reason.trim();
  if (input.allowNegative && !reason) {
    throw new Error(validation.negativeNeedsReason);
  }
  const reference = input.referenceId.trim();
  return {
    warehouse_id: requireUuid(input.warehouseId, fieldLabel.warehouse),
    reference_id: reference ? requireUuid(reference, fieldLabel.reference) : undefined,
    allow_deferred_negative: input.allowNegative,
    reason: reason ? requireText(reason, fieldLabel.reason, 500) : undefined,
    lines: input.lines.map(readOutflowLine),
  };
}

export function readWarehouseId(value: string): string {
  return requireUuid(value, fieldLabel.warehouse);
}

export function readOptionalProductId(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  return requireUuid(trimmed, fieldLabel.product);
}

function readInvoiceItem(input: InvoiceLineInput): { body: InvoiceItemBody; cents: bigint } {
  const quantity = requireAmount(input.quantity, 4, fieldLabel.quantity, false);
  const unitPrice = requireAmount(input.unitPrice, 4, fieldLabel.price, true);
  const cents = subtotalCents(quantity, unitPrice);
  if (toScaled(unitPrice, 4) > BigInt(0) && cents <= BigInt(0)) {
    throw new Error(validation.itemRoundsToZero);
  }
  return {
    cents,
    body: {
      product_id: requireUuid(input.productId, fieldLabel.product),
      warehouse_id: requireUuid(input.warehouseId, fieldLabel.warehouse),
      quantity,
      unit_price: unitPrice,
    },
  };
}

function readOutflowLine(input: OutflowLineInput): OutflowLineBody {
  return {
    product_id: requireUuid(input.productId, fieldLabel.product),
    quantity: requireAmount(input.quantity, 4, fieldLabel.quantity, false),
  };
}

function requireUnit(value: string): UnitOfMeasure {
  if ((UNITS as readonly string[]).includes(value)) return value as UnitOfMeasure;
  throw new Error(validation.chooseUnit);
}

function requireDays(value: string): number {
  const trimmed = value.trim() || "0";
  if (!/^\d+$/.test(trimmed)) throw new Error(validation.withdrawalDaysInteger);
  const days = Number(trimmed);
  if (!Number.isSafeInteger(days)) throw new Error(validation.withdrawalDaysInvalid);
  return days;
}

function requireAmount(value: string, scale: number, label: string, allowZero: boolean): string {
  const trimmed = value.trim();
  if (!AMOUNT.test(trimmed)) throw new Error(validation.number(label));
  const [whole, fraction = ""] = trimmed.split(".");
  if (fraction.length > scale) throw new Error(validation.scale(label));
  const zero = /^0+$/.test(whole) && /^0*$/.test(fraction);
  if (zero && !allowZero) throw new Error(validation.positive(label));
  if (!zero && toScaled(`${whole}.${fraction}`, scale) <= BigInt(0)) {
    throw new Error(validation.roundsToZero(label));
  }
  return `${whole}.${fraction.padEnd(scale, "0")}`;
}

function toScaled(value: string, scale: number): bigint {
  const [whole, fraction = ""] = value.split(".");
  return BigInt(`${whole}${fraction.padEnd(scale, "0").slice(0, scale)}`);
}

function subtotalCents(quantity: string, unitPrice: string): bigint {
  const product = toScaled(quantity, 4) * toScaled(unitPrice, 4);
  const divisor = BigInt(1_000_000);
  return (product + divisor / BigInt(2)) / divisor;
}

function formatScaled(value: bigint, scale: number): string {
  const base = BigInt(10) ** BigInt(scale);
  const whole = value / base;
  const fraction = (value % base).toString().padStart(scale, "0");
  return `${whole}.${fraction}`;
}
