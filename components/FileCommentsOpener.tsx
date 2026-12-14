import { useEffect, useRef } from "react";
import {
  useBbContext,
  useComposers,
  type PluginComposerApi,
  type PluginFileOpenerProps,
} from "@get-bb/plugin-sdk/app";
import { toast } from "sonner";
import { editorStore } from "../lib/editor-store";
import { FILE_ATTRIBUTE, registerFileTarget } from "../lib/file-targets";

const MAX_QUOTE = 20000;

/** The composer of the thread the file belongs to, else the only thread composer on screen. */
function pickComposer(composers: readonly PluginComposerApi[], threadId: string | null) {
  const threads = composers.filter((c) => c.scope.kind === "thread");
  if (threadId) {
    const own = threads.find((c) => c.scope.kind === "thread" && c.scope.threadId === threadId);
    if (own) return own;
  }
  return threads.length === 1 ? threads[0] : null;
}

/**
 * bb's own preview of a markdown file, unchanged, inside a wrapper that lets
 * "Add to chat" on a selection in it open the comment card with the file's path.
 */
export function FileCommentsOpener({ path, source, Original }: PluginFileOpenerProps) {
  const ref = useRef<HTMLDivElement>(null);
  const composers = useComposers();
  const context = useBbContext();
  const composer = pickComposer(composers, source.threadId ?? context.threadId);

  const latest = useRef({ path, kind: source.kind, composer });
  latest.current = { path, kind: source.kind, composer };

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    return registerFileTarget({
      element,
      prepare() {
        const { composer, path, kind } = latest.current;
        if (!composer || composer.scope.kind !== "thread") return null;
        const threadId = composer.scope.threadId;
        return (quote, range) => {
          if (quote.length > MAX_QUOTE) {
            toast.error("Select at most 20,000 characters.");
            return;
          }
          editorStore.open({ mode: "create", threadId, file: { path, kind }, quote, range, composer });
        };
      },
    });
  }, []);

  return (
    <div ref={ref} {...{ [FILE_ATTRIBUTE]: path }} style={{ display: "contents" }}>
      <Original />
    </div>
  );
}
