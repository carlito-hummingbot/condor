import { Moon, Sun } from "lucide-react";

import { useTheme } from "@/hooks/useTheme";
import { useStyle2Chrome } from "@/pages/dashboard/style2Chrome";

/**
 * The slim strip above the page, with one control on the right: Switch Mode
 * (light or dark).
 *
 * The server and Gateway chips are gone: which server a browser talks to and
 * whether Gateway is running both live in Settings now, under Servers and
 * Gateway, so the strip carries only the thing a page needs in place.
 *
 * Display currency and the bell left earlier. They are not in the rail either;
 * the avatar menu (`ui/account-menu`) decides what, if anything, takes them.
 */
export function ShellControls() {
  const { theme, toggleTheme } = useTheme();
  const style2Chrome = useStyle2Chrome();
  const target = theme === "dark" ? "light" : "dark";

  return (
    <div
      data-style2-chrome={style2Chrome ? "" : undefined}
      className="flex h-10 shrink-0 items-center justify-end gap-2 border-b border-[var(--color-border)] bg-[var(--color-surface)] px-3"
    >
      <button
        type="button"
        onClick={toggleTheme}
        className="rounded p-1.5 text-[var(--color-text-muted)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-accent)]"
        title={`Switch Mode: ${target} mode`}
        aria-label={`Switch Mode: ${target} mode`}
      >
        {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
      </button>
    </div>
  );
}
