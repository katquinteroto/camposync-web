import type { Metadata } from "next";
import { AppShell } from "@/components/app-shell";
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
          <AppShell>{children}</AppShell>
        </AppProviders>
      </body>
    </html>
  );
}
