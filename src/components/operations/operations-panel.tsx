"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useSession } from "@/providers";
import { AllocationsSection } from "./allocations-section";
import { AnimalsSection } from "./animals-section";
import { CatalogsSection } from "./catalogs-section";
import { EventsSection } from "./events-section";
import { UnitsSection } from "./units-section";

const SECTIONS = [
  { id: "catalogos", label: "Catálogos" },
  { id: "unidades", label: "Unidades" },
  { id: "animales", label: "Animales" },
  { id: "eventos", label: "Eventos" },
  { id: "costos", label: "Prorrateo" },
] as const;

type SectionId = (typeof SECTIONS)[number]["id"];

function isSection(value: string | null): value is SectionId {
  return SECTIONS.some((section) => section.id === value);
}

export function OperationsPanel() {
  const searchParams = useSearchParams();
  const requested = searchParams.get("seccion");
  const section: SectionId = isSection(requested) ? requested : "catalogos";
  const { session } = useSession();
  const farmId = session?.farmId ?? "";
  const ready = Boolean(session?.accessToken && farmId);

  return (
    <section className="grid gap-4">
      <header>
        <h1 className="text-2xl font-semibold">Operaciones</h1>
        <p className="mt-2 text-base">
          Catálogos, unidades, animales, eventos y prorrateo de la finca activa. Cada sección consulta
          solo cuando la abres.
        </p>
      </header>
      <p id="operations-session" role="status">
        {farmId ? `Finca activa: ${farmId}.` : "Sin finca activa."}{" "}
        {session?.accessToken ? "Token guardado en este navegador." : "Sin token."}
      </p>
      <div role="tablist" aria-label="Secciones de operaciones" className="flex flex-wrap gap-2">
        {SECTIONS.map((item) => {
          const selected = item.id === section;
          return (
            <Link
              key={item.id}
              href={`/operations?seccion=${item.id}`}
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
        {section === "catalogos" ? <CatalogsSection ready={ready} farmId={farmId} /> : null}
        {section === "unidades" ? <UnitsSection ready={ready} farmId={farmId} /> : null}
        {section === "animales" ? <AnimalsSection ready={ready} farmId={farmId} /> : null}
        {section === "eventos" ? <EventsSection ready={ready} farmId={farmId} /> : null}
        {section === "costos" ? <AllocationsSection ready={ready} farmId={farmId} /> : null}
      </div>
    </section>
  );
}
