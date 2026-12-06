import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Inventario",
};

export default function InventoryPage() {
  return (
    <section>
      <h1 className="text-2xl font-semibold">Inventario</h1>
      <p className="mt-2 text-base">Productos, bodegas y movimientos.</p>
    </section>
  );
}
