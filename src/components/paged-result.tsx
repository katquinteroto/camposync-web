"use client";

import type { ReactNode } from "react";
import { QueryState, secondaryButtonClass } from "@/components/api-state";
import { shellCopy } from "@/lib/copy/shell";

type PageQuery = {
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  fetchStatus: "fetching" | "paused" | "idle";
  data: unknown;
  isSuccess: boolean;
  isFetchingNextPage: boolean;
  hasNextPage: boolean;
  fetchNextPage: () => Promise<unknown>;
};

export function PagedResult({
  ready,
  sessionId,
  query,
  count,
  one,
  many,
  emptyMessage,
  children,
}: {
  ready: boolean;
  sessionId: string;
  query: PageQuery;
  count: number;
  one: string;
  many: string;
  emptyMessage: string;
  children: ReactNode;
}) {
  return (
    <QueryState
      enabled={ready}
      query={query}
      empty={query.isSuccess && count === 0}
      emptyMessage={emptyMessage}
    >
      <p role="status">
        {query.isFetchingNextPage ? shellCopy.loadingMoreNoun(many) : shellCopy.showing(count, one, many)}
      </p>
      {children}
      {query.hasNextPage ? (
        <button
          type="button"
          disabled={!ready || query.isFetchingNextPage}
          aria-describedby={ready ? undefined : sessionId}
          onClick={() => void query.fetchNextPage()}
          className={secondaryButtonClass}
        >
          {query.isFetchingNextPage ? shellCopy.loadingMore : shellCopy.loadMore}
        </button>
      ) : null}
    </QueryState>
  );
}

export function nextOffset(lastPage: unknown[], lastParam: number, pageSize: number): number | undefined {
  return lastPage.length < pageSize ? undefined : lastParam + pageSize;
}
