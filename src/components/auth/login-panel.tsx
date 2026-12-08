"use client";

import { useMutation } from "@tanstack/react-query";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { login, storeLogin } from "@/lib/api/auth";
import { describeApiError, isApiError } from "@/lib/api/errors";
import { nextFarmChoice, readLogin } from "@/lib/auth-form";
import { authCopy } from "@/lib/copy/auth";
import { shellCopy } from "@/lib/copy/shell";
import { writeMutationOptions } from "@/lib/write-session";
import { Field, FormError, formMessage, inputClass, primaryButtonClass } from "../api-state";
import { AuthDestinations } from "./destinations";

export function LoginPanel() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [farmDraft, setFarmDraft] = useState("");
  const [farmChoice, setFarmChoice] = useState("");
  const [farms, setFarms] = useState<string[]>([]);
  const [askFarm, setAskFarm] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [signedIn, setSignedIn] = useState<{ userId: string; role: string } | null>(null);
  const mutation = useMutation({
    ...writeMutationOptions,
    mutationFn: login,
  });

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (mutation.isPending) return;
    setSignedIn(null);
    try {
      const body = readLogin({
        username,
        password,
        farmId: farmDraft.trim() || farmChoice,
      });
      if (askFarm && !body.farm_id) {
        setFormError(authCopy.chooseFarm);
        return;
      }
      setFormError(null);
      const result = await mutation.mutateAsync(body);
      storeLogin(result);
      setSignedIn({ userId: result.user_id, role: result.role });
    } catch (error) {
      if (isApiError(error) && error.status === 409) {
        const next = nextFarmChoice(error.detail, farmChoice);
        setFarms(next.farms);
        setFarmChoice(next.choice);
        setAskFarm(true);
      }
      setFormError(isApiError(error) ? describeApiError(error) : formMessage(error));
    }
  }

  return (
    <section className="grid min-w-0 gap-4">
      <header>
        <h1 className="text-2xl font-semibold">{authCopy.loginTitle}</h1>
        <p className="mt-2 max-w-prose text-base">{authCopy.loginLead}</p>
      </header>
      <p>
        <Link href="/register" prefetch={false} scroll={false} className="underline">
          {authCopy.toRegister}
        </Link>
      </p>
      <form className="grid min-w-0 gap-3" onSubmit={onSubmit}>
        <Field label={authCopy.username}>
          <input
            className={inputClass}
            name="username"
            autoComplete="username"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            required
          />
        </Field>
        <Field label={authCopy.password}>
          <input
            className={inputClass}
            name="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
        </Field>
        {askFarm ? (
          <fieldset className="grid min-w-0 gap-2">
            <legend className="text-sm">{authCopy.farm}</legend>
            {farms.map((id) => (
              <label key={id} className="flex min-w-0 items-start gap-2 text-sm break-all">
                <input
                  type="radio"
                  name="farm_id"
                  value={id}
                  checked={farmChoice === id && farmDraft.trim() === ""}
                  onChange={() => {
                    setFarmChoice(id);
                    setFarmDraft("");
                  }}
                />
                {id}
              </label>
            ))}
            <Field label={authCopy.otherFarm}>
              <input
                className={inputClass}
                name="farm_draft"
                autoComplete="off"
                spellCheck={false}
                value={farmDraft}
                onChange={(event) => setFarmDraft(event.target.value)}
              />
            </Field>
          </fieldset>
        ) : null}
        <FormError message={formError} />
        {signedIn ? (
          <div role="status" className="grid gap-2">
            <p>{authCopy.signedIn(signedIn.userId, signedIn.role)}</p>
            <AuthDestinations />
          </div>
        ) : null}
        <button className={primaryButtonClass} type="submit" disabled={mutation.isPending}>
          {mutation.isPending ? shellCopy.sending : authCopy.submitLogin}
        </button>
      </form>
    </section>
  );
}
