import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { duration, leave, Skeleton } from "@/components/motion";
import { imageType, originalLimit } from "@/lib/photo";
import { Crop } from "./crop";

type Photo = { version: string; mimeType: string; data: string };
const endpoint = "/api/profile/photo";

export function ProfileCard({ name, email, openSettings }: {
  name: string; email: string; openSettings: () => void;
}) {
  const [photo, setPhoto] = useState<Photo | null>();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [image, setImage] = useState<ImageBitmap>();
  const [menu, setMenu] = useState(false);
  const [remove, setRemove] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const avatar = useRef<HTMLImageElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const popup = useRef<HTMLDivElement>(null);
  const camera = useRef<HTMLButtonElement>(null);
  const initials = name.trim().split(/\s+/).slice(0, 2).map(word => Array.from(word)[0]).join("").toUpperCase();

  useEffect(() => {
    const controller = new AbortController();
    fetch(endpoint, { signal: controller.signal, cache: "no-store" })
      .then(async response => {
        if (!response.ok) throw new Error();
        const body = await response.json();
        if (body.photo !== null && (!body.photo?.data || body.photo.mimeType !== "image/webp")) throw new Error();
        if (!controller.signal.aborted) {
          setPhoto(body.photo);
          setFailed(false);
        }
      }).catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [attempt]);

  async function closeMenu() {
    await leave(popup.current, true);
    setMenu(false);
  }

  async function choose(file: File) {
    setError("");
    if (file.size > originalLimit) return setError("Ukuran foto maksimal 10 MB.");
    try {
      const type = imageType(new Uint8Array(await file.slice(0, 12).arrayBuffer()));
      if (!type || (file.type && type !== file.type)) return setError("Pilih foto JPEG, PNG, atau WebP.");
      setImage(await createImageBitmap(file));
    } catch {
      setError("Foto rusak atau tidak dapat dibaca.");
    }
  }

  async function change(file: Blob) {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(endpoint, { method: "PUT", body: file });
      if (!response.ok) throw new Error();
      const body = await response.json();

      setPhoto(body.photo);
      setFailed(false);

    } catch {
      throw new Error("Gagal mengunggah foto. Coba simpan lagi.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="relative h-32 overflow-hidden rounded-t-[27px] bg-[#e4e5e9] dark:bg-[#29292e]">
        <svg aria-hidden="true" viewBox="0 0 360 128" preserveAspectRatio="none" className="size-full">
          <path d="M-8 52 C58 2 84 122 158 83 S218 8 262 47 S315 111 370 75" fill="none" stroke="currentColor" strokeOpacity=".25" strokeWidth="1.5" />
          <circle cx="158" cy="83" r="4" fill="var(--accent)" />
        </svg>
        <button type="button" aria-label="Buka Pengaturan" onClick={async e => {
            const icon = e.currentTarget.querySelector("svg")!;
            if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
              await icon.animate([{ transform: "rotate(0)" }, { transform: "rotate(90deg)" }], {
                composite: "add", duration: duration(icon, "--page"), easing: "cubic-bezier(.2,1.5,.4,1)",
              }).finished.catch(() => {});
            }
            openSettings();
          }}
          className="account-gear absolute top-3 right-3 grid size-11 place-items-center rounded-full bg-surface hover:bg-bg">
          <svg aria-hidden="true" width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
            <path d="M10 2h4l.6 2.6 2 .9L19 4.2 21.8 8 20 10l.1 3 2 2-2.6 4-2.8-.8-2.1 1.2L14 22h-4l-.6-2.6-2.1-1.2-2.8.8-2.6-4 2-2 .1-3-1.8-2L5 4.2l2.4 1.3 2-.9Z" />
            <circle cx="12" cy="12" r="3.5" />
          </svg>
        </button>
      </div>
      <div className="relative -mt-12 px-5 pb-6 md:px-6">
        <div className="relative size-24 rounded-full bg-surface ring-4 ring-surface">
          {(busy && !remove) || (photo === undefined && !failed) ? <Skeleton className="size-full rounded-full" /> : photo && !failed ? (
            <Image ref={avatar} key={photo.version} src={"data:" + photo.mimeType + ";base64," + photo.data} unoptimized
              onError={() => setFailed(true)} alt="Foto profil" width={96} height={96} className="size-full rounded-full object-cover" />
          ) : <span className="grid size-full place-items-center rounded-full bg-text-primary font-display text-3xl font-bold text-bg">{initials}</span>}
          <div className="absolute -right-2 -bottom-1" onBlur={e => {
            if (menu && !e.currentTarget.contains(e.relatedTarget)) void closeMenu();
          }} onKeyDown={e => {
            if (menu && e.key === "Escape") { camera.current?.focus(); void closeMenu(); }
          }}>
            <button ref={camera} type="button" aria-label="Kelola foto profil" aria-expanded={menu}
              disabled={busy || (photo === undefined && !failed)} onClick={() => menu ? void closeMenu() : setMenu(true)}
              className="grid size-11 place-items-center rounded-full border border-border bg-surface hover:bg-bg">
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round">
                <path d="M3 7h4l2-3h6l2 3h4a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1Z" />
                <circle cx="12" cy="13" r="4" />
              </svg>
            </button>
            {menu && <div ref={popup} className="fresh absolute top-full -left-3 z-10 mt-1 grid w-44 rounded-2xl border border-border bg-surface p-1.5 text-sm shadow-lg">
              <button className="min-h-11 rounded-xl px-3 text-left hover:bg-bg" type="button"
                onClick={() => { camera.current?.focus(); picker.current?.click(); void closeMenu(); }}>{photo ? "Ganti foto" : "Pilih foto"}</button>
              {photo && <button className="min-h-11 rounded-xl px-3 text-left hover:bg-bg" type="button"
                onClick={() => { camera.current?.focus(); void closeMenu(); setRemove(true); }}>Hapus foto</button>}
            </div>}
          </div>
        </div>
        <input hidden aria-label="Pilih foto profil" type="file" ref={picker} accept="image/jpeg,image/png,image/webp" onChange={e => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) void choose(file);
        }} />
        <h2 className="mt-4 text-xl font-bold tracking-tight wrap-anywhere">{name}</h2>
        <p className="mt-1 text-sm text-text-secondary wrap-anywhere">{email}</p>
        {failed && <div role="alert" className="mt-2 flex flex-wrap items-center gap-x-3 text-sm">
          Foto belum bisa dimuat.
          <button type="button" className="min-h-11 font-semibold underline hover:opacity-70" onClick={() => {
            setFailed(false);
            setPhoto(undefined);
            setAttempt(n => n + 1);
          }}>Coba lagi</button>
        </div>}
        {error && !remove && <p role="alert" className="mt-2 text-sm">{error}</p>}
      </div>
      {image && <Crop image={image} upload={change} close={() => setImage(undefined)} />}
      {remove && <ConfirmDialog title="Hapus foto profil?" action="Hapus" cancel={() => setRemove(false)}
        hold={{
          request: () => fetch(endpoint, { method: "DELETE" }),
          message: "Foto dihapus",
          done: async () => {
            setRemove(false);
            await leave(avatar.current, true);
            setPhoto(null);
            setFailed(false);
          },
        }}>
        {photo && !failed && <Image src={"data:" + photo.mimeType + ";base64," + photo.data} unoptimized
          width={64} height={64} alt="Foto profil" className="mx-auto mb-3 rounded-full" />}
        Foto akan diganti dengan inisial nama Anda.
      </ConfirmDialog>}
    </>
  );
}
