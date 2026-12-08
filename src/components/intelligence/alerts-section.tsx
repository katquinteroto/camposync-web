"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import {
  QueryState,
  cardClass,
  secondaryButtonClass,
} from "@/components/api-state";
import { nextOffset } from "@/components/paged-result";
import {
  CONFIDENCE_LABELS,
  INTELLIGENCE_PAGE_SIZE,
  RULE_LABELS,
  SEVERITY_LABELS,
  readAlerts,
} from "@/lib/api/intelligence";
import { formatWhen } from "@/lib/format";
import { slowReadOptions } from "@/providers/query-provider";
import { intelligenceCopy } from "@/lib/copy/intelligence";
import { shellCopy } from "@/lib/copy/shell";

const SESSION = "intelligence-session";

export function AlertsSection({ ready, farmId }: { ready: boolean; farmId: string }) {
  const alerts = useInfiniteQuery({
    ...slowReadOptions,
    queryKey: ["intelligence", farmId, "alerts"],
    initialPageParam: 0,
    queryFn: ({ pageParam, signal }) =>
      readAlerts({ limit: INTELLIGENCE_PAGE_SIZE, offset: pageParam, signal }),
    getNextPageParam: (lastPage, _pages, lastParam) =>
      nextOffset(lastPage, lastParam, INTELLIGENCE_PAGE_SIZE),
    enabled: ready,
  });
  const rows = alerts.data?.pages.flat() ?? [];

  return (
    <section className={cardClass}>
      <h2 className="text-lg font-semibold">{intelligenceCopy.alertas}</h2>
      <p className="text-sm">{intelligenceCopy.getIntelligenceAlertsDe20En}</p>
      <button
        type="button"
        disabled={!ready || alerts.isFetching}
        aria-describedby={ready ? undefined : SESSION}
        onClick={() => void alerts.refetch()}
        className={secondaryButtonClass}
      >
        {alerts.isFetching ? shellCopy.loading : intelligenceCopy.actualizarAlertas}
      </button>
      <QueryState
        enabled={ready}
        query={alerts}
        empty={alerts.isSuccess && rows.length === 0}
        emptyMessage={intelligenceCopy.estaFincaNoTieneAlertas}
      >
        <p role="status">
          {alerts.isFetching && !alerts.isLoading
            ? shellCopy.loading
            : `${intelligenceCopy.mostrando}${rows.length} ${rows.length === 1 ? "alerta" : "alertas"}.`}
        </p>
        <ul className="grid gap-3">
          {rows.map((item) => {
            const evidence = JSON.stringify(item.evidence);
            return (
              <li key={item.id} className="grid gap-1 break-all text-sm">
                <p>
                  <span className="font-semibold">{RULE_LABELS[item.rule_code]}</span>
                  {`. ${SEVERITY_LABELS[item.severity]}. ${CONFIDENCE_LABELS[item.confidence_mode]}. ${formatWhen(item.created_at)}.`}
                </p>
                <p>Motivo: {item.evidence_summary || intelligenceCopy.sinResumen}</p>
                <p>Acción sugerida: {item.recommended_action || intelligenceCopy.sinAccion}</p>
                <p>{evidence === "{}" ? intelligenceCopy.sinEvidenciaAdicional : `${intelligenceCopy.evidencia}${evidence}.`}</p>
              </li>
            );
          })}
        </ul>
        {alerts.hasNextPage ? (
          <button
            type="button"
            disabled={!ready || alerts.isFetching}
            aria-describedby={ready ? undefined : SESSION}
            onClick={() => void alerts.fetchNextPage()}
            className={secondaryButtonClass}
          >
            {alerts.isFetching ? shellCopy.loadingMore : shellCopy.loadMore}
          </button>) : null}</QueryState>
    </section>
  );
}
