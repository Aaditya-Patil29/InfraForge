import type { ReactNode } from "react";
import { Toaster } from "sonner";

interface AppProvidersProps {
  children: ReactNode;
}

export default function AppProviders({
  children,
}: AppProvidersProps) {
  return (
    <>
      {children}

      <Toaster
        position="bottom-right"
        theme="system"
        richColors
        closeButton
      />
    </>
  );
}