import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Gobernanza",
};

export default function GovernancePage() {
  return (
    <section>
      <h1 className="text-2xl font-semibold">Gobernanza</h1>
      <p className="mt-2 text-base">Fincas, roles y contratos de la finca activa.</p>
    </section>
  );
}
