import { ThemeSwitcher } from "../components/common/ThemeSwitcher";

export default function HomePage() {
  return (
    <main className="min-h-screen bg-background p-10 text-foreground">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold text-primary">
            InfraForge
          </h1>

          <p className="mt-2 text-muted-foreground">
            Build. Break. Learn.
          </p>
        </div>

        <ThemeSwitcher />
      </header>

      <div className="mt-8 rounded-xl border border-border bg-card p-6">
        <h2 className="text-xl font-semibold">
          Design System Test
        </h2>

        <div className="mt-4 flex flex-wrap gap-6">
          <span className="text-primary">Primary</span>
          <span className="text-success">Success</span>
          <span className="text-warning">Warning</span>
          <span className="text-destructive">Error</span>
        </div>
      </div>

      <div className="canvas-grid mt-6 h-64 rounded-xl border border-border" />
    </main>
  );
}