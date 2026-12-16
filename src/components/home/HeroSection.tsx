import { Link } from "react-router-dom";
import {
    ArrowRight,
    BookOpen,
    CheckCircle2,
} from "lucide-react";

export default function HeroSection() {
    return (
        <section className="relative overflow-hidden px-6 py-20 sm:py-28">

            <div className="relative mx-auto max-w-4xl text-center">

                {/* Introduction */}
                <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-xs font-medium text-primary">
                    <span className="h-2 w-2 animate-pulse rounded-full bg-primary" />
                    Interactive Infrastructure Playground
                </div>

                {/* Main heading */}
                <h1 className="mt-8 text-5xl font-bold tracking-tight sm:text-6xl lg:text-8xl">
                    Build. Break.{" "}
                    <span className="text-primary">
                        Learn.
                    </span>
                </h1>

                {/* Description */}
                <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                    Design distributed systems, simulate infrastructure
                    failures, and master DevOps through hands-on
                    experimentation.
                </p>

                {/* Action buttons */}
                <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">

                    <Link
                        to="/system-lab"
                        className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-6 py-3 font-medium text-primary-foreground transition-opacity hover:opacity-90"
                    >
                        Start Building
                        <ArrowRight size={18} />
                    </Link>

                    <Link
                        to="/docs"
                        className="inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-card px-6 py-3 font-medium transition-colors hover:bg-accent"
                    >
                        <BookOpen size={18} />
                        Documentation
                    </Link>

                </div>

                {/* Platform highlights */}
                <div className="mt-8 flex flex-wrap items-center justify-center gap-5 text-sm text-muted-foreground">

                    {[
                        "Free to use",
                        "Browser based",
                        "No setup required",
                    ].map((item) => (
                        <div
                            key={item}
                            className="flex items-center gap-2"
                        >
                            <CheckCircle2
                                size={16}
                                className="text-success"
                            />

                            {item}
                        </div>
                    ))}

                </div>

            </div>
        </section>
    );
}