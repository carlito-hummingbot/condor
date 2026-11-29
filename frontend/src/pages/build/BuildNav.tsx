/**
 * The Build page's nav: the overview, then the four numbered stages, then
 * Improve.
 *
 * Bots sits before "1 Design" because it is where the page starts: the bots a
 * user has worked on, under the internal id `projects`. The four stages after
 * it are numbered, because they are one path through one bot ("1 Design" …
 * "4 Deploy"). Improve is not
 * on that path: it takes a live bot and never continues from Deploy, so it has
 * no number, a different look and a gap before it.
 *
 * It is the same `PageNav` as Dashboard's and Explore's, so all three pages
 * share one yellow look and one keyboard behaviour. The stages stay freely
 * clickable — the draft's flags colour nothing here and never lock a jump.
 */

import { PageNav } from "@/components/nav/PageNav";

import { STAGE_LABEL, STAGES } from "./draftStore";
import type { BuildTab } from "./Build";

export function BuildNav({ tab, onStage }: { tab: BuildTab; onStage: (tab: BuildTab) => void }) {
  return (
    <PageNav
      label="Build stages"
      idPrefix="build"
      current={tab}
      onSelect={(id) => onStage(id as BuildTab)}
      separatorBefore="improve"
      items={[
        { id: "projects", label: "Bots" },
        ...STAGES.map((id, i) => ({
          id,
          label: id === "improve" ? STAGE_LABEL[id] : `${i + 1} ${STAGE_LABEL[id]}`,
          // Improve is independent: no number, an outlined look, and set apart
          // from the numbered path by a divider.
          variant: id === "improve" ? ("outline" as const) : ("solid" as const),
        })),
      ]}
    />
  );
}
