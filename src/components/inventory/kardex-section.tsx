"use client";

import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import {
  Field,
  FormError,
  MutationNotice,
  QueryState,
  cardClass,
  formMessage,
  inputClass,
  primaryButtonClass,
  secondaryButtonClass,
} from "@/components/api-state";
import { useWrite } from "@/components/use-write";
import {
  INVENTORY_PAGE_SIZE,
  MOVEMENT_LABELS,
  createOutflow,
  readKardex,
} from "@/lib/api/inventory";
import { formatWhen } from "@/lib/format";
import { slowReadOptions } from "@/providers/query-provider";
import {
  readOptionalProductId,
  readOutflowCreate,
  readWarehouseId,
  type OutflowLineInput,
} from "@/lib/inventory-form";

const emptyLine = (): OutflowLineInput => ({ productId: "", quantity: "" });

export function KardexSection({ ready, farmId }: { ready: boolean; farmId: string }) {
  return (
    <div className="grid gap-4">
      <p className="text-sm">
        El único egreso que expone el contrato es el consumo. Compras, ajustes y ese consumo se leen
        en el kárdex, de 20 en 20.
      </p>
      <OutflowForm ready={ready} farmId={farmId} />
      <KardexHistory ready={ready} farmId={farmId} />
    </div>
  );
}

function OutflowForm({ ready, farmId }: { ready: boolean; farmId: string }) {
  const queryClient = useQueryClient();
  const [warehouseId, setWarehouseId] = useState("");
  const [referenceId, setReferenceId] = useState("");
  const [allowNegative, setAllowNegative] = useState(false);
  const [reason, setReason] = useState("");
  const [lines, setLines] = useState<OutflowLineInput[]>([emptyLine()]);
  const [formError, setFormError] = useState<string | null>(null);
  const create = useWrite(createOutflow);
  const created = create.isSuccess ? create.data : null;

  function submit(event: FormEvent) {
    event.preventDefault();
    if (create.isPending) return;
    if (!ready) {
      setFormError("Falta el token o la finca activa.");
      return;
    }
    try {
      const body = readOutflowCreate({ warehouseId, referenceId, allowNegative, reason, lines });
      setFormError(null);
      create.mutate(body, {
        onSuccess: () => {
          void queryClient.invalidateQueries({
            queryKey: ["inventory", farmId, "stock", body.warehouse_id],
          });
          void queryClient.invalidateQueries({
            queryKey: ["inventory", farmId, "kardex", body.warehouse_id],
          });
        },
      });
    } catch (error) {
      setFormError(formMessage(error));
    }
  }

  return (
    <form className={cardClass} onSubmit={submit}>
      <h2 className="text-lg font-semibold">Egreso por consumo</h2>
      <p className="text-sm">
        POST /inventory/movements/outflow. Si el envío no se confirma, el reintento manual usa la misma
        clave.
      </p>
      <Field label="Id de la bodega">
        <input value={warehouseId} onChange={(event) => setWarehouseId(event.target.value)} autoComplete="off" className={inputClass} />
      </Field>
      <Field label="Id de referencia, si aplica">
        <input value={referenceId} onChange={(event) => setReferenceId(event.target.value)} autoComplete="off" className={inputClass} />
      </Field>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={allowNegative} onChange={(event) => setAllowNegative(event.target.checked)} />
        Permitir inventario negativo
      </label>
      <Field label="Motivo">
        <input value={reason} onChange={(event) => setReason(event.target.value)} autoComplete="off" className={inputClass} />
      </Field>
      <div className="grid gap-2">
        {lines.map((line, index) => (
          <div key={index} className="grid gap-2 border-t border-stone-200 pt-2">
            <Field label="Id del insumo">
              <input
                value={line.productId}
                onChange={(event) =>
                  setLines(lines.map((row, rowIndex) =>
                    rowIndex === index ? { ...row, productId: event.target.value } : row,
                  ))
                }
                autoComplete="off"
                className={inputClass}
              />
            </Field>
            <Field label="Cantidad">
              <input
                value={line.quantity}
                onChange={(event) =>
                  setLines(lines.map((row, rowIndex) =>
                    rowIndex === index ? { ...row, quantity: event.target.value } : row,
                  ))
                }
                inputMode="decimal"
                autoComplete="off"
                className={inputClass}
              />
            </Field>
            {lines.length > 1 ? (
              <button
                type="button"
                className={secondaryButtonClass}
                onClick={() => setLines(lines.filter((_, rowIndex) => rowIndex !== index))}
              >
                Quitar línea
              </button>
            ) : null}
          </div>
        ))}
        <button type="button" className={secondaryButtonClass} onClick={() => setLines([...lines, emptyLine()])}>
          Añadir línea
        </button>
      </div>
      <button
        type="submit"
        disabled={!ready || create.isPending}
        aria-describedby={ready ? undefined : "inventory-session"}
        className={primaryButtonClass}
      >
        {create.isPending ? "Enviando…" : "Registrar egreso"}
      </button>
      <FormError message={formError} />
      <MutationNotice
        pending={create.isPending}
        paused={create.isPaused}
        error={create.isError ? create.error : null}
        success={created ? `Egreso registrado. ${created.movements.length} movimientos.` : null}
      />
      {created ? (
        <ul className="grid gap-1 text-sm">
          {created.movements.map((movement) => (
            <li key={movement.id}>
              {MOVEMENT_LABELS[movement.movement_type]}. Cantidad {movement.quantity}. Existencia{" "}
              {movement.stock_after}.
            </li>
          ))}
        </ul>
      ) : null}
    </form>
  );
}

