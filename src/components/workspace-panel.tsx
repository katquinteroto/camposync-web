"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { shellCopy } from "@/lib/copy/shell";
import type { ReactNode } from "react";
import { useSession } from "@/providers";

export type WorkspaceSection = {
  id: string;
  label: string;
};

export function WorkspacePanel({
  title,
  description,
  sessionId,
  navLabel,
  basePath,
  sections,
  renderSection,
}: {
  title: string;
  description: string;
  sessionId: string;
  navLabel: string;
  basePath: string;
  sections: readonly WorkspaceSection[];
  renderSection: (sectionId: string, ready: boolean, farmId: string) => ReactNode;
}) {
  const searchParams = useSearchParams();
  const requested = searchParams.get("seccion");
  const section =
    requested && sections.some((item) => item.id === requested) ? requested : (sections[0]?.id ?? "");
  const { session } = useSession();
  const farmId = session?.farmId ?? "";
  const ready = Boolean(session?.accessToken && farmId);

  return (
    <section className="grid gap-4">
      <header>
        <h1 className="text-2xl font-semibold">{title}</h1>
        <p className="mt-2 text-base">{description}</p>
      </header>
      <p id={sessionId} role="status">
        {farmId ? shellCopy.activeFarmSentence(farmId) : shellCopy.noFarm}{" "}
        {session?.accessToken ? shellCopy.tokenStored : shellCopy.noToken}
      </p>
      <nav aria-label={navLabel} className="flex flex-wrap gap-2">
        {sections.map((item) => {
          const selected = item.id === section;
          return (
            <Link
              key={item.id}
              href={`${basePath}?seccion=${item.id}`}
              prefetch={false}
              scroll={false}
              aria-current={selected ? "page" : undefined}
              className={`rounded-md px-3 py-3 text-sm ${
                selected
                  ? "bg-cs-accent text-cs-text-primary"
                  : "border border-cs-text-primary/20 bg-cs-bg-surface text-cs-text-primary"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div>{renderSection(section, ready, farmId)}</div>
    </section>
  );
}
