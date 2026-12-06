import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Operación",
};

export default function OperationsPage() {
  return (
    <section>
      <h1 className="text-2xl font-semibold">Operación</h1>
      <p className="mt-2 text-base">Animales, lotes y eventos de campo.</p>
    </section>
  );
}
