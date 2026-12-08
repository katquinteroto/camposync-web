"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useSession } from "@/providers";
import { CatalogSection } from "./catalog-section";
import { KardexSection } from "./kardex-section";
import { PurchasesSection } from "./purchases-section";
import { StockSection } from "./stock-section";

const SECTIONS = [
  { id: "catalogos", label: "Catálogos" },
  { id: "existencias", label: "Existencias" },
  { id: "compras", label: "Compras y abonos" },
  { id: "kardex", label: "Egresos y kárdex" },
] as const;

type SectionId = (typeof SECTIONS)[number]["id"];

function isSection(value: string | null): value is SectionId {
  return SECTIONS.some((section) => section.id === value);
}

export function InventoryPanel() {
  const searchParams = useSearchParams();
  const requested = searchParams.get("seccion");
  const section: SectionId = isSection(requested) ? requested : "catalogos";
  const { session } = useSession();
  const farmId = session?.farmId ?? "";
  const ready = Boolean(session?.accessToken && farmId);

  return (
    <section className="grid gap-4">
      <header>
        <h1 className="text-2xl font-semibold">Inventario</h1>
        <p className="mt-2 text-base">
          Bodega, existencias, compras y kárdex de la finca activa. Cada sección consulta solo cuando
          la abres y hace falta un dato.
        </p>
      </header>
      <p id="inventory-session" role="status">
        {farmId ? `Finca activa: ${farmId}.` : "Sin finca activa."}{" "}
        {session?.accessToken ? "Token guardado en este navegador." : "Sin token."}
      </p>
      <div role="tablist" aria-label="Secciones de inventario" className="flex flex-wrap gap-2">
        {SECTIONS.map((item) => {
          const selected = item.id === section;
          return (
            <Link
              key={item.id}
              href={`/inventory?seccion=${item.id}`}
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
        {section === "catalogos" ? <CatalogSection ready={ready} /> : null}
        {section === "existencias" ? <StockSection ready={ready} farmId={farmId} /> : null}
        {section === "compras" ? <PurchasesSection ready={ready} farmId={farmId} /> : null}
        {section === "kardex" ? <KardexSection ready={ready} farmId={farmId} /> : null}
      </div>
    </section>
  );
}
