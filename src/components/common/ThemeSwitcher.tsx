import { Sun, Moon, Monitor } from "lucide-react";

import {
    useThemeStore,
    type Theme,
} from "../../stores/theme.store";

const themes = [
    { value: "light", label: "Light", icon: Sun },
    { value: "dark", label: "Dark", icon: Moon },
    { value: "system", label: "System", icon: Monitor },
] as const;

export function ThemeSwitcher() {
    const theme = useThemeStore((state) => state.theme);
    const setTheme = useThemeStore((state) => state.setTheme);

    return (
        <div className="inline-flex gap-1 rounded-lg border border-border bg-card p-1">
            {themes.map(({ value, label, icon: Icon }) => (
                <button
                    key={value}
                    type="button"
                    title={label}
                    aria-label={`${label} theme`}
                    aria-pressed={theme === value}
                    onClick={() => setTheme(value as Theme)}
                    className={`rounded-md p-2 transition-colors ${theme === value
                            ? "bg-primary text-primary-foreground"
                            : "text-muted-foreground hover:bg-accent"
                        }`}
                >
                    <Icon size={18} />
                </button>
            ))}
        </div>
    );
}