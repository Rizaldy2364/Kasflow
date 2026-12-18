type InstallPrompt = Event & {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

type State = "ready" | "unavailable" | "installed" | "safari" | "ios" | "prompting" | "failed";
let offer: InstallPrompt | undefined;
let state: State = "unavailable";
const listeners = new Set<() => void>();

function update(next: State) {
  state = next;
  listeners.forEach(listener => listener());
}

export function captureInstall(event: Event) {
  if (event.type === "appinstalled") {
    offer = undefined;
    update("installed");
  } else {
    event.preventDefault();
    offer = event as InstallPrompt;
    update("ready");
  }
}

export function subscribeInstall(listener: () => void) {
  const mode = window.matchMedia("(display-mode: standalone)");
  listeners.add(listener);
  mode.addEventListener("change", listener);
  return () => {
    listeners.delete(listener);
    mode.removeEventListener("change", listener);
  };
}

export function installState(): State {
  if (state === "installed" || window.matchMedia("(display-mode: standalone)").matches ||
      ("standalone" in navigator && navigator.standalone)) return "installed";

  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) {
    return /Version\/.+Safari\//.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(ua) ? "safari" : "ios";
  }
  return state;
}

export async function promptInstall() {
  const current = offer;
  if (!current) return;
  offer = undefined;
  update("prompting");
  try {
    await current.prompt();
    const choice = await current.userChoice;
    // Only appinstalled confirms completion, not simply accepting the prompt.
    if (state === "prompting" && choice.outcome === "dismissed") update("unavailable");
  } catch {
    if (state === "prompting") update("failed");
  }
}
