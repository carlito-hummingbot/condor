import { LogOut } from "lucide-react";

import { AnchoredMenu } from "@/components/ui/AnchoredMenu";
import { useDisplayName } from "@/hooks/useDisplayName";
import { useAuth } from "@/lib/auth";

/**
 * What the avatar opens: who is signed in, and Logout.
 *
 * The Account row is gone: the Dashboard's own header now carries the pencil
 * that edits the avatar, the Dashboard title and the welcome name (Dashboard 2
 * only, showcase), so a second door to the same fields would only confuse.
 * User functions only; server, currency, theme and setup live elsewhere.
 */
export function AccountMenu({
  anchor,
  open,
  onClose,
}: {
  anchor: HTMLElement | null;
  open: boolean;
  onClose: () => void;
}) {
  const name = useDisplayName();
  const { user, logout } = useAuth();
  const role = user?.role === "admin" ? "Admin" : user?.role === "user" ? "User" : user?.role;

  return (
    <AnchoredMenu
      anchor={anchor}
      open={open}
      onClose={onClose}
      align="left"
      role="menu"
      className="min-w-[240px] py-1"
    >
      <div className="px-3 py-2">
        <div className="truncate text-sm font-medium text-[var(--color-text)]">{name}</div>
        {role && (
          <div className="text-[10px] font-medium uppercase tracking-wider text-[var(--color-text-muted)]">
            {role}
          </div>
        )}
      </div>
      <div className="mx-3 my-1 border-t border-[var(--color-border)]" />
      <button
        type="button"
        role="menuitem"
        onClick={() => {
          onClose();
          logout();
        }}
        className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm text-[var(--color-text)] transition-colors hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-red)]"
      >
        <LogOut className="h-4 w-4 shrink-0" />
        Logout
      </button>
    </AnchoredMenu>
  );
}
