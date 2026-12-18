// @vitest-environment happy-dom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import "@/instrumentation-client";
import { InstallApp } from "./install-app";

const tokens = document.createElement("style");
tokens.textContent = ".toast { --notice: 3500ms; --exit: 180ms; }";
const host = document.createElement("div");
let root: Root;

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  document.head.append(tokens);
  document.body.append(host);
  root = createRoot(host);
});

afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  tokens.remove();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

async function show() {
  await act(async () => root.render(<InstallApp loading={false} />));
}

function offer(outcome: "accepted" | "dismissed") {
  const event = Object.assign(new Event("beforeinstallprompt", { cancelable: true }), {
    prompt: vi.fn(async () => {}), userChoice: Promise.resolve({ outcome }),
  });
  act(() => { window.dispatchEvent(event); });
  expect(event.defaultPrevented).toBe(true);
  return event;
}

it("does not offer an unavailable prompt", async () => {
  await show();
  expect(host.querySelector("button")).toBeNull();
  expect(host.textContent).toContain("belum tersedia");
});

it.each([
  ["iPhone Version/17 Mobile Safari/604", 1, "Ketuk Bagikan"],
  ["Macintosh Version/17 Safari/605", 5, "Tambah ke Layar Utama"],
  ["iPhone CriOS/134 Mobile Safari/604", 1, "Buka Kashflow di Safari"],
])("shows platform instructions for %s", async (userAgent, maxTouchPoints, hint) => {
  vi.stubGlobal("navigator", { userAgent, maxTouchPoints });
  await show();
  expect(host.textContent).toContain(hint);
  expect(host.querySelector("button")).toBeNull();
});

it("recognizes a standalone window", async () => {
  vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
  await show();
  expect(host.textContent).toContain("Aplikasi sudah terpasang");
  expect(host.querySelector("button")).toBeNull();
});

it("keeps an early prompt for one tap and waits for appinstalled before showing success", async () => {
  const first = offer("dismissed");
  await show();
  await act(async () => host.querySelector("button")!.click());
  expect(first.prompt).toHaveBeenCalledOnce();
  expect(host.querySelector("button")).toBeNull();
  const second = offer("accepted");
  await act(async () => host.querySelector("button")!.click());
  expect(second.prompt).toHaveBeenCalledOnce();
  expect(host.textContent).not.toContain("berhasil dipasang");
  act(() => { window.dispatchEvent(new Event("appinstalled")); });
  expect(host.textContent).toContain("Aplikasi sudah terpasang");
  expect(host.textContent).toContain("Kashflow berhasil dipasang");
  expect(host.querySelector("button")).toBeNull();
});
