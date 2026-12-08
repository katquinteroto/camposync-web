"use client";

import { WorkspacePanel } from "@/components/workspace-panel";
import { shellCopy } from "@/lib/copy/shell";
import { PullSection } from "./pull-section";
import { PushSection } from "./push-section";
import { UploadSection } from "./upload-section";

const SECTIONS = [
  { id: "recibir", label: shellCopy.receive },
  { id: "enviar", label: shellCopy.send },
  { id: "subida", label: shellCopy.upload },
] as const;

export function SyncPanel() {
  return (
    <WorkspacePanel
      title={shellCopy.sync}
      description={shellCopy.syncDescription}
      sessionId="sync-session"
      navLabel={shellCopy.syncNav}
      basePath="/sync"
      sections={SECTIONS}
      renderSection={(section, ready, farmId) => (
        <>
          {section === "recibir" ? <PullSection ready={ready} farmId={farmId} /> : null}
          {section === "enviar" ? <PushSection ready={ready} /> : null}
          {section === "subida" ? <UploadSection ready={ready} /> : null}
        </>
      )}
    />
  );
}