function KardexHistory({ ready, farmId }: { ready: boolean; farmId: string }) {
  const [warehouseDraft, setWarehouseDraft] = useState("");
  const [productDraft, setProductDraft] = useState("");
  const [warehouseId, setWarehouseId] = useState<string | null>(null);
  const [productId, setProductId] = useState<string | undefined>(undefined);
  const [formError, setFormError] = useState<string | null>(null);
  const kardex = useInfiniteQuery({
    ...slowReadOptions,
    queryKey: ["inventory", farmId, "kardex", warehouseId, productId ?? ""],
    initialPageParam: 0,
    queryFn: ({ pageParam, signal }) =>
      readKardex({
        warehouseId: warehouseId ?? "",
        productId,
        limit: INVENTORY_PAGE_SIZE,
        offset: pageParam,
        signal,
      }),
    getNextPageParam: (lastPage, _pages, lastParam) =>
      lastPage.length < INVENTORY_PAGE_SIZE ? undefined : lastParam + INVENTORY_PAGE_SIZE,
    enabled: ready && warehouseId !== null,
  });
  const rows = kardex.data?.pages.flat() ?? [];

  function consult(event: FormEvent) {
    event.preventDefault();
    try {
      const nextWarehouse = readWarehouseId(warehouseDraft);
      const nextProduct = readOptionalProductId(productDraft);
      setFormError(null);
      setWarehouseId(nextWarehouse);
      setProductId(nextProduct);
      if (warehouseId === nextWarehouse && productId === nextProduct) void kardex.refetch();
    } catch (error) {
      setFormError(formMessage(error));
    }
  }

  return (
    <section className={cardClass}>
      <h2 className="text-lg font-semibold">Kárdex</h2>
      <p className="text-sm">GET /inventory/kardex/{"{warehouse_id}"}. Puedes filtrar por insumo.</p>
      <form className="grid gap-2" onSubmit={consult}>
        <Field label="Id de la bodega">
          <input value={warehouseDraft} onChange={(event) => setWarehouseDraft(event.target.value)} autoComplete="off" className={inputClass} />
        </Field>
        <Field label="Id del insumo, si quieres filtrar">
          <input value={productDraft} onChange={(event) => setProductDraft(event.target.value)} autoComplete="off" className={inputClass} />
        </Field>
        <button
          type="submit"
          disabled={!ready}
          aria-describedby={ready ? undefined : "inventory-session"}
          className={secondaryButtonClass}
        >
          Consultar kárdex
        </button>
        <FormError message={formError} />
      </form>
      {warehouseId ? (
        <QueryState
          enabled={ready}
          query={kardex}
          empty={kardex.isSuccess && rows.length === 0}
          emptyMessage="No hay movimientos para este filtro."
        >
          <p role="status">
            {kardex.isFetchingNextPage
              ? "Cargando más movimientos."
              : `Mostrando ${rows.length} movimientos.`}
          </p>
          <ul className="grid gap-2 text-sm">
            {rows.map((entry) => (
              <li key={entry.id} className="break-words">
                {formatWhen(entry.created_at)}. {MOVEMENT_LABELS[entry.movement_type]}. Cantidad{" "}
                {entry.quantity}. Costo {entry.unit_cost}. Total {entry.total_cost}. Promedio{" "}
                {entry.weighted_average_cost_after}. Insumo {entry.product_id}.
              </li>
            ))}
          </ul>
          {kardex.hasNextPage ? (
            <button
              type="button"
              disabled={!ready || kardex.isFetchingNextPage}
              aria-describedby={ready ? undefined : "inventory-session"}
              onClick={() => void kardex.fetchNextPage()}
              className={secondaryButtonClass}
            >
              {kardex.isFetchingNextPage ? "Cargando…" : "Cargar más"}
            </button>
          ) : null}
        </QueryState>
      ) : (
        <p role="status">Escribe el UUID de la bodega para ver el kárdex.</p>
      )}
    </section>
  );
}
