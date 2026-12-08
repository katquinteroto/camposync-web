import {
  UNITS,
  isUuid,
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
    name: requireText(name, "Escribe el nombre de la categoría", 120),
  };
  const detail = description.trim();
  if (detail) body.description = requireText(detail, "Escribe la descripción", 500);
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
    category_id: requireUuid(input.categoryId, "La categoría"),
    name: requireText(input.name, "Escribe el nombre del insumo", 200),
    unit_of_measure: requireUnit(input.unit),
    withholding_period_days: requireDays(input.withholdingDays),
    min_stock_threshold: requireAmount(input.minStock.trim() || "0", 4, "El mínimo de stock", true),
  };
  if (ingredient) body.active_ingredient = requireText(ingredient, "Escribe el ingrediente", 200);
  return body;
}

export function readWarehouseCreate(name: string, location: string): WarehouseCreateBody {
  const body: WarehouseCreateBody = {
    name: requireText(name, "Escribe el nombre de la bodega", 200),
  };
  const detail = location.trim();
  if (detail) body.location_description = requireText(detail, "Escribe la ubicación", 500);
  return body;
}

export function readInvoiceCreate(input: {
  supplierTaxId: string;
  invoiceNumber: string;
  items: InvoiceLineInput[];
}): InvoiceCreateBody {
  if (input.items.length === 0) throw new Error("La factura necesita al menos un ítem");
  const items = input.items.map(readInvoiceItem);
  return {
    supplier_tax_id: requireText(input.supplierTaxId, "Escribe el NIT del proveedor", 32),
    invoice_number: requireText(input.invoiceNumber, "Escribe el número de factura", 64),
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
    invoiceId: requireUuid(input.invoiceId, "La factura"),
    body: {
      amount: requireAmount(input.amount, 2, "El abono", false),
      reference: reference ? requireText(reference, "Escribe la referencia", 64) : undefined,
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
  if (input.lines.length === 0) throw new Error("El egreso necesita al menos una línea");
  const reason = input.reason.trim();
  if (input.allowNegative && !reason) {
    throw new Error("El egreso con inventario negativo requiere un motivo");
  }
  const reference = input.referenceId.trim();
  return {
    warehouse_id: requireUuid(input.warehouseId, "La bodega"),
    reference_id: reference ? requireUuid(reference, "La referencia") : undefined,
    allow_deferred_negative: input.allowNegative,
    reason: reason ? requireText(reason, "Escribe el motivo", 500) : undefined,
    lines: input.lines.map(readOutflowLine),
  };
}

export function readWarehouseId(value: string): string {
  return requireUuid(value, "La bodega");
}

export function readOptionalProductId(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  return requireUuid(trimmed, "El insumo");
}

function readInvoiceItem(input: InvoiceLineInput): { body: InvoiceItemBody; cents: bigint } {
  const quantity = requireAmount(input.quantity, 4, "La cantidad", false);
  const unitPrice = requireAmount(input.unitPrice, 4, "El precio", true);
  const cents = subtotalCents(quantity, unitPrice);
  if (toScaled(unitPrice, 4) > BigInt(0) && cents <= BigInt(0)) {
    throw new Error("El subtotal del ítem se redondea a cero");
  }
  return {
    cents,
    body: {
      product_id: requireUuid(input.productId, "El insumo"),
      warehouse_id: requireUuid(input.warehouseId, "La bodega"),
      quantity,
      unit_price: unitPrice,
    },
  };
}

function readOutflowLine(input: OutflowLineInput): OutflowLineBody {
  return {
    product_id: requireUuid(input.productId, "El insumo"),
    quantity: requireAmount(input.quantity, 4, "La cantidad", false),
  };
}

function requireText(value: string, emptyMessage: string, max: number): string {
  const trimmed = value.trim();
  if (!trimmed) throw new Error(emptyMessage);
  if (trimmed.length > max) throw new Error("El texto es demasiado largo");
  return trimmed;
}

function requireUuid(value: string, label: string): string {
  const trimmed = value.trim();
  if (!isUuid(trimmed)) throw new Error(`${label} debe ser un UUID`);
  return trimmed.toLowerCase();
}

function requireUnit(value: string): UnitOfMeasure {
  if ((UNITS as readonly string[]).includes(value)) return value as UnitOfMeasure;
  throw new Error("Elige la unidad");
}

function requireDays(value: string): number {
  const trimmed = value.trim() || "0";
  if (!/^\d+$/.test(trimmed)) throw new Error("Los días de retiro deben ser un entero");
  const days = Number(trimmed);
  if (!Number.isSafeInteger(days)) throw new Error("Los días de retiro no son válidos");
  return days;
}

function requireAmount(value: string, scale: number, label: string, allowZero: boolean): string {
  const trimmed = value.trim();
  if (!AMOUNT.test(trimmed)) throw new Error(`${label} debe ser un número`);
  const [whole, fraction = ""] = trimmed.split(".");
  if (fraction.length > scale) throw new Error(`${label} excede la escala permitida`);
  const zero = /^0+$/.test(whole) && /^0*$/.test(fraction);
  if (zero && !allowZero) throw new Error(`${label} debe ser mayor que cero`);
  if (!zero && toScaled(`${whole}.${fraction}`, scale) <= BigInt(0)) {
    throw new Error(`${label} se redondea a cero`);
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
