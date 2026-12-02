import { useKitLabels, type LabelOverride } from "../i18n/kit-labels";
import { toast } from "../components/toast";
import { randomUuid } from "../lib/uuid";
import { useHotkey, type UseHotkeyOptions } from "./use-hotkey";
import { DEFAULT_UNDO_JOURNAL_LABELS } from "./undo-journal-labels";

/**
 * The undo/redo journal (0.68, lifted from keksdose's `shared/undo/{journal,registry,run,
 * use-undo-redo}.ts`, feedback #184). The kit had the toasts (`toast.undo`, `toast.redo`)
 * and the shortcut (`useHotkey`); "the journal stays the app's", said `toast.undo` — and
 * a journal that lives in one feature is a journal the next feature copies, which is how
 * keksdose came to move it out of its register when the budget page needed it.
 *
 * **One entry is one ACTION, not one row.** A bulk edit of 40 rows is a single step: the
 * command carries both directions — what the action did (so redo replays it without
 * capturing again) and the before-images (so undo can put them back). What those hold is
 * the feature's business; the journal dispatches on `kind` to the handler that feature
 * registered.
 *
 * **In memory, deliberately**, and three things follow:
 *
 * - *Per session.* A reload takes the stack with it, a sign-out does not: logout is an SPA
 *   navigation, and on a shared device the next person's Ctrl+Z would aim the previous
 *   one's rows at data that does not contain them. So each entry carries the `epoch` it was
 *   recorded in, and an entry from another one is gone (keksdose's `sessionEpoch()`, which
 *   a sign-out and a login as somebody else bump).
 * - *No plaintext at rest.* A before-image may be what an encrypted workspace promised no
 *   one could read; a persisted journal would outlive the session allowed to open it.
 * - *The cost:* undo does not survive a reload — the toast and Ctrl+Z live within one
 *   session anyway.
 *
 * **Scoped.** An entry carries the `scope` it happened in (keksdose: the budget). Recording
 * in another scope starts a new stack, and a step whose scope is not the current one
 * (`currentScope`) is refused rather than aimed at rows the current scope does not hold.
 */

/** What every command has: a kind the journal dispatches on. The rest is the feature's. */
export interface UndoCommand {
  kind: string;
}

export interface UndoEntry<C extends UndoCommand = UndoCommand> {
  /** What makes a 40-row edit one step. */
  id: string;
  scope: string | null;
  /** The session it was recorded in ({@link UndoJournalOptions.epoch}). */
  epoch: unknown;
  /** When, in epoch ms. */
  at: number;
  state: "done" | "undone";
  command: C;
}

/** Who knows how to take a kind of command back — the feature that records it. */
export interface UndoHandler<C extends UndoCommand = UndoCommand, Ctx = void> {
  /** Apply the inverse. Answers the toast's sentence: the handler knows what actually
   *  happened (how many rows came back), which is not always what was attempted. */
  undo(command: C, context: Ctx): Promise<string>;
  /** Replay the forward action as it was recorded — not "invert the inverse". */
  redo(command: C, context: Ctx): Promise<string>;
  /** Re-read whatever the two directions touch, whether they succeeded or not: a partial
   *  step has to show what it did manage. */
  settle?(context: Ctx): void;
}

export interface UndoJournalOptions {
  /** How many steps back. Default 20. With {@link maxAgeMs}, a guard against an undo that
   *  means something else than what the person remembers doing. */
  maxDepth?: number;
  /** How stale a step may get. Default a day: a day-old command is "the last thing" to
   *  nobody. */
  maxAgeMs?: number;
  /** The current session's mark; an entry recorded under another is dropped. Default: one
   *  session for the page's life. */
  epoch?: () => unknown;
  /** The scope now (keksdose: the active budget, an IndexedDB read). A step recorded in
   *  another scope is refused; `null` or `undefined` refuses nothing. */
  currentScope?: () => string | null | undefined | Promise<string | null | undefined>;
  /** The one toast slot the chain shares: each step replaces the last one's toast. Default
   *  `"undo-journal"`. */
  toastId?: string;
}

