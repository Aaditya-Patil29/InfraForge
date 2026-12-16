import { ArrowRight, Rocket } from "lucide-react";
import { Link } from "react-router-dom";

export default function CTASection() {
    return (
        <section className="mx-auto max-w-7xl px-6 pb-20">
            <div className="rounded-2xl border border-border bg-card px-6 py-16 text-center">

                <div className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-xl bg-secondary text-primary">
                    <Rocket size={28} />
                </div>

                <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
                    Stop reading. Start building.
                </h2>

                <p className="mx-auto mt-4 max-w-xl text-muted-foreground">
                    The best way to understand infrastructure
                    is to build it, break it, and rebuild it.
                </p>

                <Link
                    to="/system-lab"
                    className="mt-8 inline-flex items-center gap-3 rounded-lg bg-primary px-6 py-3 font-medium text-primary-foreground transition-colors hover:bg-primary/90"
                >
                    Launch SystemLab
                    <ArrowRight size={18} />
                </Link>

                <p className="mt-5 text-xs text-muted-foreground">
                    Free to use · No installation required
                </p>

            </div>
        </section>
    );
}