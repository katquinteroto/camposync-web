import type { Metadata } from "next";
import { Suspense } from "react";
import { RegisterPanel } from "@/components/auth/register-panel";
import { authCopy } from "@/lib/copy/auth";

export const metadata: Metadata = {
  title: authCopy.registerTitle,
};

export default function RegisterPage() {
  return (
    <Suspense fallback={<p>{authCopy.preparingRegister}</p>}>
      <RegisterPanel />
    </Suspense>
  );
}
