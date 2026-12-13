"use client";

import { useSyncExternalStore } from "react";
import { avatarById, type Avatar } from "@/lib/avatars";

const KEY = "gradsmith:avatar";
const CHANGE = "gradsmith:avatar-change";

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGE, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGE, onChange);
  };
}

const read = () => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
};

export function useAvatar(): [Avatar, (id: string) => void] {
  const id = useSyncExternalStore(subscribe, read, () => null);
  const set = (next: string) => {
    try {
      localStorage.setItem(KEY, next);
    } catch {}
    window.dispatchEvent(new Event(CHANGE));
  };
  return [avatarById(id), set];
}

export function AvatarFace({ avatar, size = 32 }: { avatar: Avatar; size?: number }) {
  return (
    <span
      aria-hidden
      className="grid shrink-0 place-items-center rounded-full"
      style={{ width: size, height: size, fontSize: size * 0.55, background: `linear-gradient(135deg, ${avatar.from}, ${avatar.to})` }}
    >
      {avatar.emoji}
    </span>
  );
}