/** The words of the journal's failure toasts — the `undoJournal` namespace. The undo and
 *  redo buttons are the toast's own (`toast.undo`, `toast.redo`). */
export interface UndoJournalLabels {
  /** An undo that failed: nothing was changed back, and the step stays to try again. */
  undoFailed: string;
  /** A redo that failed. */
  redoFailed: string;
}

export { DEFAULT_UNDO_JOURNAL_LABELS };

export interface UndoJournal<Ctx = void> {
  /** Register the handler of a kind — at module scope, in the module that records it, so a
   *  kind's entry cannot exist without its handler (and a lazy route stays lazy). */
  register<C extends UndoCommand>(kind: C["kind"], handler: UndoHandler<C, Ctx>): void;
  /** Record an action as the newest step, after it ran. Everything undone is dropped first:
   *  a new action redefines the future. Another scope than the newest entry's starts over. */
  record<C extends UndoCommand>(command: C, scope?: string | null): UndoEntry<C>;
  /** The step an undo would take: the newest one still done. */
  peekUndo(): UndoEntry | undefined;
  /** The step a redo would take: the oldest undone one (undone entries are a suffix). */
  peekRedo(): UndoEntry | undefined;
  canUndo(): boolean;
  canRedo(): boolean;
  /** Drop the whole stack — a scope switch the journal did not see, and tests. */
  clear(): void;
  /** The stack as it stands, pruned first: exactly what could still be undone. */
  entries(): readonly UndoEntry[];
  /**
   * Undo the newest step; `false` when there is none, another step is running, its scope
   * is not the current one, or it failed. Success shows a toast whose action redoes it — on
   * a phone there is no Ctrl+Shift+Z. A failure shows `labels.undoFailed` and leaves the
   * entry done: every inverse must be idempotent, so a retry is safe, and marking it undone
   * would strand the rows.
   */
  undo(context: Ctx, labels?: Partial<UndoJournalLabels>): Promise<boolean>;
  /** {@link undo}'s mirror: replays the oldest undone step; its toast offers the undo. */
  redo(context: Ctx, labels?: Partial<UndoJournalLabels>): Promise<boolean>;
}

const DAY_MS = 24 * 60 * 60 * 1000;
const ONE_SESSION = () => 0;

/**
 * Build a journal: one per app, at module scope, shared by every feature that records.
 * `Ctx` is what the handlers need at the moment of a step (keksdose: its query client and
 * `t`); {@link useUndoRedo} hands it over from React.
 */
