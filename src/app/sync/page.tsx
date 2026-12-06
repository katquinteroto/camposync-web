import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sincronización",
};

export default function SyncPage() {
  return (
    <section>
      <h1 className="text-2xl font-semibold">Sincronización</h1>
      <p className="mt-2 text-base">
        Aquí se envían y se reciben los cambios de campo.
      </p>
    </section>
  );
}
