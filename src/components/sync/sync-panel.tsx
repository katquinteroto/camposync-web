"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useSession } from "@/providers";
import { PullSection } from "./pull-section";
import { PushSection } from "./push-section";
import { UploadSection } from "./upload-section";

const SECTIONS = [
  { id: "recibir", label: "Recibir" },
  { id: "enviar", label: "Enviar" },
  { id: "subida", label: "Subida" },
] as const;

type SectionId = (typeof SECTIONS)[number]["id"];

function isSection(value: string | null): value is SectionId {
  return SECTIONS.some((section) => section.id === value);
}

export function SyncPanel() {
  const searchParams = useSearchParams();
  const requested = searchParams.get("seccion");
  const section: SectionId = isSection(requested) ? requested : "recibir";
  const { session } = useSession();
  const farmId = session?.farmId ?? "";
  const ready = Boolean(session?.accessToken && farmId);

  return (
    <section className="grid gap-4">
      <header>
        <h1 className="text-2xl font-semibold">Sincronización</h1>
        <p className="mt-2 text-base">
          Envío de un lote, recepción del delta y pedido de una URL de subida. No hay listado de
          conflictos ni de sesiones. Cada sección trabaja sola.
        </p>
      </header>
      <p id="sync-session" role="status">
        {farmId ? `Finca activa: ${farmId}.` : "Sin finca activa."}{" "}
        {session?.accessToken ? "Token guardado en este navegador." : "Sin token."}
      </p>
      <nav aria-label="Secciones de sincronización" className="flex flex-wrap gap-2">
        {SECTIONS.map((item) => {
          const selected = item.id === section;
          return (
            <Link
              key={item.id}
              href={`/sync?seccion=${item.id}`}
              prefetch={false}
              scroll={false}
              aria-current={selected ? "page" : undefined}
              className={`rounded-md px-3 py-3 text-sm ${
                selected ? "bg-stone-900 text-white" : "border border-stone-300 bg-white"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div>
        {section === "recibir" ? <PullSection ready={ready} farmId={farmId} /> : null}
        {section === "enviar" ? <PushSection ready={ready} /> : null}
        {section === "subida" ? <UploadSection ready={ready} /> : null}
      </div>
    </section>
  );
}
