// @vitest-environment happy-dom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { HoldDelete } from "./hold-delete";

const host = document.createElement("div");
let root: Root;
let button: HTMLButtonElement;
const confirm = vi.fn<() => Promise<Response>>();
const done = vi.fn();
let reduced = false;

beforeEach(async () => {
  vi.useFakeTimers();
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("matchMedia", () => ({ matches: reduced }));
  reduced = false;
  confirm.mockReset().mockResolvedValue(new Response());
  done.mockClear();
  document.body.append(host);
  root = createRoot(host);
  await act(async () => root.render(<HoldDelete request={confirm} done={done} lock={vi.fn()} />));
  button = host.querySelector("button")!;
  for (const [name, ms] of Object.entries({ shrink: 200, collect: 250, fill: 350, result: 600 })) {
    button.style.setProperty("--delete-" + name, ms + "ms");
  }
  button.style.setProperty("--press", "120ms");
  button.setPointerCapture = vi.fn();
  button.getBoundingClientRect = () => new DOMRect(0, 0, 180, 48);
});

afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function pointer(type: string, x = 20) {
  act(() => { button.dispatchEvent(new PointerEvent(type, {
    bubbles: true, pointerId: 1, pointerType: "touch", isPrimary: true, button: 0, clientX: x, clientY: 12,
  })); });
}

function key(type: string, key: string) {
  act(() => { button.dispatchEvent(new KeyboardEvent(type, { bubbles: true, key })); });
}

async function wait(ms: number) {
  await act(async () => { await vi.advanceTimersByTimeAsync(ms); });
}

it("does not delete on click, release at 2.9 seconds, pointer exit or pointer cancellation", async () => {
  button.click();
  for (const event of ["pointerup", "pointermove", "pointercancel", "lostpointercapture"]) {
    pointer("pointerdown");
    await wait(2900);
    pointer(event, 181);
    await wait(1000);
    expect(confirm).not.toHaveBeenCalled();
  }
});

it.each([" ", "Enter"])("requires holding keyboard key %s", async value => {
  key("keydown", value);
  await wait(2900);
  key("keyup", value);
  await wait(500);
  expect(confirm).not.toHaveBeenCalled();
  key("keydown", value);
  await wait(3000);
  expect(confirm).toHaveBeenCalledTimes(1);
});

const phase = () => host.querySelector("[data-delete-phase]")?.getAttribute("data-delete-phase");
const status = () => host.querySelector('[role="status"]')?.textContent;

it("sends immediately at 3s and announces progress, collection and success before closing", async () => {
  expect(button.getAttribute("aria-label")).toBe("Tahan 3 detik untuk menghapus");
  pointer("pointerdown");
  expect(status()).toBe("3 detik lagi");
  await wait(1000);
  expect(status()).toBe("2 detik lagi");
  await wait(1999);
  expect(status()).toBe("1 detik lagi");
  expect(confirm).not.toHaveBeenCalled();
  await wait(1);
  expect(confirm).toHaveBeenCalledTimes(1);
  expect(status()).toBe("Sedang menghapus");
  expect(phase()).toBe("shrink");
  pointer("pointerup");
  await wait(200);
  expect(phase()).toBe("collect");
  await wait(250);
  expect(phase()).toBe("fill");
  await wait(350);
  expect(status()).toBe("Berhasil dihapus");
  expect(phase()).toBe("success");
  await wait(599);
  expect(done).not.toHaveBeenCalled();
  await wait(1);
  expect(done).toHaveBeenCalledOnce();
});

it("never shows success while the server is still processing", async () => {
  const server = Promise.withResolvers<Response>();
  confirm.mockReturnValueOnce(server.promise);
  pointer("pointerdown");
  await wait(4600);
  expect(phase()).toBe("waiting");
  expect(status()).toBe("Sedang menghapus");
  expect(host.querySelector(".delete-ring")).toBeTruthy();
  pointer("pointerdown");
  await wait(3000);
  expect(confirm).toHaveBeenCalledOnce();
  expect(done).not.toHaveBeenCalled();
  await act(async () => server.resolve(new Response()));
  expect(phase()).toBe("success");
});

it("requires the full hold with reduced motion and skips the collection and ring phases", async () => {
  reduced = true;
  pointer("pointerdown");
  await wait(2999);
  expect(confirm).not.toHaveBeenCalled();
  await wait(1);
  expect(confirm).toHaveBeenCalledOnce();
  expect(phase()).toBe("waiting");
  await wait(120);
  expect(phase()).toBe("success");
});

it("announces failure and requires another complete hold to retry", async () => {
  confirm.mockResolvedValueOnce(new Response(null, { status: 500 }));
  pointer("pointerdown");
  await wait(3800);
  expect(phase()).toBe("failure");
  expect(status()).toContain("Gagal menghapus");
  expect(button.getAttribute("aria-label")).toBe("Coba lagi");
  expect(done).not.toHaveBeenCalled();
  pointer("pointerdown");
  await wait(2999);
  expect(confirm).toHaveBeenCalledOnce();
  await wait(1401);
  expect(confirm).toHaveBeenCalledTimes(2);
  expect(done).toHaveBeenCalledOnce();
});

it("restores only after three seconds, without collecting the preview into a bin", async () => {
  await act(async () => root.render(<HoldDelete restore request={confirm} done={done}
    lock={vi.fn()} message="Berhasil dipulihkan" />));
  expect(button.getAttribute("aria-label")).toBe("Tahan 3 detik untuk memulihkan");
  key("keydown", "Enter");
  await wait(2999);
  expect(confirm).not.toHaveBeenCalled();
  await wait(1);
  expect(confirm).toHaveBeenCalledOnce();
  expect(status()).toBe("Sedang memulihkan");
  expect(host.querySelector('[data-restore="true"]')).toBeTruthy();
  expect(button.querySelector("path")?.getAttribute("d")).toContain("M3 4v6h6");
  await wait(200);
  expect(phase()).toBe("fill");
  await wait(350);
  expect(status()).toBe("Berhasil dipulihkan");
  await wait(600);
  expect(done).toHaveBeenCalledOnce();
});
