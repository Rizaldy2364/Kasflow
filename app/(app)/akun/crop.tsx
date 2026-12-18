import { keepDialogFocus, useModal } from "@/components/dialog-focus";
import { useEffect, useRef, useState } from "react";
import { leave, Pending } from "@/components/motion";
import { photoLimit } from "@/lib/photo";

async function compress(canvas: HTMLCanvasElement) {
  for (const quality of [0.88, 0.74, 0.55, 0.35]) {
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/webp", quality));
    if (blob && blob.size <= photoLimit) return blob;
  }
  throw new Error("Foto tidak dapat diperkecil. Pilih foto lain.");
}

export function Crop({ image, upload, close }: {
  image: ImageBitmap; upload: (file: Blob) => Promise<void>; close: () => void;
}) {
  const dialog = useModal();
  const canvas = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const [zoom, setZoom] = useState(1);
  const [center, setCenter] = useState({ x: image.width / 2, y: image.height / 2 });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const side = Math.min(image.width, image.height) / zoom;
  const x = Math.max(0, Math.min(image.width - side, center.x - side / 2));
  const y = Math.max(0, Math.min(image.height - side, center.y - side / 2));

  useEffect(() => {
    const ctx = canvas.current!.getContext("2d")!;
    ctx.clearRect(0, 0, 512, 512);
    ctx.drawImage(image, x, y, side, side, 0, 0, 512, 512);
  }, [image, x, y, side]);

  function pan(dx: number, dy: number) {
    if (busy) return;
    const limit = (value: number, size: number) => Math.max(side / 2, Math.min(size - side / 2, value));
    setCenter({ x: limit(x + side / 2 + dx, image.width), y: limit(y + side / 2 + dy, image.height) });
  }

  async function finish() {
    await leave(dialog.current, true);
    image.close();
    close();
  }

  async function save() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await upload(await compress(canvas.current!));
      await finish();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal mengunggah foto.");
      setBusy(false);
    }
  }

  return (
    <dialog onKeyDown={keepDialogFocus} ref={dialog} aria-label="Pangkas foto" onCancel={e => { e.preventDefault(); if (!busy) void finish(); }}
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-[32px] bg-surface p-6 text-text-primary backdrop:bg-black/50">
      <h2 className="text-lg font-semibold">Pangkas foto</h2>
      <p id="crop-help" className="mt-2 text-sm text-text-secondary">Geser foto atau gunakan tombol panah untuk mengatur posisi.</p>
      <canvas ref={canvas} width="512" height="512" tabIndex={0} aria-label="Pratinjau foto" aria-describedby="crop-help"
        className="mx-auto my-5 block aspect-square w-full max-w-[min(16rem,40dvh)] cursor-grab touch-none rounded-full bg-bg ring-1 ring-border active:cursor-grabbing"
        onPointerDown={e => {
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = { x: e.clientX, y: e.clientY };
        }}
        onLostPointerCapture={() => { drag.current = null; }}
        onPointerMove={e => {
          if (!drag.current) return;
          const scale = side / e.currentTarget.clientWidth;
          pan((drag.current.x - e.clientX) * scale, (drag.current.y - e.clientY) * scale);
          drag.current = { x: e.clientX, y: e.clientY };
        }}
        onKeyDown={e => {
          if (!e.key.startsWith("Arrow")) return;
          e.preventDefault();
          const step = side / 25;
          pan(e.key === "ArrowLeft" ? step : e.key === "ArrowRight" ? -step : 0,
            e.key === "ArrowUp" ? step : e.key === "ArrowDown" ? -step : 0);
        }} />
      <label className="flex items-center gap-4 text-sm">Zoom
        <input type="range" min="1" max="4" step="0.01" value={zoom} disabled={busy}
          onChange={e => setZoom(Number(e.target.value))} className="h-11 min-w-0 flex-1 cursor-pointer accent-text-primary" />
      </label>
      {error && <p role="alert" className="text-sm">{error}</p>}
      <div className="mt-4 flex gap-3 text-sm font-semibold">
        <button type="button" disabled={busy} onClick={finish} className="min-h-12 flex-1 rounded-full border border-border hover:bg-bg">Batal</button>
        <button type="button" disabled={busy} onClick={save} className="min-h-12 flex-1 rounded-full bg-text-primary text-bg hover:opacity-80">
          {busy ? <Pending>Mengunggah</Pending> : "Simpan"}
        </button>
      </div>
    </dialog>
  );
}
