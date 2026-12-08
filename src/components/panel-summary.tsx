"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  GOVERNANCE_PREVIEW_SIZE,
  readAudit,
  readConflicts,
  readRolesOverview,
} from "@/lib/api/governance";
import { formatWhen } from "@/lib/format";
import { useSession } from "@/providers";
import { QueryState, cardClass } from "./api-state";

const LINKS = [
  { href: "/governance?seccion=fincas", label: "Fincas" },
  { href: "/governance?seccion=roles", label: "Roles y permisos" },
  { href: "/governance?seccion=contratos", label: "Contratos y tarifas" },
  { href: "/governance?seccion=control", label: "Aprobación, auditoría y conflictos" },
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
        <h1 className="text-2xl font-semibold">Panel general</h1>
        <p className="mt-2 text-base">
          Estado de la sesión y un recorte de gobernanza. Las listas completas se piden al abrir el
          módulo.
        </p>
      </header>
      <p className={cardClass} role="status" aria-live="polite">
        {farmId ? `Finca activa: ${farmId}.` : "Sin finca activa."}{" "}
        {session?.accessToken ? "Token guardado en este navegador." : "Sin token."}
      </p>
      <nav aria-label="Accesos de gobernanza" className="grid gap-2 sm:grid-cols-2">
        {LINKS.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            prefetch={false}
            className="rounded-md border border-stone-300 bg-white px-3 py-3 text-sm"
          >
            {link.label}
          </Link>
        ))}
      </nav>
      <section className={cardClass}>
        <h2 className="text-lg font-semibold">Roles</h2>
        <QueryState
          enabled={ready}
          query={roles}
          empty={false}
          emptyMessage=""
        >
          {roles.data ? (
            <p role="status" aria-live="polite">
              Catálogo {roles.data.catalog.length}. Asignaciones {roles.data.assignments.length}.
            </p>
          ) : null}
        </QueryState>
      </section>
      <section className={cardClass}>
        <h2 className="text-lg font-semibold">Conflictos pendientes</h2>
        <QueryState
          enabled={ready}
          query={conflicts}
          empty={conflicts.isSuccess && (conflicts.data?.length ?? 0) === 0}
          emptyMessage="Sin conflictos pendientes."
        >
          <p role="status">
            {`Mostrando ${conflicts.data?.length ?? 0} ${conflicts.data?.length === 1 ? "conflicto" : "conflictos"}.`}
          </p>
          <ul className="grid gap-2 text-sm">
            {conflicts.data?.map((conflict) => (
              <li key={conflict.id}>
                {conflict.entity_name}. {formatWhen(conflict.created_at)}.
              </li>
            ))}
          </ul>
          {conflicts.data && conflicts.data.length === GOVERNANCE_PREVIEW_SIZE ? (
            <p className="text-sm">Mostrando los primeros {GOVERNANCE_PREVIEW_SIZE}.</p>
          ) : null}
        </QueryState>
      </section>
      <section className={cardClass}>
        <h2 className="text-lg font-semibold">Auditoría reciente</h2>
        <QueryState
          enabled={ready}
          query={audit}
          empty={audit.isSuccess && (audit.data?.length ?? 0) === 0}
          emptyMessage="Sin eventos de auditoría."
        >
          <p role="status">
            {`Mostrando ${audit.data?.length ?? 0} ${audit.data?.length === 1 ? "evento" : "eventos"}.`}
          </p>
          <ul className="grid gap-2 text-sm">
            {audit.data?.map((entry) => (
              <li key={entry.id}>
                {formatWhen(entry.timestamp)}. {entry.action}. {entry.entity_name}.
              </li>
            ))}
          </ul>
          {audit.data && audit.data.length === GOVERNANCE_PREVIEW_SIZE ? (
            <p className="text-sm">Mostrando los primeros {GOVERNANCE_PREVIEW_SIZE}.</p>
          ) : null}
        </QueryState>
      </section>
    </section>
  );
}
