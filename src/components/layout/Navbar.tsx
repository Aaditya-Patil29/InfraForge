import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { Layers, Menu, X } from "lucide-react";

import { ThemeSwitcher } from "../common/ThemeSwitcher";

const navigation = [
    { label: "SystemLab", path: "/system-lab" },
    { label: "DeployFlow", path: "/deploy-flow" },
    { label: "ChallengeLab", path: "/challenge-lab" },
    { label: "Documentation", path: "/docs" },
];

export default function Navbar() {
    const [menuOpen, setMenuOpen] = useState(false);

    return (
        <header className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur-md">
            <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">

                {/* Brand */}
                <Link
                    to="/"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2"
                >
                    <Layers className="h-7 w-7 text-primary" />

                    <span className="text-xl font-bold tracking-tight">
                        InfraForge
                    </span>
                </Link>

                {/* Desktop navigation */}
                <nav className="hidden items-center gap-6 lg:flex">
                    {navigation.map((item) => (
                        <NavLink
                            key={item.path}
                            to={item.path}
                            className={({ isActive }) =>
                                `text-sm font-medium transition-colors ${isActive
                                    ? "text-primary"
                                    : "text-muted-foreground hover:text-foreground"
                                }`
                            }
                        >
                            {item.label}
                        </NavLink>
                    ))}
                </nav>

                {/* Actions */}
                <div className="flex items-center gap-3">
                    <ThemeSwitcher />

                    <button
                        type="button"
                        aria-label={menuOpen ? "Close menu" : "Open menu"}
                        aria-expanded={menuOpen}
                        aria-controls="mobile-navigation"
                        onClick={() => setMenuOpen(!menuOpen)}
                        className="rounded-md p-2 hover:bg-accent lg:hidden"
                    >
                        {menuOpen ? <X size={22} /> : <Menu size={22} />}
                    </button>
                </div>
            </div>

            {/* Mobile navigation */}
            {menuOpen && (
                <nav
                    id="mobile-navigation"
                    className="flex flex-col gap-2 border-t border-border p-4 lg:hidden"
                >
                    {navigation.map((item) => (
                        <NavLink
                            key={item.path}
                            to={item.path}
                            onClick={() => setMenuOpen(false)}
                            className={({ isActive }) =>
                                `rounded-md px-4 py-3 text-sm font-medium ${isActive
                                    ? "bg-accent text-primary"
                                    : "text-muted-foreground hover:bg-accent"
                                }`
                            }
                        >
                            {item.label}
                        </NavLink>
                    ))}
                </nav>
            )}
        </header>
    );
}