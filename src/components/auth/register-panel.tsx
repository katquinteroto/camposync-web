"use client";

import { useMutation } from "@tanstack/react-query";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { registerUser } from "@/lib/api/auth";
import { describeApiError, isApiError } from "@/lib/api/errors";
import { readRegister } from "@/lib/auth-form";
import { authCopy } from "@/lib/copy/auth";
import { shellCopy } from "@/lib/copy/shell";
import { writeMutationOptions } from "@/lib/write-session";
import { useSession } from "@/providers";
import { Field, FormError, formMessage, inputClass, primaryButtonClass } from "../api-state";
import { AuthDestinations } from "./destinations";

export function RegisterPanel() {
  const { session } = useSession();
  const ready = Boolean(session?.accessToken && session.farmId);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [created, setCreated] = useState<{ userId: string; email: string } | null>(null);
  const mutation = useMutation({
    ...writeMutationOptions,
    mutationFn: registerUser,
  });

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (mutation.isPending) return;
    if (!ready) {
      setFormError(shellCopy.missingSession);
      return;
    }
    setCreated(null);
    try {
      const body = readRegister({ username, password, fullName, email, phone });
      setFormError(null);
      const profile = await mutation.mutateAsync(body);
      setCreated({ userId: profile.auth_user_id, email: profile.email });
    } catch (error) {
      setFormError(isApiError(error) ? describeApiError(error) : formMessage(error));
    }
  }

  return (
    <section className="grid min-w-0 gap-4">
      <header>
        <h1 className="text-2xl font-semibold">{authCopy.registerTitle}</h1>
        <p className="mt-2 max-w-prose text-base">{authCopy.registerLead}</p>
      </header>
      <p>
        <Link href="/login" prefetch={false} scroll={false} className="underline">
          {authCopy.toLogin}
        </Link>
      </p>
      {ready ? null : (
        <p className="text-sm text-red-800" role="alert">
          {shellCopy.missingSession}
        </p>
      )}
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
            autoComplete="new-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
        </Field>
        <Field label={authCopy.fullName}>
          <input
            className={inputClass}
            name="full_name"
            autoComplete="name"
            value={fullName}
            onChange={(event) => setFullName(event.target.value)}
            required
          />
        </Field>
        <Field label={authCopy.email}>
          <input
            className={inputClass}
            name="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </Field>
        <Field label={authCopy.phone}>
          <input
            className={inputClass}
            name="phone"
            type="tel"
            autoComplete="tel"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
          />
        </Field>
        <FormError message={formError} />
        {created ? (
          <div role="status" className="grid gap-2">
            <p>{authCopy.profileCreated(created.userId, created.email)}</p>
            <p>{authCopy.needsGovernance}</p>
            <AuthDestinations />
          </div>
        ) : null}
        <button className={primaryButtonClass} type="submit" disabled={!ready || mutation.isPending}>
          {mutation.isPending ? shellCopy.sending : authCopy.submitRegister}
        </button>
      </form>
    </section>
  );
}
