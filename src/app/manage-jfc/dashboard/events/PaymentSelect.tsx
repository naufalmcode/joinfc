"use client";

import { useI18n } from "@/lib/i18n";

export type PaymentChoice = "unpaid" | "paid" | "cancelled";

/** One dropdown for "not paid", "paid" and "cancel". */
export default function PaymentSelect({ status, paymentStatus, onChange }: {
  status: string;
  paymentStatus: string;
  onChange: (choice: PaymentChoice) => void;
}) {
  const { t } = useI18n();
  const value: PaymentChoice = status === "cancelled" ? "cancelled" : paymentStatus === "paid" ? "paid" : "unpaid";
  const color = { unpaid: "bg-gray-600", paid: "bg-green-700", cancelled: "bg-red-700" }[value];

  return (
    <select value={value} onChange={(e) => onChange(e.target.value as PaymentChoice)} aria-label={t("paymentChoice")}
      className={`px-2 py-1 rounded text-xs font-medium text-white border-0 cursor-pointer ${color}`}>
      <option value="unpaid">{t("unpaid")}</option>
      <option value="paid">✓ {t("paid")}</option>
      <option value="cancelled">✕ {t("payCancel")}</option>
    </select>
  );
}
