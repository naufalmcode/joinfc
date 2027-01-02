"use client";

import { useI18n } from "@/lib/i18n";
import type { UsernameProblem } from "@/lib/player-rules";

/** One line for each thing that is wrong with a username. */
export default function UsernameProblems({ problems }: { problems: UsernameProblem[] }) {
  const { t } = useI18n();
  const say = (p: UsernameProblem) => {
    if (p.code === "space") return t("usernameSpace");
    if (p.code === "char") return `${t("usernameChar")} ${p.chars}`;
    if (p.code === "missing") return `${t("usernameMissing")} ${p.what.map((w) => t(`need_${w}`)).join(", ")}`;
    return t(p.code === "short" ? "usernameShort" : "usernameLong").replace("{n}", String(p.length));
  };
  return problems.map((p) => <span key={p.code} role="alert" className="block text-xs mt-1 text-red-400">✗ {say(p)}</span>);
}
