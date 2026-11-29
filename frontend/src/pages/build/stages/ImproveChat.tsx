/**
 * Build → Improve: the assistant chat.
 *
 * Improve is independent of the numbered run — it does not continue from Deploy
 * — so this panel is not a step: it opens on a written summary of what the bot
 * did, offers two quick replies, and then answers anything typed. The answers
 * are canned sample text; no AI is called and nothing is applied.
 *
 * Self-contained: it takes the four strings the shell knows (`userName`,
 * `botName`, `tradingStyle`, `botType`) and reads nothing else, so the selected
 * bot can feed it without the stage's draft.
 */

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { Bot, Send } from "lucide-react";

import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

import {
  QUICK_REPLIES,
  REPLY_DELAY_MS,
  SAMPLE_REPLY_NOTE,
  openingFor,
  typedReply,
  type Opening,
} from "../sample/improveChatData";

export interface ImproveChatProps {
  userName: string;
  botName: string;
  tradingStyle: string;
  botType: string;
}

interface Entry {
  id: number;
  role: "assistant" | "user";
  /** `opening` is the written summary; `sample` is a canned answer. */
  kind: "opening" | "text" | "sample";
  text: string;
}

const BUBBLE = "max-w-[92%] rounded-xl border px-3.5 py-2.5 text-[13.5px] leading-relaxed sm:max-w-[86%]";

function AssistantAvatar() {
  return (
    <span
      aria-hidden="true"
      className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[var(--color-primary)]/35 bg-[var(--color-primary)]/10 text-[var(--color-primary)]"
    >
      <Bot className="h-3.5 w-3.5" />
    </span>
  );
}

function OpeningMessage({ opening }: { opening: Opening }) {
  return (
    <div className={`${BUBBLE} border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text)]`}>
      <p>{opening.greeting}</p>
      <p className="mt-2 font-medium">{opening.scanLabel}</p>
      <ul className="mt-1 list-disc space-y-1 pl-5">
        {opening.observations.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      <p className="mt-2 font-medium">{opening.suggestLabel}</p>
      <ul className="mt-1 list-disc space-y-1 pl-5">
        {opening.suggestions.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      <p className="mt-2">{opening.question}</p>
    </div>
  );
}

export default function ImproveChat({ userName, botName, tradingStyle, botType }: ImproveChatProps) {
  const opening = openingFor({ userName, botName, tradingStyle, botType });
  const [entries, setEntries] = useState<Entry[]>([{ id: 0, role: "assistant", kind: "opening", text: "" }]);
  const [text, setText] = useState("");
  const [typing, setTyping] = useState(false);
  const [started, setStarted] = useState(false);
  // Only what happens after load is announced: the opening is on screen already.
  const [announcement, setAnnouncement] = useState("");
  const nextId = useRef(1);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const log = useRef<HTMLDivElement>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  // Keep the newest bubble in view; the list is its own scroll container. The
  // opening is the exception: it starts at its first line, not at its end.
  const count = entries.length;
  useEffect(() => {
    if (count <= 1) return;
    const el = log.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [count, typing]);

  const send = (value: string, reply: string) => {
    const message = value.trim();
    if (!message || typing) return;
    setEntries((list) => [...list, { id: nextId.current++, role: "user", kind: "text", text: message }]);
    setAnnouncement(`You: ${message}`);
    setText("");
    setStarted(true);
    setTyping(true);
    timer.current = setTimeout(() => {
      setEntries((list) => [...list, { id: nextId.current++, role: "assistant", kind: "sample", text: reply }]);
      setAnnouncement(reply);
      setTyping(false);
      timer.current = null;
    }, REPLY_DELAY_MS);
  };

  const submitTyped = (event?: FormEvent) => {
    event?.preventDefault();
    send(text, typedReply(text));
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    // Enter sends; Shift+Enter is a newline. The Send button does the same.
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      submitTyped();
    }
  };

  return (
    <Card padded={false} className="flex min-w-0 flex-col overflow-hidden">
      <div className="flex flex-wrap items-center gap-2 border-b border-[var(--color-border)] px-4 py-2.5">
        <AssistantAvatar />
        <h2 className="text-sm font-semibold text-[var(--color-text)]">Improve</h2>
        <Badge tone="primary">Sample data</Badge>
        <span className="ml-auto hidden text-[11.5px] text-[var(--color-text-muted)] sm:block">
          Canned replies: no AI is called
        </span>
      </div>

      <div
        ref={log}
        role="log"
        aria-label="Improve chat"
        aria-live="off"
        className="max-h-[min(32rem,62vh)] min-h-[16rem] space-y-3 overflow-y-auto p-4"
      >
        {entries.map((entry) =>
          entry.kind === "opening" ? (
            <div key={entry.id} className="flex gap-2">
              <AssistantAvatar />
              <div className="min-w-0">
                <OpeningMessage opening={opening} />
                {!started && (
                  <div role="group" aria-label="Quick replies" className="mt-2 flex flex-wrap gap-1.5">
                    {QUICK_REPLIES.map((quick) => (
                      <button
                        key={quick.id}
                        type="button"
                        onClick={() => send(quick.label, quick.reply)}
                        disabled={typing}
                        className="rounded-full border border-[var(--color-border)] px-3 py-1 text-[12.5px] text-[var(--color-text-muted)] transition-colors hover:border-[var(--color-primary)]/50 hover:text-[var(--color-text)] disabled:opacity-50"
                      >
                        {quick.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : entry.role === "user" ? (
            <div key={entry.id} className="flex justify-end">
              <div className={`${BUBBLE} border-[var(--color-primary)]/40 bg-[var(--color-primary)]/10 text-[var(--color-text)]`}>
                {entry.text}
              </div>
            </div>
          ) : (
            <div key={entry.id} className="flex gap-2">
              <AssistantAvatar />
              <div className={`${BUBBLE} border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text)]`}>
                <p>{entry.text}</p>
                <p className="mt-1 text-[11px] text-[var(--color-text-muted)]">{SAMPLE_REPLY_NOTE}</p>
              </div>
            </div>
          ),
        )}
        {typing && (
          <div className="flex items-center gap-2 text-[12px] text-[var(--color-text-muted)]">
            <AssistantAvatar />
            <span className="flex gap-1" aria-hidden="true">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-current motion-reduce:animate-none" />
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-current [animation-delay:150ms] motion-reduce:animate-none" />
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-current [animation-delay:300ms] motion-reduce:animate-none" />
            </span>
            <span>Assistant is typing…</span>
          </div>
        )}
      </div>

      <div className="border-t border-[var(--color-border)] p-3">
        <form onSubmit={submitTyped} className="flex items-end gap-2">
          <label htmlFor="improve-chat-input" className="sr-only">
            Message the assistant about {botName}
          </label>
          <textarea
            id="improve-chat-input"
            rows={1}
            value={text}
            onChange={(event) => setText(event.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Message the assistant"
            className="min-h-9 w-full resize-none rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-2 text-md leading-snug text-[var(--color-text)] placeholder:text-[var(--color-text-muted)]/70 transition-colors hover:border-[var(--color-border-hover)] focus:border-[var(--color-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/20"
          />
          <Button type="submit" variant="primary" disabled={!text.trim() || typing}>
            <Send aria-hidden="true" />
            Send
          </Button>
        </form>
        <p className="mt-1.5 text-[11px] leading-snug text-[var(--color-text-muted)]">
          Enter sends, Shift+Enter starts a new line. Sample chat only: no AI is called, nothing is applied.
        </p>
      </div>

      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>
    </Card>
  );
}
