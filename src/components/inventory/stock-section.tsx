"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import {
  Field,
  FormError,
  QueryState,
  cardClass,
  formMessage,
  inputClass,
  secondaryButtonClass,
} from "@/components/api-state";
import { INVENTORY_PAGE_SIZE, UNIT_LABELS, readStock } from "@/lib/api/inventory";
import { readWarehouseId } from "@/lib/inventory-form";
import { slowReadOptions } from "@/providers/query-provider";
import { inventoryCopy } from "@/lib/copy/inventory";
import { shellCopy } from "@/lib/copy/shell";

export function StockSection({ ready, farmId }: { ready: boolean; farmId: string }) {
  const [draft, setDraft] = useState("");
  const [warehouseId, setWarehouseId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const stock = useInfiniteQuery({
    ...slowReadOptions,
    queryKey: ["inventory", farmId, "stock", warehouseId],
    initialPageParam: 0,
    queryFn: ({ pageParam, signal }) =>
      readStock({
        warehouseId: warehouseId ?? "",
        limit: INVENTORY_PAGE_SIZE,
        offset: pageParam,
        signal,
      }),
    getNextPageParam: (lastPage, _pages, lastParam) =>
      lastPage.length < INVENTORY_PAGE_SIZE ? undefined : lastParam + INVENTORY_PAGE_SIZE,
    enabled: ready && warehouseId !== null,
  });
  const rows = stock.data?.pages.flat() ?? [];

  function consult(event: FormEvent) {
    event.preventDefault();
    try {
      const next = readWarehouseId(draft);
      setFormError(null);
      setWarehouseId(next);
      if (warehouseId === next) void stock.refetch();
    } catch (error) {
      setFormError(formMessage(error));
    }
  }

  return (
    <section className={cardClass}>
      <h2 className="text-lg font-semibold">{inventoryCopy.existencias}</h2>
      <p className="text-sm">
        GET /inventory/stock/{"{warehouse_id}"}, de 20 en 20, para la finca de X-Farm-ID. Incluye
        unidad, retiro, mínimo y si está por debajo.
      </p>
      <form className="grid gap-2" onSubmit={consult}>
        <Field label={inventoryCopy.idDeLaBodega}>
          <input value={draft} onChange={(event) => setDraft(event.target.value)} autoComplete="off" className={inputClass} />
        </Field>
        <button
          type="submit"
          disabled={!ready}
          aria-describedby={ready ? undefined : "inventory-session"}
          className={secondaryButtonClass}
        >{inventoryCopy.consultarExistencias}</button>
        <FormError message={formError} />
      </form>
      {warehouseId ? (
        <QueryState
          enabled={ready}
          query={stock}
          empty={stock.isSuccess && rows.length === 0}
          emptyMessage={inventoryCopy.estaBodegaNoTieneExistencias}
        >
          <p role="status">
            {stock.isFetchingNextPage
              ? inventoryCopy.cargandoMasExistencias
              : `${inventoryCopy.mostrando}${rows.length}${inventoryCopy.existencias2}`}
          </p>
          <ul className="grid gap-2">
            {rows.map((item) => (
              <li key={item.product_id} className="break-words text-sm">
                <span className="font-semibold">{item.product_name}</span>
                {". "}
                {item.quantity} {UNIT_LABELS[item.unit_of_measure]}. Costo promedio{" "}
                {item.weighted_average_cost}. Mínimo {item.min_stock_threshold}.{" "}
                {item.below_min_stock ? inventoryCopy.porDebajoDelMinimo : inventoryCopy.enElMinimoOPorEncima}{" "}
                {item.withholding_period_days === 0
                  ? inventoryCopy.sinPeriodoDeRetiro
                  : `${inventoryCopy.retiro2}${item.withholding_period_days}${inventoryCopy.dias}`}
              </li>
            ))}
          </ul>
          {stock.hasNextPage ? (
            <button
              type="button"
              disabled={!ready || stock.isFetchingNextPage}
              aria-describedby={ready ? undefined : "inventory-session"}
              onClick={() => void stock.fetchNextPage()}
              className={secondaryButtonClass}
            >
              {stock.isFetchingNextPage ? shellCopy.loadingMore : shellCopy.loadMore}
            </button>) : null}</QueryState>
      ) : (
        <p role="status">{inventoryCopy.escribeElUuidDeLaBodega2}</p>
      )}
    </section>
  );
}
