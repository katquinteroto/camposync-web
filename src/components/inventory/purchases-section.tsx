"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import {
  Field,
  FormError,
  MutationNotice,
  cardClass,
  formMessage,
  inputClass,
  primaryButtonClass,
  secondaryButtonClass,
} from "@/components/api-state";
import { useWrite } from "@/components/use-write";
import {
  INVOICE_STATUS_LABELS,
  createInvoice,
  createPayment,
} from "@/lib/api/inventory";
import { formatWhen } from "@/lib/format";
import {
  previewInvoiceTotal,
  readInvoiceCreate,
  readPaymentCreate,
  type InvoiceLineInput,
} from "@/lib/inventory-form";
import { inventoryCopy } from "@/lib/copy/inventory";
import { shellCopy } from "@/lib/copy/shell";

const emptyLine = (): InvoiceLineInput => ({
  productId: "",
  warehouseId: "",
  quantity: "",
  unitPrice: "",
});

export function PurchasesSection({ ready, farmId }: { ready: boolean; farmId: string }) {
  return (
    <div className="grid gap-4">
      <p className="text-sm">{inventoryCopy.elContratoRegistraFacturasYAbonos}</p>
      <InvoiceForm ready={ready} farmId={farmId} />
      <PaymentForm ready={ready} />
    </div>
  );
}

function InvoiceForm({ ready, farmId }: { ready: boolean; farmId: string }) {
  const queryClient = useQueryClient();
  const [supplierTaxId, setSupplierTaxId] = useState("");
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [items, setItems] = useState<InvoiceLineInput[]>([emptyLine()]);
  const [formError, setFormError] = useState<string | null>(null);
  const create = useWrite(createInvoice);
  const created = create.isSuccess ? create.data : null;
  const total = previewInvoiceTotal(items);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (create.isPending) return;
    if (!ready) {
      setFormError(shellCopy.missingSession);
      return;
    }
    try {
      const body = readInvoiceCreate({ supplierTaxId, invoiceNumber, items });
      setFormError(null);
      create.mutate(body, {
        onSuccess: () => {
          const warehouses = new Set(body.items.map((item) => item.warehouse_id));
          for (const warehouseId of warehouses) {
            void queryClient.invalidateQueries({
              queryKey: ["inventory", farmId, "stock", warehouseId],
            });
            void queryClient.invalidateQueries({
              queryKey: ["inventory", farmId, "kardex", warehouseId],
            });
          }
        },
      });
    } catch (error) {
      setFormError(formMessage(error));
    }
  }

  return (
    <form className={cardClass} onSubmit={submit}>
      <h2 className="text-lg font-semibold">{inventoryCopy.facturaDeCompra}</h2>
      <p className="text-sm">{inventoryCopy.postInventoryInvoicesConUnaSola}</p>
      <Field label={inventoryCopy.nitDelProveedor}>
        <input value={supplierTaxId} onChange={(event) => setSupplierTaxId(event.target.value)} autoComplete="off" className={inputClass} />
      </Field>
      <Field label={inventoryCopy.numeroDeFactura}>
        <input value={invoiceNumber} onChange={(event) => setInvoiceNumber(event.target.value)} autoComplete="off" className={inputClass} />
      </Field>
      <div className="grid gap-2">
        <p className="text-sm font-semibold">{inventoryCopy.items}</p>
        {items.map((item, index) => (
          <div key={index} className="grid gap-2 border-t border-cs-text-primary/15 pt-2">
            <Field label={inventoryCopy.idDelInsumo}>
              <input
                value={item.productId}
                onChange={(event) => updateItem(index, { productId: event.target.value })}
                autoComplete="off"
                className={inputClass}
              />
            </Field>
            <Field label={inventoryCopy.idDeLaBodega}>
              <input
                value={item.warehouseId}
                onChange={(event) => updateItem(index, { warehouseId: event.target.value })}
                autoComplete="off"
                className={inputClass}
              />
            </Field>
            <Field label={inventoryCopy.cantidad}>
              <input
                value={item.quantity}
                onChange={(event) => updateItem(index, { quantity: event.target.value })}
                inputMode="decimal"
                autoComplete="off"
                className={inputClass}
              />
            </Field>
            <Field label={inventoryCopy.precioUnitario}>
              <input
                value={item.unitPrice}
                onChange={(event) => updateItem(index, { unitPrice: event.target.value })}
                inputMode="decimal"
                autoComplete="off"
                className={inputClass}
              />
            </Field>
            {items.length > 1 ? (
              <button
                type="button"
                className={secondaryButtonClass}
                onClick={() => setItems(items.filter((_, rowIndex) => rowIndex !== index))}
              >{inventoryCopy.quitarItem}</button>) : null}</div>
        ))}
        <button type="button" className={secondaryButtonClass} onClick={() => setItems([...items, emptyLine()])}>{inventoryCopy.anadirItem}</button>
      </div>
      <p role="status">{total ? `${inventoryCopy.totalQueSeEnviara}${total}.` : inventoryCopy.elTotalSeCalculaAlCompletar}</p>
      <button
        type="submit"
        disabled={!ready || create.isPending}
        aria-describedby={ready ? undefined : "inventory-session"}
        className={primaryButtonClass}
      >
        {create.isPending ? shellCopy.sending : inventoryCopy.registrarFactura}
      </button>
      <FormError message={formError} />
      <MutationNotice
        pending={create.isPending}
        paused={create.isPaused}
        error={create.isError ? create.error : null}
        success={
          created
            ? `${inventoryCopy.factura}${created.invoice_number}${inventoryCopy.registradaId}${created.id}${inventoryCopy.saldo}${created.balance_due}. ${INVOICE_STATUS_LABELS[created.status]}. ${formatWhen(created.created_at)}.`
            : null
        }
      />
      {created ? (
        <ul className="grid gap-1 text-sm">
          {created.items.map((item) => (
            <li key={item.id}>
              {item.quantity} × {item.unit_price}. Subtotal {item.subtotal}. Existencia {item.stock_after}.
            </li>
          ))}
        </ul>) : null}</form>
  );

  function updateItem(index: number, patch: Partial<InvoiceLineInput>) {
    setItems(items.map((row, rowIndex) => (rowIndex === index ? { ...row, ...patch } : row)));
  }
}

