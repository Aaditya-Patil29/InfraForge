import { ReactFlowProvider } from "@xyflow/react";
import SystemLabWorkspace from "../features/system-lab/components/SystemLabWorkspace";
export default function SystemLabPage() {
  return (
    <ReactFlowProvider>
      <SystemLabWorkspace />
    </ReactFlowProvider>
  );
}
