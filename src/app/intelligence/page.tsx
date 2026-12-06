import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Inteligencia",
};

export default function IntelligencePage() {
  return (
    <section>
      <h1 className="text-2xl font-semibold">Inteligencia</h1>
      <p className="mt-2 text-base">Tareas, reglas y alertas.</p>
    </section>
  );
}
