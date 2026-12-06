import type { Metadata } from "next";
import { AppShell } from "@/components/app-shell";
import { publicEnv } from "@/lib/env";
import { AppProviders } from "@/providers";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "CampoSync",
    template: "%s · CampoSync",
  },
  description: "CampoSync",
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
