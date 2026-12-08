"use client";

import { WorkspacePanel } from "@/components/workspace-panel";
import { PullSection } from "./pull-section";
import { PushSection } from "./push-section";
import { UploadSection } from "./upload-section";

const SECTIONS = [
  { id: "recibir", label: "Recibir" },
  { id: "enviar", label: "Enviar" },
  { id: "subida", label: "Subida" },
] as const;

export function SyncPanel() {
  return (
    <WorkspacePanel
      title="Sincronización"
      description="Envío de un lote, recepción del delta y pedido de una URL de subida. No hay listado de conflictos ni de sesiones. Cada sección trabaja sola."
      sessionId="sync-session"
      navLabel="Secciones de sincronización"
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
