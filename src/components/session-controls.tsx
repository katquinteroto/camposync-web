"use client";

import { useState } from "react";
import { shellCopy } from "@/lib/copy/shell";
import { useSession } from "@/providers";

export function SessionControls() {
  const { session, setAccessToken, setFarmId, clearSession } = useSession();
  const [farmDraft, setFarmDraft] = useState("");
  const [tokenDraft, setTokenDraft] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  function saveFarm() {
    if (!farmDraft.trim()) {
      setFormError(shellCopy.writeFarm);
      return;
    }
    setFormError(null);
    try {
      setFarmId(farmDraft);
      setFarmDraft("");
    } catch (error) {
      setFormError(error instanceof Error ? error.message : shellCopy.farmSaveFailed);
    }
  }

  function saveToken() {
    if (!tokenDraft.trim()) {
      setFormError(shellCopy.writeToken);
      return;
    }
    setFormError(null);
    try {
      setAccessToken(tokenDraft);
      setTokenDraft("");
    } catch (error) {
      setFormError(error instanceof Error ? error.message : shellCopy.tokenSaveFailed);
    }
  }

  return (
    <section className="rounded-lg border border-cs-text-primary/15 bg-cs-bg-surface p-3">
      <h2 className="text-sm font-semibold">{shellCopy.sessionTitle}</h2>
      <p className="mt-2 text-sm" role="status" aria-live="polite">
        {session?.farmId ? shellCopy.activeFarm(session.farmId) : shellCopy.noFarm}{" "}
        {session?.accessToken ? shellCopy.tokenStored : shellCopy.noToken}
      </p>
      <form
        className="mt-3 grid gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          saveFarm();
        }}
      >
        <label className="grid gap-1 text-sm">
          {shellCopy.farmField}
          <input
            value={farmDraft}
            onChange={(event) => setFarmDraft(event.target.value)}
            placeholder={session?.farmId ?? shellCopy.farmPlaceholder}
            autoComplete="off"
            className="rounded-md border border-cs-text-primary/20 bg-cs-bg-main px-3 py-2 text-base"
          />
        </label>
        <button type="submit" className="rounded-md bg-cs-primary px-3 py-2 text-sm text-cs-text-primary">
          {shellCopy.useFarm}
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
          {shellCopy.tokenField}
          <input
            value={tokenDraft}
            onChange={(event) => setTokenDraft(event.target.value)}
            type="password"
            autoComplete="off"
            spellCheck={false}
            placeholder={shellCopy.tokenPlaceholder}
            className="rounded-md border border-cs-text-primary/20 bg-cs-bg-main px-3 py-2 text-base"
          />
        </label>
        <button type="submit" className="rounded-md bg-cs-primary px-3 py-2 text-sm text-cs-text-primary">
          {shellCopy.saveToken}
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
        {shellCopy.signOut}
      </button>
    </section>
  );
}
