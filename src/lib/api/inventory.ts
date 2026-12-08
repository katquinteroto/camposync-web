import { apiRequest, type ApiRequest } from "./client";
import { ApiError } from "./errors";

export const INVENTORY_PAGE_SIZE = 20;

export const UNITS = ["KG", "LITER", "DOSE", "UNIT"] as const;
export const MOVEMENT_TYPES = [
  "IN_PURCHASE",
  "OUT_CONSUMPTION",
  "ADJUSTMENT_ADD",
  "ADJUSTMENT_SUB",
] as const;
export const INVOICE_STATUSES = [
  "DRAFT",
  "APPROVED",
  "PENDIENTE_CREDITO",
  "PAGO_PARCIAL",
  "PAID",
] as const;

export type UnitOfMeasure = (typeof UNITS)[number];
export type MovementType = (typeof MOVEMENT_TYPES)[number];
export type InvoiceStatus = (typeof INVOICE_STATUSES)[number];

export const UNIT_LABELS: Record<UnitOfMeasure, string> = {
  KG: "Kilogramo",
  LITER: "Litro",
  DOSE: "Dosis",
  UNIT: "Unidad",
};

export const MOVEMENT_LABELS: Record<MovementType, string> = {
  IN_PURCHASE: "Compra",
  OUT_CONSUMPTION: "Consumo",
  ADJUSTMENT_ADD: "Ajuste de entrada",
  ADJUSTMENT_SUB: "Ajuste de salida",
};

export const INVOICE_STATUS_LABELS: Record<InvoiceStatus, string> = {
  DRAFT: "Borrador",
  APPROVED: "Aprobada",
  PENDIENTE_CREDITO: "Pendiente de crédito",
  PAGO_PARCIAL: "Pago parcial",
  PAID: "Pagada",
};

const UUID_TEXT = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
  return UUID_TEXT.test(value.trim());
}

export type Category = {
  id: string;
  organization_id: string;
  name: string;
  description: string | null;
};

export type CategoryCreateBody = {
  name: string;
  description?: string;
};

export type Product = {
  id: string;
  organization_id: string;
  category_id: string;
  name: string;
  unit_of_measure: UnitOfMeasure;
  active_ingredient: string | null;
  withholding_period_days: number;
  min_stock_threshold: string;
};

export type ProductCreateBody = {
  category_id: string;
  name: string;
  unit_of_measure: UnitOfMeasure;
  active_ingredient?: string;
  withholding_period_days: number;
  min_stock_threshold: string;
};

export type Warehouse = {
  id: string;
  organization_id: string;
  farm_id: string;
  name: string;
  location_description: string | null;
};

export type WarehouseCreateBody = {
  name: string;
  location_description?: string;
};

export type InvoiceItemBody = {
  product_id: string;
  warehouse_id: string;
  quantity: string;
  unit_price: string;
};

export type InvoiceCreateBody = {
  supplier_tax_id: string;
  invoice_number: string;
  total_amount: string;
  items: InvoiceItemBody[];
};

export type InvoiceItem = {
  id: string;
  product_id: string;
  warehouse_id: string;
  quantity: string;
  unit_price: string;
  subtotal: string;
  weighted_average_cost_after: string;
  stock_after: string;
};

export type Invoice = {
  id: string;
  farm_id: string;
  supplier_tax_id: string;
  invoice_number: string;
  total_amount: string;
  balance_due: string;
  status: InvoiceStatus;
  created_at: string;
  items: InvoiceItem[];
};

export type PaymentCreateBody = {
  amount: string;
  reference?: string;
};

export type Payment = {
  id: string;
  invoice_id: string;
  farm_id: string;
  amount: string;
  reference: string | null;
  balance_due: string;
  status: InvoiceStatus;
  created_at: string;
};

export type OutflowLineBody = {
  product_id: string;
  quantity: string;
};

export type OutflowCreateBody = {
  warehouse_id: string;
  reference_id?: string;
  allow_deferred_negative: boolean;
  reason?: string;
  lines: OutflowLineBody[];
};

export type Movement = {
  id: string;
  warehouse_id: string;
  product_id: string;
  movement_type: MovementType;
  quantity: string;
  unit_cost: string;
  total_cost: string;
  weighted_average_cost_after: string;
  stock_after: string;
  reference_id: string | null;
  created_at: string;
};

export type Outflow = {
  warehouse_id: string;
  movements: Movement[];
};

