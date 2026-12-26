"use client";

import { useEffect, useState } from "react";
import { stagger } from "@/components/motion";
import { isValidTimezone } from "@/lib/settings";

function LocalTime({ zone }: { zone: string }) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);
  const clock = new Intl.DateTimeFormat("id-ID", { timeZone: zone, hour: "2-digit", minute: "2-digit", second: "2-digit" });
  return <time className="font-display text-lg font-semibold tabular-nums">{clock.format(now)}</time>;
}

export function Timezone({ value, change }: { value: string; change: (zone: string) => void }) {
  const [zones] = useState(() => Array.from(new Set([
    Intl.DateTimeFormat().resolvedOptions().timeZone, "Asia/Jakarta", "Asia/Makassar", "Asia/Jayapura", "UTC",
    ...Intl.supportedValuesOf?.("timeZone") ?? [],
  ])));
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(-1);
  const valid = isValidTimezone(value);
  const matches = zones.filter(zone => zone.toLowerCase().includes(value.toLowerCase()));

  function choose(zone: string) {
    change(zone);
    setOpen(false);
    setIndex(-1);
  }

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <label className="text-lg font-semibold tracking-tight" htmlFor="zone">Zona waktu</label>
        {valid && <LocalTime zone={value} />}
      </div>
      <div className="relative">
        <input id="zone" role="combobox" aria-controls="zones" aria-autocomplete="list" autoComplete="off"
          aria-expanded={open && matches.length > 0} aria-invalid={!valid}
          aria-activedescendant={open && index >= 0 ? "zone-" + index : undefined}
          value={value} placeholder="Cari zona waktu IANA"
          className="min-h-12 w-full rounded-2xl border border-border px-4 text-base hover:border-text-secondary focus:outline-2"
          onFocus={e => { e.target.select(); setOpen(true); }}
          onBlur={() => { setOpen(false); setIndex(-1); }}
          onChange={e => { change(e.target.value); setOpen(true); setIndex(-1); }}
          onKeyDown={e => {
            if (e.key === "Escape") { e.preventDefault(); setOpen(false); setIndex(-1); }
            if (e.key === "Enter" && open && matches.length) {
              e.preventDefault();
              choose(matches[Math.max(0, index)]);
            }
            if ((e.key === "ArrowUp" || e.key === "ArrowDown") && matches.length) {
              e.preventDefault();
              setOpen(true);
              const next = Math.max(0, Math.min(matches.length - 1, index + (e.key === "ArrowDown" ? 1 : -1)));
              setIndex(next);
              requestAnimationFrame(() => document.getElementById("zone-" + next)?.scrollIntoView({ block: "nearest" }));
            }
          }} />
        {open && matches.length > 0 && (
          <ul role="listbox" aria-label="Zona waktu IANA" id="zones" onMouseDown={e => e.preventDefault()}
            className="absolute inset-x-0 top-full z-20 mt-1 max-h-48 overflow-y-auto rounded-2xl border border-border bg-surface p-1 text-sm shadow-lg">
            {matches.map((zone, i) => (
              <li role="option" key={zone} id={"zone-" + i} aria-selected={i === index}
                onClick={() => choose(zone)}
                style={stagger(i).style} className={(i < 8 ? "stagger " : "") + "flex min-h-11 cursor-pointer items-center rounded-xl px-3 wrap-anywhere hover:bg-bg aria-selected:bg-border"}>
                {zone}
              </li>
            ))}
          </ul>
        )}
      </div>
      {!valid && <p role="alert" className="mt-2 text-sm">Pilih zona waktu IANA yang valid, misalnya Asia/Jakarta.</p>}
      <p className="mt-3 text-[13px] leading-5 text-text-secondary">Zona waktu menentukan hari ini dan batas bulan. Tanggal transaksi yang sudah disimpan tetap sama.</p>
    </div>
  );
}
