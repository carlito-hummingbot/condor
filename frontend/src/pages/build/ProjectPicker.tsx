/**
 * The picker: the bots whose Design is finished, offered as one list.
 *
 * Two places need it — the gate above a stage that has nothing to work on, and
 * the "Working on" line on every stage, where it is how a user changes bot. It
 * is one component so both read the same set and say the same things.
 *
 * A designed bot is offered even when it has not reached the stage: the demo
 * never locks a jump, and this list is about "which bot", not "how far".
 */

import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";

import { STAGE_LABEL } from "./draftStore";
import type { Project } from "./projectModel";

export function ProjectPicker({
  rows,
  current,
  onPick,
  onDesign,
}: {
  /** The designed bots to offer. */
  rows: Project[];
  /** The bot on screen now, marked so a click is not ambiguous. */
  current?: Project | null;
  onPick: (row: Project) => void;
  /** A link to start a design instead. */
  onDesign?: () => void;
}) {
  return (
    <div className="min-w-0">
      <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
        {rows.map((row) => {
          const here = current?.id === row.id;
          return (
            <li key={row.id} className="min-w-0">
              <button
                type="button"
                onClick={() => onPick(row)}
                aria-label={`Use ${row.name}`}
                aria-current={here ? "true" : undefined}
                className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[12.5px] ${
                  here
                    ? "border-[var(--color-primary)]/60 bg-[var(--color-primary)]/10 font-semibold text-[var(--color-primary)]"
                    : "border-[var(--color-border)] text-[var(--color-text)] hover:bg-[var(--color-surface-hover)]"
                }`}
              >
                {here && <span aria-hidden="true">✓</span>}
                <span className="truncate">{row.name}</span>
                <span className="font-normal text-[var(--color-text-muted)]">
                  {STAGE_LABEL[row.stage]}
                </span>
                {row.sample && <Badge tone="primary">Sample data</Badge>}
              </button>
            </li>
          );
        })}
      </ul>
      {onDesign && (
        <Button variant="ghost" size="sm" onClick={onDesign} className="mt-2">
          Design a new bot
        </Button>
      )}
    </div>
  );
}
