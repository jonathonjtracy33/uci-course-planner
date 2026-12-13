"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AVATARS } from "@/lib/avatars";
import { SITE_NAME } from "@/lib/site";
import { AvatarFace, useAvatar } from "./avatar";

// The name in the middle; Help (always) and Sign in on the right. On a plan page the student is
// "in" the app, so Sign in becomes the menu with their profile picture.
export function SiteHeader() {
  const pathname = usePathname();
  const inPlan = pathname.startsWith("/plan/");
  return (
    <header className="border-b border-border bg-surface">
      <div className="relative mx-auto flex h-14 max-w-6xl items-center justify-end px-4">
        <Link href="/" className="absolute left-1/2 flex -translate-x-1/2 items-center gap-2 text-base font-semibold tracking-tight sm:text-lg">
          <span aria-hidden className="hidden size-7 place-items-center rounded-md bg-brand text-sm font-bold text-white sm:grid">{SITE_NAME[0]}</span>
          {SITE_NAME}
        </Link>
        <div className="relative flex items-center gap-2">
          <Link href="/help" className="grid size-8 place-items-center rounded-full border border-border text-sm font-semibold text-muted hover:border-brand hover:text-brand" aria-label="Help" title="Help">
            ?
          </Link>
          {inPlan ? (
            <AccountMenu />
          ) : (
            <Link href="/signin" className="whitespace-nowrap rounded-full bg-brand px-3 py-1.5 text-sm font-medium text-white hover:brightness-110">
              Sign in
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}

function AccountMenu() {
  const [open, setOpen] = useState(false);
  const [picking, setPicking] = useState(false);
  const [avatar, setAvatar] = useAvatar();
  const pathname = usePathname();
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => box.current && !box.current.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const item = "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm hover:bg-subtle";
  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="Account menu"
        className="flex items-center gap-1.5 rounded-full border border-border py-0.5 pl-2 pr-0.5 hover:border-brand"
      >
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden className="text-muted">
          <path d="M2 4h12M2 8h12M2 12h12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
        <AvatarFace avatar={avatar} size={28} />
      </button>

      {open && (
        <div role="menu" className="menu-pop absolute right-0 z-30 mt-2 w-60 rounded-xl border border-border bg-surface p-1.5 shadow-xl">
          <button type="button" role="menuitem" onClick={() => { setPicking(true); setOpen(false); }} className={`${item} mb-1 border-b border-border pb-2.5`}>
            <AvatarFace avatar={avatar} size={36} />
            <span>
              <span className="block font-medium">My profile</span>
              <span className="block text-xs text-brand">Change picture</span>
            </span>
          </button>
          <Link role="menuitem" href={`/feedback?from=${pathname}`} className={item} onClick={() => setOpen(false)}><span aria-hidden>💬</span>Feedback</Link>
          <Link role="menuitem" href="/help" className={item} onClick={() => setOpen(false)}><span aria-hidden>❓</span>Get help</Link>
          <Link role="menuitem" href="/pricing" className={item} onClick={() => setOpen(false)}><span aria-hidden>⭐</span>Subscription</Link>
          <Link role="menuitem" href="/signin" className={`${item} text-muted`} onClick={() => setOpen(false)}><span aria-hidden>👤</span>Sign in / sign up</Link>
        </div>
      )}

      {picking && <AvatarPicker current={avatar.id} onPick={(id) => { setAvatar(id); setPicking(false); }} onClose={() => setPicking(false)} />}
    </div>
  );
}

function AvatarPicker({ current, onPick, onClose }: { current: string; onPick: (id: string) => void; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => dialog.current?.showModal(), []);
  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      onClick={(e) => e.target === dialog.current && onClose()}
      className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-2xl border border-border bg-surface p-5 shadow-2xl backdrop:bg-black/30"
    >
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Pick your picture</h2>
        <button type="button" onClick={onClose} aria-label="Close" className="rounded-md px-2 text-xl leading-none text-muted hover:text-foreground">×</button>
      </div>
      <div className="mt-4 grid grid-cols-6 gap-2">
        {AVATARS.map((a) => (
          <button
            key={a.id}
            type="button"
            onClick={() => onPick(a.id)}
            aria-label={a.label}
            aria-pressed={a.id === current}
            title={a.label}
            className={`grid place-items-center rounded-full p-0.5 transition hover:scale-110 ${a.id === current ? "ring-2 ring-brand ring-offset-2" : ""}`}
          >
            <AvatarFace avatar={a} size={44} />
          </button>
        ))}
      </div>
    </dialog>
  );
}