function PaymentForm({ ready }: { ready: boolean }) {
  const [invoiceId, setInvoiceId] = useState("");
  const [amount, setAmount] = useState("");
  const [reference, setReference] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const create = useWrite(
    (body: { invoiceId: string; payment: Parameters<typeof createPayment>[1] }, key: string) =>
      createPayment(body.invoiceId, body.payment, key),
  );
  const created = create.isSuccess ? create.data : null;

  function submit(event: FormEvent) {
    event.preventDefault();
    if (create.isPending) return;
    if (!ready) {
      setFormError(shellCopy.missingSession);
      return;
    }
    try {
      const parsed = readPaymentCreate({ invoiceId, amount, reference });
      setFormError(null);
      create.mutate({ invoiceId: parsed.invoiceId, payment: parsed.body });
    } catch (error) {
      setFormError(formMessage(error));
    }
  }

  return (
    <form className={cardClass} onSubmit={submit}>
      <h2 className="text-lg font-semibold">{inventoryCopy.abono}</h2>
      <p className="text-sm">POST /inventory/invoices/{"{invoice_id}"}/payments.</p>
      <Field label={inventoryCopy.idDeLaFactura}>
        <input value={invoiceId} onChange={(event) => setInvoiceId(event.target.value)} autoComplete="off" className={inputClass} />
      </Field>
      <Field label={inventoryCopy.valorDelAbono}>
        <input value={amount} onChange={(event) => setAmount(event.target.value)} inputMode="decimal" autoComplete="off" className={inputClass} />
      </Field>
      <Field label={inventoryCopy.referenciaSiAplica}>
        <input value={reference} onChange={(event) => setReference(event.target.value)} autoComplete="off" className={inputClass} />
      </Field>
      <button
        type="submit"
        disabled={!ready || create.isPending}
        aria-describedby={ready ? undefined : "inventory-session"}
        className={primaryButtonClass}
      >
        {create.isPending ? shellCopy.sending : inventoryCopy.registrarAbono}
      </button>
      <FormError message={formError} />
      <MutationNotice
        pending={create.isPending}
        paused={create.isPaused}
        error={create.isError ? create.error : null}
        success={
          created
            ? `${inventoryCopy.abono2}${created.amount}${inventoryCopy.registradoSaldo}${created.balance_due}. ${INVOICE_STATUS_LABELS[created.status]}.`
            : null
        }
      />
    </form>
  );
}
