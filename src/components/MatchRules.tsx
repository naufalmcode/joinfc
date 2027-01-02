"use client";

import { useI18n } from "@/lib/i18n";

const STEPS = ["guideStep1", "guideStep2", "guideStep3", "guideStep4", "guideStep5", "guideStep6", "guideStep7"] as const;

/** The rules of the team split, shown in the guide and on the first visit. */
export default function MatchRules() {
  const { t } = useI18n();
  return (
    <ol className="list-decimal list-outside pl-5 space-y-1 text-sm text-gray-300">
      {STEPS.map((step) => <li key={step}>{t(step)}</li>)}
    </ol>
  );
}
