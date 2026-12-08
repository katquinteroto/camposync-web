import type { Metadata } from "next";
import { Suspense } from "react";
import { AppShell } from "@/components/app-shell";
import { ReturnTracker } from "@/components/auth/return-tracker";
import { shellCopy } from "@/lib/copy/shell";
import { publicEnv } from "@/lib/env";
import { AppProviders } from "@/providers";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: shellCopy.brand,
    template: `%s · ${shellCopy.brand}`,
  },
  description: shellCopy.brand,
  icons: {
    icon: "/logo.png",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" data-app-env={publicEnv.appEnv}>
      <body>
        <AppProviders>
          <Suspense fallback={null}>
            <ReturnTracker />
          </Suspense>
          <AppShell>{children}</AppShell>
        </AppProviders>
      </body>
    </html>
  );
}
