import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginPanel } from "@/components/auth/login-panel";
import { authCopy } from "@/lib/copy/auth";

export const metadata: Metadata = {
  title: authCopy.loginTitle,
};

export default function LoginPage() {
  return (
    <Suspense fallback={<p>{authCopy.preparingLogin}</p>}>
      <LoginPanel />
    </Suspense>
  );
}
