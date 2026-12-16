import { Link } from "react-router-dom";
import { Layers } from "lucide-react";

export default function Footer() {
    return (
        <footer className="border-t border-border bg-background">
            <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-6 py-6 md:flex-row">

                <Link to="/" className="flex items-center gap-2">
                    <Layers className="h-5 w-5 text-primary" />

                    <span className="font-semibold">
                        InfraForge
                    </span>
                </Link>

                <p className="text-sm text-muted-foreground">
                    Build. Break. Learn.
                </p>

                <div className="flex items-center gap-5 text-sm text-muted-foreground">
                    <Link to="/docs" className="hover:text-foreground">
                        Documentation
                    </Link>

                    <span>
                        © {new Date().getFullYear()} InfraForge
                    </span>
                </div>

            </div>
        </footer>
    );
}