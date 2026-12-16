import {
    Network,
    GitBranch,
    Terminal,
    ArrowRight,
    CheckCircle2,
} from "lucide-react";

import { Link } from "react-router-dom";

const features = [
    {
        title: "SystemLab",
        description:
            "Design distributed systems and simulate infrastructure failures in an interactive environment.",
        icon: Network,
        color: "text-primary",
        path: "/system-lab",
        items: [
            "Visual architecture builder",
            "Traffic simulation",
            "Failure injection",
        ],
    },
    {
        title: "DeployFlow",
        description:
            "Build, visualize and experiment with modern CI/CD deployment pipelines.",
        icon: GitBranch,
        color: "text-success",
        path: "/deploy-flow",
        items: [
            "Visual pipeline builder",
            "Deployment strategies",
            "Rollback simulation",
        ],
    },
    {
        title: "ChallengeLab",
        description:
            "Solve real-world infrastructure problems and strengthen your engineering skills.",
        icon: Terminal,
        color: "text-warning",
        path: "/challenge-lab",
        items: [
            "Real-world scenarios",
            "Debugging challenges",
            "Skill progression",
        ],
    },
];

export default function FeatureSection() {
    return (
        <section className="mx-auto max-w-7xl px-6 py-20">

            {/* Section heading */}
            <div className="mx-auto mb-12 max-w-2xl text-center">
                <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
                    Your infrastructure. Your playground.
                </h2>

                <p className="mt-4 text-muted-foreground">
                    Learn by building, experimenting and solving
                    real-world engineering challenges.
                </p>
            </div>

            {/* Feature cards */}
            <div className="grid gap-6 md:grid-cols-3">
                {features.map((feature) => {
                    const Icon = feature.icon;

                    return (
                        <article
                            key={feature.title}
                            className="group flex flex-col rounded-xl border border-border bg-card p-6 transition-colors hover:border-primary/50"
                        >
                            {/* Feature icon */}
                            <div
                                className={`mb-6 flex h-12 w-12 items-center justify-center rounded-lg bg-secondary ${feature.color}`}
                            >
                                <Icon size={26} />
                            </div>

                            <h3 className="text-xl font-semibold">
                                {feature.title}
                            </h3>

                            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                                {feature.description}
                            </p>

                            {/* Feature list */}
                            <div className="my-6 space-y-3 border-t border-border pt-6">
                                {feature.items.map((item) => (
                                    <div
                                        key={item}
                                        className="flex items-center gap-3"
                                    >
                                        <CheckCircle2
                                            size={16}
                                            className={`shrink-0 ${feature.color}`}
                                        />

                                        <span className="text-sm">
                                            {item}
                                        </span>
                                    </div>
                                ))}
                            </div>

                            {/* Navigation */}
                            <Link
                                to={feature.path}
                                className="mt-auto flex items-center justify-between rounded-lg border border-border px-4 py-3 text-sm font-medium transition-colors hover:bg-secondary"
                            >
                                Open {feature.title}

                                <ArrowRight
                                    size={16}
                                    className="transition-transform group-hover:translate-x-1 motion-reduce:transform-none"
                                />
                            </Link>
                        </article>
                    );
                })}
            </div>
        </section>
    );
}