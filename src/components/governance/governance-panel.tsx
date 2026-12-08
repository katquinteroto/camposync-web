"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useSession } from "@/providers";
import { ControlSection } from "./control-section";
import { ContractsSection } from "./contracts-section";
import { FarmsSection } from "./farms-section";
import { RolesSection } from "./roles-section";

const SECTIONS = [
  { id: "fincas", label: "Fincas" },
  { id: "roles", label: "Roles y permisos" },
  { id: "contratos", label: "Contratos y tarifas" },
  { id: "control", label: "Aprobación, auditoría y conflictos" },
] as const;

type SectionId = (typeof SECTIONS)[number]["id"];

function isSection(value: string | null): value is SectionId {
  return SECTIONS.some((section) => section.id === value);
}

export function GovernancePanel() {
  const searchParams = useSearchParams();
  const requested = searchParams.get("seccion");
  const section: SectionId = isSection(requested) ? requested : "fincas";
  const { session } = useSession();
  const farmId = session?.farmId ?? "";
  const ready = Boolean(session?.accessToken && farmId);

  return (
    <section className="grid gap-4">
      <header>
        <h1 className="text-2xl font-semibold">Gobernanza</h1>
        <p className="mt-2 text-base">
          Fincas, roles, contratos, aprobación y conflictos de la finca activa. Cada sección consulta
          solo cuando la abres.
        </p>
      </header>
      <p role="status">
        {farmId ? `Finca activa: ${farmId}.` : "Sin finca activa."}{" "}
        {session?.accessToken ? "Token guardado en este navegador." : "Sin token."}
      </p>
      <div role="tablist" aria-label="Secciones de gobernanza" className="flex flex-wrap gap-2">
        {SECTIONS.map((item) => {
          const selected = item.id === section;
          return (
            <Link
              key={item.id}
              href={`/governance?seccion=${item.id}`}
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
        {section === "fincas" ? <FarmsSection ready={ready} farmId={farmId} /> : null}
        {section === "roles" ? <RolesSection ready={ready} farmId={farmId} /> : null}
        {section === "contratos" ? <ContractsSection ready={ready} farmId={farmId} /> : null}
        {section === "control" ? <ControlSection ready={ready} farmId={farmId} /> : null}
      </div>
    </section>
  );
}
