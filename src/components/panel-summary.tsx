"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  GOVERNANCE_PREVIEW_SIZE,
  readAudit,
  readConflicts,
  readRolesOverview,
} from "@/lib/api/governance";
import { shellCopy } from "@/lib/copy/shell";
import { formatWhen } from "@/lib/format";
import { useSession } from "@/providers";
import { QueryState, cardClass } from "./api-state";

const LINKS = [
  { href: "/governance?seccion=fincas", label: shellCopy.farms },
  { href: "/governance?seccion=roles", label: shellCopy.roles },
  { href: "/governance?seccion=contratos", label: shellCopy.contracts },
  { href: "/governance?seccion=control", label: shellCopy.control },
] as const;

export function PanelSummary() {
  const { session } = useSession();
  const farmId = session?.farmId ?? "";
  const ready = Boolean(session?.accessToken && farmId);
  const roles = useQuery({
    queryKey: ["governance", farmId, "roles"],
    queryFn: ({ signal }) => readRolesOverview(signal),
    enabled: ready,
  });
  const conflicts = useQuery({
    queryKey: ["governance", farmId, "conflicts", "preview"],
    queryFn: ({ signal }) =>
      readConflicts({ limit: GOVERNANCE_PREVIEW_SIZE, offset: 0, signal }),
    enabled: ready,
  });
  const audit = useQuery({
    queryKey: ["governance", farmId, "audit", "", "preview"],
    queryFn: ({ signal }) =>
      readAudit({ limit: GOVERNANCE_PREVIEW_SIZE, offset: 0, signal }),
    enabled: ready,
  });

  return (
    <section className="grid gap-4">
      <header>
        <h1 className="text-2xl font-semibold">{shellCopy.homeTitle}</h1>
        <p className="mt-2 text-base">{shellCopy.homeDescription}</p>
      </header>
      <p className={cardClass} role="status" aria-live="polite">
        {farmId ? shellCopy.activeFarmSentence(farmId) : shellCopy.noFarm}{" "}
        {session?.accessToken ? shellCopy.tokenStored : shellCopy.noToken}
      </p>
      <nav aria-label={shellCopy.homeNav} className="grid gap-2 sm:grid-cols-2">
        {LINKS.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            prefetch={false}
            className="rounded-md border border-cs-text-primary/20 bg-cs-bg-surface px-3 py-3 text-sm"
          >
            {link.label}
          </Link>
        ))}
      </nav>
      <section className={cardClass}>
        <h2 className="text-lg font-semibold">{shellCopy.rolesHeading}</h2>
        <QueryState
          enabled={ready}
          query={roles}
          empty={false}
          emptyMessage=""
        >
          {roles.data ? (
            <p role="status" aria-live="polite">
              {shellCopy.rolesCount(roles.data.catalog.length, roles.data.assignments.length)}
            </p>
          ) : null}
        </QueryState>
      </section>
      <section className={cardClass}>
        <h2 className="text-lg font-semibold">{shellCopy.pendingConflicts}</h2>
        <QueryState
          enabled={ready}
          query={conflicts}
          empty={conflicts.isSuccess && (conflicts.data?.length ?? 0) === 0}
          emptyMessage={shellCopy.noPendingConflicts}
        >
          <p role="status">
            {shellCopy.showing(
              conflicts.data?.length ?? 0,
              shellCopy.conflict,
              shellCopy.conflicts,
            )}
          </p>
          <ul className="grid gap-2 text-sm">
            {conflicts.data?.map((conflict) => (
              <li key={conflict.id}>
                {conflict.entity_name}. {formatWhen(conflict.created_at)}.
              </li>
            ))}
          </ul>
          {conflicts.data && conflicts.data.length === GOVERNANCE_PREVIEW_SIZE ? (
            <p className="text-sm">{shellCopy.firstItems(GOVERNANCE_PREVIEW_SIZE)}</p>
          ) : null}
        </QueryState>
      </section>
      <section className={cardClass}>
        <h2 className="text-lg font-semibold">{shellCopy.recentAudit}</h2>
        <QueryState
          enabled={ready}
          query={audit}
          empty={audit.isSuccess && (audit.data?.length ?? 0) === 0}
          emptyMessage={shellCopy.noAudit}
        >
          <p role="status">
            {shellCopy.showing(audit.data?.length ?? 0, shellCopy.event, shellCopy.events)}
          </p>
          <ul className="grid gap-2 text-sm">
            {audit.data?.map((entry) => (
              <li key={entry.id}>
                {formatWhen(entry.timestamp)}. {entry.action}. {entry.entity_name}.
              </li>
            ))}
          </ul>
          {audit.data && audit.data.length === GOVERNANCE_PREVIEW_SIZE ? (
            <p className="text-sm">{shellCopy.firstItems(GOVERNANCE_PREVIEW_SIZE)}</p>
          ) : null}
        </QueryState>
      </section>
    </section>
  );
}
