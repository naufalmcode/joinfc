"use client";

import { useI18n } from "@/lib/i18n";
import { feeList, formatRupiah } from "@/lib/rupiah";

/** The entry fee: one line, or a line each when the goalkeeper pays something else. */
export default function FeeText({ fee, goalkeeperFee, className, icon = "" }: { fee: number | null; goalkeeperFee: number | null; className: string; icon?: string }) {
  const { t } = useI18n();
  return feeList(fee, goalkeeperFee).map(({ who, amount }) => (
    <p key={who} className={className}>
      {icon}HTM {who === "all" ? "" : `${t(who)} `}{amount ? formatRupiah(amount) : t("feeFree")}
    </p>
  ));
}
