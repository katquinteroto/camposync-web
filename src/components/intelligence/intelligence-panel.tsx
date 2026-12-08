"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useSession } from "@/providers";
import { AlertsSection } from "./alerts-section";
import { RulesSection } from "./rules-section";
import { TasksSection } from "./tasks-section";

const SECTIONS = [
  { id: "alertas", label: "Alertas" },
  { id: "tareas", label: "Tareas" },
  { id: "reglas", label: "Reglas" },
] as const;

type SectionId = (typeof SECTIONS)[number]["id"];

function isSection(value: string | null): value is SectionId {
  return SECTIONS.some((section) => section.id === value);
}

export function IntelligencePanel() {
  const searchParams = useSearchParams();
  const requested = searchParams.get("seccion");
  const section: SectionId = isSection(requested) ? requested : "alertas";
  const { session } = useSession();
  const farmId = session?.farmId ?? "";
  const ready = Boolean(session?.accessToken && farmId);

  return (
    <section className="grid gap-4">
      <header>
        <h1 className="text-2xl font-semibold">Inteligencia</h1>
        <p className="mt-2 text-base">
          Alertas ya registradas, tareas de campo y configuración de reglas. Esta pantalla no calcula
          las reglas. Cada sección consulta solo cuando la abres.
        </p>
      </header>
      <p id="intelligence-session" role="status">
        {farmId ? `Finca activa: ${farmId}.` : "Sin finca activa."}{" "}
        {session?.accessToken ? "Token guardado en este navegador." : "Sin token."}
      </p>
      <nav aria-label="Secciones de inteligencia" className="flex flex-wrap gap-2">
        {SECTIONS.map((item) => {
          const selected = item.id === section;
          return (
            <Link
              key={item.id}
              href={`/intelligence?seccion=${item.id}`}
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
        {section === "alertas" ? <AlertsSection ready={ready} farmId={farmId} /> : null}
        {section === "tareas" ? <TasksSection ready={ready} farmId={farmId} /> : null}
        {section === "reglas" ? <RulesSection ready={ready} farmId={farmId} /> : null}
      </div>
    </section>
  );
}
