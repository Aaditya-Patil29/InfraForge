import { Outlet, useLocation } from "react-router-dom";

import Navbar from "./Navbar";
import Footer from "./Footer";

export default function AppLayout() {
  const { pathname } = useLocation();

  const isWorkspace = ["/system-lab", "/deploy-flow"].includes(
    pathname.replace(/\/+$/, ""),
  );

  if (isWorkspace) {
    return (
      <div className="flex h-dvh flex-col overflow-hidden bg-background text-foreground">
        <div className="relative z-50 shrink-0">
          <Navbar />
        </div>

        <main className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
          <Outlet />
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <Navbar />

      <main className="flex-1">
        <Outlet />
      </main>

      <Footer />
    </div>
  );
}
