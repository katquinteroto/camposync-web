import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Finanzas",
};

export default function FinancePage() {
  return (
    <section>
      <h1 className="text-2xl font-semibold">Finanzas</h1>
      <p className="mt-2 text-base">Cuentas, transferencias y desembolsos.</p>
    </section>
  );
}