export type KardexEntry = {
  id: string;
  warehouse_id: string;
  product_id: string;
  movement_type: MovementType;
  quantity: string;
  unit_cost: string;
  total_cost: string;
  weighted_average_cost_after: string;
  reference_id: string | null;
  created_at: string;
};

export type StockPosition = {
  product_id: string;
  product_name: string;
  unit_of_measure: UnitOfMeasure;
  withholding_period_days: number;
  quantity: string;
  weighted_average_cost: string;
  min_stock_threshold: string;
  below_min_stock: boolean;
};

export function createCategory(body: CategoryCreateBody, idempotencyKey: string): Promise<Category> {
  return write("/inventory/categories", body, idempotencyKey).then((response) =>
    parseCategory(response),
  );
}

export function createProduct(body: ProductCreateBody, idempotencyKey: string): Promise<Product> {
  return write("/inventory/products", body, idempotencyKey).then((response) => parseProduct(response));
}

export function createWarehouse(body: WarehouseCreateBody, idempotencyKey: string): Promise<Warehouse> {
  return write("/inventory/warehouses", body, idempotencyKey).then((response) =>
    parseWarehouse(response),
  );
}

export function createInvoice(body: InvoiceCreateBody, idempotencyKey: string): Promise<Invoice> {
  return write("/inventory/invoices", body, idempotencyKey).then((response) => parseInvoice(response));
}

export function createPayment(
  invoiceId: string,
  body: PaymentCreateBody,
  idempotencyKey: string,
): Promise<Payment> {
  return write(
    `/inventory/invoices/${encodeURIComponent(invoiceId)}/payments`,
    body,
    idempotencyKey,
  ).then((response) => parsePayment(response));
}

export function createOutflow(body: OutflowCreateBody, idempotencyKey: string): Promise<Outflow> {
  return write("/inventory/movements/outflow", body, idempotencyKey).then((response) =>
    parseOutflow(response),
  );
}

export function readStock(input: {
  warehouseId: string;
  limit: number;
  offset: number;
  signal?: AbortSignal;
}): Promise<StockPosition[]> {
  const path = withQuery(`/inventory/stock/${encodeURIComponent(input.warehouseId)}`, {
    limit: input.limit,
    offset: input.offset,
  });
  return read(path, input.signal).then((body) => parseList(body, "/inventory/stock/{warehouse_id}", parseStock));
}

