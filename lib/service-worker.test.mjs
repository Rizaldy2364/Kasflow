import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { expect, it, vi } from "vitest";

const origin = "https://example.test";
const script = readFileSync("public/sw.js", "utf8");

function worker() {
  const handlers = {};
  const store = new Map();
  const cache = {
    async addAll(requests) {
      for (const request of requests) store.set(request.url, new Response("static"));
    },
    async put(request, response) { store.set(request.url, response); },
    async match(request) { return store.get(new URL(request.url ?? request, origin).href); },
  };
  const fetch = vi.fn(async () => new Response("private data"));
  const caches = {
    open: async () => cache,
    keys: async () => ["kashflow-static-old", "other-app"],
    delete: vi.fn(),
  };
  runInNewContext(script, {
    caches, fetch, URL, Response, Request: class extends Request {
      constructor(path, init) { super(new URL(path, origin), init); }
    },
    self: { location: { origin }, clients: { claim: vi.fn() },
      addEventListener: (key, fn) => { handlers[key] = fn; } },
  });

  function dispatch(type, path = "/", mode = "cors", method = "GET") {
    let result;
    const capture = value => { result = value; };
    handlers[type]({ request: { url: new URL(path, origin).href, method, mode, headers: new Headers() },
      respondWith: capture, waitUntil: capture });
    return result;
  }
  return { store, fetch, caches, dispatch };
}

it("only precaches public icons and the offline page and removes only obsolete Kashflow caches", async () => {
  const { store, caches, dispatch } = worker();
  await dispatch("install");
  expect([...store.keys()].map(url => new URL(url).pathname).sort()).toEqual([
    "/apple-touch-icon.png", "/favicon.ico", "/fonts/hanken-grotesk-latin-wght-normal.woff2",
    "/fonts/instrument-serif-latin-400-normal.woff2", "/kashflow-192.png", "/kashflow-512.png",
    "/kashflow-maskable-512.png", "/offline.html",
  ]);
  await dispatch("activate");
  expect(caches.delete).toHaveBeenCalledExactlyOnceWith("kashflow-static-old");
});

it("never caches API, auth, backups, account HTML or router data, even when offline", async () => {
  const { store, fetch, dispatch } = worker();
  await dispatch("install");
  const initial = [...store.keys()];
  for (const path of ["/api", "/api/settings", "/api/backup", "/api/auth/get-session", "/api/profile/photo"]) {
    expect(dispatch("fetch", path, "navigate")).toBeUndefined();
    expect(dispatch("fetch", path)).toBeUndefined();
  }
  expect(dispatch("fetch", "/api/backup/restore", "cors", "POST")).toBeUndefined();
  for (const path of ["/", "/login", "/daftar", "/verifikasi-otp", "/beranda", "/akun", "/riwayat", "/laporan"]) {
    expect(dispatch("fetch", path + "?_rsc=abc")).toBeUndefined();
    expect(await (await dispatch("fetch", path, "navigate")).text()).toBe("private data");
  }
  fetch.mockRejectedValueOnce(new Error("offline"));
  expect(await (await dispatch("fetch", "/akun", "navigate")).text()).toBe("static");
  expect([...store.keys()]).toEqual(initial);
});

it("only saves immutable build assets with an allowed content type", async () => {
  const { store, fetch, dispatch } = worker();
  const path = "/_next/static/chunks/abc.js";
  for (const [type, policy] of [["text/html", "immutable"], ["text/javascript", "no-store"], ["text/javascript", "private, immutable"]]) {
    fetch.mockResolvedValueOnce(new Response("", { headers: { "Content-Type": type, "Cache-Control": policy } }));
    await dispatch("fetch", path);
    expect(store.size).toBe(0);
  }
  fetch.mockResolvedValueOnce(new Response("build", { headers: { "Content-Type": "text/javascript", "Cache-Control": "public, immutable" } }));
  await dispatch("fetch", path);
  expect(store.size).toBe(1);
  expect(await (await dispatch("fetch", path)).text()).toBe("build");
});