export function createUndoJournal<Ctx = void>(options: UndoJournalOptions = {}): UndoJournal<Ctx> {
  const { maxDepth = 20, maxAgeMs = DAY_MS, epoch = ONE_SESSION, currentScope, toastId = "undo-journal" } = options;
  const handlers = new Map<string, UndoHandler<never, Ctx>>();
  let stack: UndoEntry[] = [];
  // One step at a time: two Ctrl+Z in one tick would both take the same entry and apply it
  // twice. Taken before the first await (keksdose: the scope read is an IndexedDB round trip
  // that can queue behind a whole sync apply; with the flag after it, both keydowns passed).
  let running = false;

  const prune = () => {
    const cutoff = Date.now() - maxAgeMs;
    const now = epoch();
    stack = stack.filter((entry) => entry.at >= cutoff && Object.is(entry.epoch, now));
    if (stack.length > maxDepth) stack = stack.slice(stack.length - maxDepth);
  };

  const peekUndo = () => {
    prune();
    for (let i = stack.length - 1; i >= 0; i -= 1) if (stack[i].state === "done") return stack[i];
    return undefined;
  };
  const peekRedo = () => {
    prune();
    return stack.find((entry) => entry.state === "undone");
  };

  const handlerOf = (kind: string) => handlers.get(kind) as UndoHandler<UndoCommand, Ctx> | undefined;

  async function step(
    context: Ctx,
    direction: "undo" | "redo",
    labels: Partial<UndoJournalLabels> | undefined,
  ): Promise<boolean> {
    if (running) return false;
    const entry = direction === "undo" ? peekUndo() : peekRedo();
    if (!entry) return false;
    running = true;
    const words = { ...DEFAULT_UNDO_JOURNAL_LABELS, ...labels };
    try {
      // The scope is checked at the point of USE, not only when recording: a replayed step
      // would land one scope's rows in another.
      const scope = currentScope ? await currentScope() : null;
      if (scope != null && entry.scope !== scope) return false;
      const handler = handlerOf(entry.command.kind);
      // An entry of a kind exists only because its module recorded it, and registering is
      // what that module does on import. Left as it is rather than marked either way.
      if (!handler) return false;
      const message =
        direction === "undo" ? await handler.undo(entry.command, context) : await handler.redo(entry.command, context);
      entry.state = direction === "undo" ? "undone" : "done";
      // The opposite step on the toast, in one slot: each step replaces the last toast.
      if (direction === "undo") toast.redo(message, { id: toastId, onRedo: () => void step(context, "redo", labels) });
      else toast.undo(message, { id: toastId, onUndo: () => void step(context, "undo", labels) });
      return true;
    } catch {
      toast.error(direction === "undo" ? words.undoFailed : words.redoFailed, { id: toastId });
      return false;
    } finally {
      running = false;
      // Whichever way it went, the handler re-reads what the step touched.
      handlerOf(entry.command.kind)?.settle?.(context);
    }
  }

  return {
    register(kind, handler) {
      handlers.set(kind, handler as unknown as UndoHandler<never, Ctx>);
    },
    record(command, scope = null) {
      if (stack.length > 0 && stack[stack.length - 1].scope !== scope) stack = [];
      stack = stack.filter((entry) => entry.state === "done");
      const entry = { id: randomUuid(), scope, epoch: epoch(), at: Date.now(), state: "done" as const, command };
      stack.push(entry);
      prune();
      return entry;
    },
    peekUndo,
    peekRedo,
    canUndo: () => peekUndo() !== undefined,
    canRedo: () => peekRedo() !== undefined,
    clear() {
      stack = [];
    },
    entries() {
      prune();
      return stack;
    },
    undo: (context, labels) => step(context, "undo", labels),
    redo: (context, labels) => step(context, "redo", labels),
  };
}

/**
 * - `allowInInputs: "never"`: in a text field, a select or contenteditable, Ctrl+Z means
 *   "put my typing back", and the browser's own undo keeps it. A focused checkbox or button
 *   has no typing to put back, so the shortcut still works there.
 * - `preventDefault: false`: the handler prevents it only when there is a step to take, so
 *   on an empty stack the browser keeps its own behaviour.
 * - A key held down is one undo, not one per auto-repeat (`useHotkey`).
 */
const SHORTCUT: UseHotkeyOptions = { allowInInputs: "never", preventDefault: false };

export interface UseUndoRedoOptions {
  /** Default true. */
  enabled?: boolean;
  /** The `undoJournal` namespace, for this instance. */
  labels?: LabelOverride<UndoJournalLabels>;
}

/**
 * Undo on Mod+Z, redo on Mod+Shift+Z or Mod+Y — `Mod` is Cmd on a Mac and Ctrl elsewhere,
 * modifiers matched exactly — handing `context` to the handlers. Mount it ONCE, in the app
 * shell: keksdose first mounted it in its register, and the budget page, where one press
 * moves money across dozens of categories, had no keyboard undo at all.
 */
export function useUndoRedo<Ctx>(journal: UndoJournal<Ctx>, context: Ctx, options: UseUndoRedoOptions = {}): void {
  const labels = useKitLabels("undoJournal", DEFAULT_UNDO_JOURNAL_LABELS, options.labels);
  const shortcut = { ...SHORTCUT, enabled: options.enabled ?? true };
  useHotkey(
    "Mod+Z",
    (event) => {
      if (!journal.canUndo()) return;
      event.preventDefault();
      void journal.undo(context, labels);
    },
    shortcut,
  );
  useHotkey(
    ["Mod+Shift+Z", "Mod+Y"],
    (event) => {
      if (!journal.canRedo()) return;
      event.preventDefault();
      void journal.redo(context, labels);
    },
    shortcut,
  );
}
