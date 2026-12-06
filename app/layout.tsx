import type { Metadata } from "next";
import { publicEnv } from "@/lib/env";
import { Providers } from "./providers";
import "./globals.css";

export const metadata: Metadata = {
  title: "CampoSync",
  description: "CampoSync",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" data-app-env={publicEnv.appEnv}>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
