"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useSession } from "@/providers";
import { AccountsSection } from "./accounts-section";
import { DisbursementsSection } from "./disbursements-section";
import { MovementsSection } from "./movements-section";
import { TransfersSection } from "./transfers-section";

const SECTIONS = [
  { id: "cuentas", label: "Cuentas" },
  { id: "movimientos", label: "Movimientos" },
  { id: "transferencias", label: "Transferencias" },
  { id: "desembolsos", label: "Desembolsos" },
] as const;

type SectionId = (typeof SECTIONS)[number]["id"];

function isSection(value: string | null): value is SectionId {
  return SECTIONS.some((section) => section.id === value);
}

export function FinancePanel() {
  const searchParams = useSearchParams();
  const requested = searchParams.get("seccion");
  const section: SectionId = isSection(requested) ? requested : "cuentas";
  const { session } = useSession();
  const farmId = session?.farmId ?? "";
  const ready = Boolean(session?.accessToken && farmId);

  return (
    <section className="grid gap-4">
      <header>
        <h1 className="text-2xl font-semibold">Finanzas</h1>
        <p className="mt-2 text-base">
          Cuentas, movimientos, transferencias y desembolsos de la finca activa. Cada sección consulta
          solo cuando la abres.
        </p>
      </header>
      <p id="finance-session" role="status">
        {farmId ? `Finca activa: ${farmId}.` : "Sin finca activa."}{" "}
        {session?.accessToken ? "Token guardado en este navegador." : "Sin token."}
      </p>
      <div role="tablist" aria-label="Secciones de finanzas" className="flex flex-wrap gap-2">
        {SECTIONS.map((item) => {
          const selected = item.id === section;
          return (
            <Link
              key={item.id}
              href={`/finance?seccion=${item.id}`}
              prefetch={false}
              scroll={false}
              role="tab"
              aria-selected={selected}
              className={`rounded-md px-3 py-3 text-sm ${
                selected ? "bg-stone-900 text-white" : "border border-stone-300 bg-white"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </div>
      <div role="tabpanel">
        {section === "cuentas" ? <AccountsSection ready={ready} farmId={farmId} /> : null}
        {section === "movimientos" ? <MovementsSection ready={ready} farmId={farmId} /> : null}
        {section === "transferencias" ? <TransfersSection ready={ready} farmId={farmId} /> : null}
        {section === "desembolsos" ? <DisbursementsSection ready={ready} farmId={farmId} /> : null}
      </div>
    </section>
  );
}
