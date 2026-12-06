"use client";

import { useState } from "react";
import { useSession } from "@/providers";

export function SessionControls() {
  const { session, setAccessToken, setFarmId, clearSession } = useSession();
  const [farmDraft, setFarmDraft] = useState("");
  const [tokenDraft, setTokenDraft] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  function saveFarm() {
    if (!farmDraft.trim()) {
      setFormError("Escribe la finca");
      return;
    }
    setFormError(null);
    try {
      setFarmId(farmDraft);
      setFarmDraft("");
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "No se pudo guardar la finca");
    }
  }

  function saveToken() {
    if (!tokenDraft.trim()) {
      setFormError("Escribe el token");
      return;
    }
    setFormError(null);
    try {
      setAccessToken(tokenDraft);
      setTokenDraft("");
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "No se pudo guardar el token");
    }
  }

  return (
    <section className="rounded-lg border border-stone-300 bg-white p-3">
      <h2 className="text-sm font-semibold">Sesión y finca</h2>
      <p className="mt-2 text-sm" role="status" aria-live="polite">
        {session?.farmId ? `Finca activa: ${session.farmId}` : "Sin finca activa."}{" "}
        {session?.accessToken ? "Token guardado en este navegador." : "Sin token."}
      </p>
      <form
        className="mt-3 grid gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          saveFarm();
        }}
      >
        <label className="grid gap-1 text-sm">
          Finca (X-Farm-ID)
          <input
            value={farmDraft}
            onChange={(event) => setFarmDraft(event.target.value)}
            placeholder={session?.farmId ?? "Identificador de la finca"}
            autoComplete="off"
            className="rounded-md border border-stone-300 px-3 py-2 text-base"
          />
        </label>
        <button type="submit" className="rounded-md bg-stone-900 px-3 py-2 text-sm text-white">
          Usar finca
        </button>
      </form>
      <form
        className="mt-3 grid gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          saveToken();
        }}
      >
        <label className="grid gap-1 text-sm">
          Token
          <input
            value={tokenDraft}
            onChange={(event) => setTokenDraft(event.target.value)}
            type="password"
            autoComplete="off"
            spellCheck={false}
            placeholder="Pega el token. No se vuelve a mostrar."
            className="rounded-md border border-stone-300 px-3 py-2 text-base"
          />
        </label>
        <button type="submit" className="rounded-md bg-stone-900 px-3 py-2 text-sm text-white">
          Guardar token
        </button>
      </form>
      {formError ? (
        <p className="mt-2 text-sm text-red-800" role="alert">
          {formError}
        </p>
      ) : null}
      <button
        type="button"
        onClick={() => {
          setFormError(null);
          clearSession();
        }}
        className="mt-3 text-sm underline"
      >
        Cerrar sesión
      </button>
    </section>
  );
}