export function readKardex(input: {
  warehouseId: string;
  productId?: string;
  limit: number;
  offset: number;
  signal?: AbortSignal;
}): Promise<KardexEntry[]> {
  const path = withQuery(`/inventory/kardex/${encodeURIComponent(input.warehouseId)}`, {
    product_id: input.productId,
    limit: input.limit,
    offset: input.offset,
  });
  return read(path, input.signal).then((body) =>
    parseList(body, "/inventory/kardex/{warehouse_id}", parseKardex),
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
  return apiRequest({
    includeAuth: true,
    includeFarmId: true,
    ...request,
  });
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

function whole(row: Record<string, unknown>, key: string, route: string): number {
  const value = row[key];
  if (typeof value === "number" && Number.isSafeInteger(value) && value >= 0) return value;
  throw contract(route);
}

function oneOf<T extends string>(value: unknown, allowed: readonly T[], route: string): T {
  if (typeof value === "string" && (allowed as readonly string[]).includes(value)) return value as T;
  throw contract(route);
}

function parseList<T>(value: unknown, route: string, parseItem: (item: unknown) => T): T[] {
  if (!Array.isArray(value)) throw contract(route);
  return value.map(parseItem);
}

function parseCategory(value: unknown): Category {
  const route = "/inventory/categories";
  const row = rec(value, route);
  return {
    id: text(row, "id", route),
    organization_id: text(row, "organization_id", route),
    name: text(row, "name", route),
    description: optText(row, "description", route),
  };
}

function parseProduct(value: unknown): Product {
  const route = "/inventory/products";
  const row = rec(value, route);
  return {
    id: text(row, "id", route),
    organization_id: text(row, "organization_id", route),
    category_id: text(row, "category_id", route),
    name: text(row, "name", route),
    unit_of_measure: oneOf(row.unit_of_measure, UNITS, route),
    active_ingredient: optText(row, "active_ingredient", route),
    withholding_period_days: whole(row, "withholding_period_days", route),
    min_stock_threshold: money(row, "min_stock_threshold", route),
  };
}

function parseWarehouse(value: unknown): Warehouse {
  const route = "/inventory/warehouses";
  const row = rec(value, route);
  return {
    id: text(row, "id", route),
    organization_id: text(row, "organization_id", route),
    farm_id: text(row, "farm_id", route),
    name: text(row, "name", route),
    location_description: optText(row, "location_description", route),
  };
}

function parseInvoice(value: unknown): Invoice {
  const route = "/inventory/invoices";
  const row = rec(value, route);
  return {
    id: text(row, "id", route),
    farm_id: text(row, "farm_id", route),
    supplier_tax_id: text(row, "supplier_tax_id", route),
    invoice_number: text(row, "invoice_number", route),
    total_amount: money(row, "total_amount", route),
    balance_due: money(row, "balance_due", route),
    status: oneOf(row.status, INVOICE_STATUSES, route),
    created_at: text(row, "created_at", route),
    items: parseList(row.items, route, (item) => parseInvoiceItem(item, route)),
  };
}

function parseInvoiceItem(value: unknown, route: string): InvoiceItem {
  const row = rec(value, route);
  return {
    id: text(row, "id", route),
    product_id: text(row, "product_id", route),
    warehouse_id: text(row, "warehouse_id", route),
    quantity: money(row, "quantity", route),
    unit_price: money(row, "unit_price", route),
    subtotal: money(row, "subtotal", route),
    weighted_average_cost_after: money(row, "weighted_average_cost_after", route),
    stock_after: money(row, "stock_after", route),
  };
}

function parsePayment(value: unknown): Payment {
  const route = "/inventory/invoices/{invoice_id}/payments";
  const row = rec(value, route);
  return {
    id: text(row, "id", route),
    invoice_id: text(row, "invoice_id", route),
    farm_id: text(row, "farm_id", route),
    amount: money(row, "amount", route),
    reference: optText(row, "reference", route),
    balance_due: money(row, "balance_due", route),
    status: oneOf(row.status, INVOICE_STATUSES, route),
    created_at: text(row, "created_at", route),
  };
}

function parseOutflow(value: unknown): Outflow {
  const route = "/inventory/movements/outflow";
  const row = rec(value, route);
  return {
    warehouse_id: text(row, "warehouse_id", route),
    movements: parseList(row.movements, route, (item) => parseMovement(item, route)),
  };
}

function parseMovement(value: unknown, route: string): Movement {
  const row = rec(value, route);
  return {
    id: text(row, "id", route),
    warehouse_id: text(row, "warehouse_id", route),
    product_id: text(row, "product_id", route),
    movement_type: oneOf(row.movement_type, MOVEMENT_TYPES, route),
    quantity: money(row, "quantity", route),
    unit_cost: money(row, "unit_cost", route),
    total_cost: money(row, "total_cost", route),
    weighted_average_cost_after: money(row, "weighted_average_cost_after", route),
    stock_after: money(row, "stock_after", route),
    reference_id: optText(row, "reference_id", route),
    created_at: text(row, "created_at", route),
  };
}

function parseKardex(value: unknown): KardexEntry {
  const route = "/inventory/kardex/{warehouse_id}";
  const row = rec(value, route);
  return {
    id: text(row, "id", route),
    warehouse_id: text(row, "warehouse_id", route),
    product_id: text(row, "product_id", route),
    movement_type: oneOf(row.movement_type, MOVEMENT_TYPES, route),
    quantity: money(row, "quantity", route),
    unit_cost: money(row, "unit_cost", route),
    total_cost: money(row, "total_cost", route),
    weighted_average_cost_after: money(row, "weighted_average_cost_after", route),
    reference_id: optText(row, "reference_id", route),
    created_at: text(row, "created_at", route),
  };
}

function parseStock(value: unknown): StockPosition {
  const route = "/inventory/stock/{warehouse_id}";
  const row = rec(value, route);
  return {
    product_id: text(row, "product_id", route),
    product_name: text(row, "product_name", route),
    unit_of_measure: oneOf(row.unit_of_measure, UNITS, route),
    withholding_period_days: whole(row, "withholding_period_days", route),
    quantity: money(row, "quantity", route),
    weighted_average_cost: money(row, "weighted_average_cost", route),
    min_stock_threshold: money(row, "min_stock_threshold", route),
    below_min_stock: flag(row, "below_min_stock", route),
  };
}
