import { NATIVE_LABEL } from "./native-add-to-chat";
import { selectionInFile } from "./file-targets";

// bb's selection menu over a file preview takes no plugin actions, only its
// own "Add to chat", which pastes the quote as plain text. When the selection
// is in a file this plugin opened, that button opens the comment card instead.
// The menu runs its action on click for a mouse and on pointerup for touch, so
// both are caught on window, before React sees them. If bb changes the menu's
// markup nothing matches and its own action runs as before.

function nativeButton(target: EventTarget | null) {
  const button = target instanceof Element ? target.closest("button") : null;
  if (!button?.closest("[data-radix-popper-content-wrapper]")) return null;
  return button.textContent?.trim() === NATIVE_LABEL ? button : null;
}

/** Takes the action over, or returns null to leave it to bb. */
function claim() {
  const hit = selectionInFile();
  const run = hit?.target.prepare();
  if (!hit || !run) return null;
  return () => {
    // Clearing the selection is what closes bb's menu.
    window.getSelection()?.removeAllRanges();
    run(hit.quote, hit.range);
  };
}

export function mountFileAddToChat() {
  let touchClaimed = false;
  // A touch that ran the action is followed by a click bb would act on too.
  let swallowClickUntil = 0;

  const stop = (event: Event) => {
    event.preventDefault();
    event.stopPropagation();
  };
  const onPointerDown = (event: PointerEvent) => {
    touchClaimed = false;
    if (event.pointerType === "mouse" || !nativeButton(event.target) || !claim()) return;
    // Keeps the selection, as bb's own handler does.
    stop(event);
    touchClaimed = true;
  };
  const onPointerUp = (event: PointerEvent) => {
    if (!touchClaimed || event.pointerType === "mouse") return;
    touchClaimed = false;
    if (!nativeButton(event.target)) return;
    stop(event);
    claim()?.();
    swallowClickUntil = performance.now() + 800;
  };
  const onPointerCancel = () => {
    touchClaimed = false;
  };
  const onClick = (event: MouseEvent) => {
    if (!nativeButton(event.target)) return;
    if (performance.now() < swallowClickUntil) {
      swallowClickUntil = 0;
      stop(event);
      return;
    }
    const run = claim();
    if (!run) return;
    stop(event);
    run();
  };

  const options = { capture: true };
  window.addEventListener("pointerdown", onPointerDown, options);
  window.addEventListener("pointerup", onPointerUp, options);
  window.addEventListener("pointercancel", onPointerCancel, options);
  window.addEventListener("click", onClick, options);
  return () => {
    window.removeEventListener("pointerdown", onPointerDown, options);
    window.removeEventListener("pointerup", onPointerUp, options);
    window.removeEventListener("pointercancel", onPointerCancel, options);
    window.removeEventListener("click", onClick, options);
  };
}
