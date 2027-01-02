"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LanguageToggle } from "@/lib/i18n";

/** Dispatched on window with the new nickname as detail. */
export const NICKNAME_EVENT = "jfc_nickname_change";

/** Player name and language, top right. Sends visitors without a valid session to the login page. */
export default function PlayerBar() {
  const pathname = usePathname();
  const hidden = pathname === "/masuk" || pathname.startsWith("/manage-jfc");
  const [nickname, setNickname] = useState("");

  useEffect(() => {
    if (hidden) return;
    let current = true;
    fetch("/api/players/me")
      .then(async (res) => {
        if (!current) return;
        if (res.status === 401) {
          const here = window.location.pathname + window.location.search;
          window.location.replace(`/masuk?next=${encodeURIComponent(here)}`);
        } else if (res.ok) {
          setNickname((await res.json()).data.nickname);
        }
      })
      .catch(() => {}); // offline: keep the page as it is
    return () => { current = false; };
  }, [hidden, pathname]);

  useEffect(() => {
    const onRename = (e: Event) => setNickname((e as CustomEvent<string>).detail);
    window.addEventListener(NICKNAME_EVENT, onRename);
    return () => window.removeEventListener(NICKNAME_EVENT, onRename);
  }, []);

  if (hidden) return null;
  return (
    <div className="absolute top-4 right-4 z-50 flex items-center gap-2">
      {nickname && (
        <Link href="/profil" className="max-w-36 truncate bg-gray-800 rounded-full px-3 py-2 text-xs font-medium text-white hover:bg-gray-700 transition">
          👤 {nickname}
        </Link>
      )}
      <LanguageToggle />
    </div>
  );
}
