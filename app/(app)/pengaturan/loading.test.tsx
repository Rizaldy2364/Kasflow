// @vitest-environment happy-dom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { AccountContext } from "@/components/app-navigation";
import { SettingsScreen } from "./settings-screen";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("@/lib/auth-client", () => ({ authClient: {} }));

const settings = {
  openingBalance: 125000, carryOver: true, timezone: "Asia/Makassar",
  pctNeeds: 50, pctFun: 30, pctSaving: 20,
};
let root: Root;
const host = document.createElement("div");

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  document.body.append(host);
  root = createRoot(host);
});

afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  delete document.documentElement.dataset.tema;
  document.cookie = "tema=; Path=/; Max-Age=0";
  vi.unstubAllGlobals();
});

async function show(preferences = false) {
  await act(async () => {
    root.render(
      <AccountContext value={{ name: "Raka Uji", email: "raka@example.invalid" }}>
        <SettingsScreen preferences={preferences} />
      </AccountContext>,
    );
  });
}

async function click(label: string) {
  const button = Array.from(host.querySelectorAll("button")).find(b => b.textContent === label);
  expect(button).toBeDefined();
  await act(async () => button!.click());
}

it("keeps account settings and initials when the photo fails, retrying only the photo", async () => {
  let failed = true;
  const request = vi.fn(async (path: string) => {
    if (path === "/api/settings") return Response.json({ settings });
    return failed ? new Response(null, { status: 500 }) : Response.json({ photo: null });
  });
  vi.stubGlobal("fetch", request);
  await show();
  expect(host.textContent).toContain("Foto belum bisa dimuat.");
  expect(host.textContent).toContain("RU");
  expect(host.textContent).not.toContain("Cadangan data");
  expect(host.textContent).toContain("Total 100%");
  expect(host.querySelector<HTMLInputElement>("input[aria-required]")?.value).toBe("125.000");
  await click("60 / 20 / 20");
  failed = false;
  await click("Coba lagi");
  expect(host.textContent).not.toContain("Foto belum bisa dimuat.");
  expect(host.querySelector<HTMLInputElement>('[aria-label="Kebutuhan"]')?.value).toBe("60");
  expect(request.mock.calls.filter(([path]) => path === "/api/settings")).toHaveLength(1);
});

it("loads preferences without depending on the photo or a second session request", async () => {
  const request = vi.fn(async (path: string) => {
    if (path !== "/api/settings") throw new Error("Service unavailable");
    return Response.json({ settings });
  });
  vi.stubGlobal("fetch", request);
  await show(true);
  expect(host.querySelector<HTMLInputElement>('[role="combobox"]')?.value).toBe(settings.timezone);
  expect(host.querySelector('[role="switch"]:not(.lampu)')?.getAttribute("aria-checked")).toBe("true");
  expect(host.textContent).toContain("Cadangan data");
  expect(request).toHaveBeenCalledTimes(1);
});

it("retries a missing balance without resetting the budget draft", async () => {
  let missing = true;
  vi.stubGlobal("fetch", async (path: string) => Response.json(path === "/api/settings"
    ? { settings: missing ? { ...settings, openingBalance: null } : settings }
    : { photo: null }));
  await show();
  expect(host.textContent).toContain("Saldo awal gagal dimuat.");
  await click("60 / 20 / 20");
  missing = false;
  await click("Coba lagi");
  expect(host.querySelector<HTMLInputElement>('[aria-label="Kebutuhan"]')?.value).toBe("60");
  expect(host.querySelector<HTMLInputElement>("input[aria-required]")?.value).toBe("125.000");
});

it("keeps the carry switch available if the timezone is invalid", async () => {
  vi.stubGlobal("fetch", async () => Response.json({ settings: { ...settings, timezone: "Unknown" } }));
  await show(true);
  expect(host.textContent).toContain("Zona waktu gagal dimuat.");
  expect(host.querySelector('[role="switch"]:not(.lampu)')).not.toBeNull();
});

it("keeps the profile visible when the settings request fails", async () => {
  vi.stubGlobal("fetch", async (path: string) => path === "/api/settings"
    ? new Response(null, { status: 500 }) : Response.json({ photo: null }));
  await show();
  expect(host.textContent).toContain("Raka Uji");
  expect(host.textContent).toContain("Anggaran gagal dimuat.");
  expect(host.textContent).toContain("Saldo awal gagal dimuat.");
});

it("keeps the lamp and theme choices in sync without View Transitions", async () => {
  vi.stubGlobal("fetch", async () => Response.json({ settings }));
  const root = document.documentElement;
  root.dataset.tema = "sistem";
  await show(true);
  const lamp = host.querySelector<HTMLButtonElement>('[aria-label="Ganti tema warna, tarik tali ke bawah"]')!;
  const selected = () => host.querySelector('[aria-label="Tema warna"] [aria-pressed=true]')?.textContent;
  expect(selected()).toBe("Ikuti sistem");
  await click("Gelap");
  expect(lamp.getAttribute("aria-checked")).toBe("false");
  expect(root.dataset.tema).toBe("gelap");
  await click("Terang");
  expect(lamp.getAttribute("aria-checked")).toBe("true");
  expect(selected()).toBe("Terang");
  await click("Ikuti sistem");
  expect(root.dataset.tema).toBe("sistem");
});

it("changes theme only on release after a sufficient pull and resets a cancelled pull", async () => {
  vi.stubGlobal("fetch", async () => Response.json({ settings }));
  document.documentElement.dataset.tema = "terang";
  await show(true);
  const lamp = host.querySelector<HTMLButtonElement>(".lampu")!;
  lamp.setPointerCapture = vi.fn();
  const cord = lamp.querySelector<HTMLElement>(".cord")!;
  function pointer(type: string, clientY = 0) {
    lamp.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 1, isPrimary: true, clientY }));
  }
  for (const [distance, end] of [[12, "pointerup"], [40, "pointercancel"], [26, "pointerup"]] as const) {
    await act(async () => {
      pointer("pointerdown");
      pointer("pointermove", distance);
      expect(cord.style.getPropertyValue("--pull")).toBe(Math.min(distance, 26) + "px");
      expect(document.documentElement.dataset.tema).toBe("terang");
      pointer(end, distance);
    });
    expect(cord.style.getPropertyValue("--pull")).toBe("");
  }
  expect(document.documentElement.dataset.tema).toBe("gelap");
  expect(document.cookie).toContain("tema=gelap");
  expect(lamp.getAttribute("aria-checked")).toBe("false");
});
