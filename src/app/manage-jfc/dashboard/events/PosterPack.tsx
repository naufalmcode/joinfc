"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n";
import { draftTeams } from "@/lib/team-lists";
import LoadingBar from "@/components/LoadingBar";
import PictureGrid, { type Picture } from "./PictureGrid";
import { namedTeams, teamPictures } from "./team-pictures";
import type { EventItem } from "./types";

export default function PosterPack({ ev, onClose }: { ev: EventItem; onClose: () => void }) {
  const { t } = useI18n();
  // Made once, from what was there when it was opened
  const [opened] = useState(() => ({ ev, t }));
  const [images, setImages] = useState<Picture[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let open = true;
    const { ev, t } = opened;
    teamPictures(ev, namedTeams(ev, t), t)
      .then((made) => { if (open) setImages(made); })
      .catch(() => { if (open) setFailed(true); });
    return () => { open = false; };
  }, [opened]);

  const split = ev.registrations.some((r) => r.status !== "cancelled" && r.teamNumber !== null);
  const draft = !split && draftTeams(ev) !== null;

  return (
    <div className="fixed inset-0 z-50 bg-black/70 overflow-y-auto p-4" role="dialog" aria-modal="true" aria-label={t("posterLineup")}>
      <div className="max-w-2xl mx-auto mt-6 bg-gray-800 rounded-xl p-5 space-y-3">
        <h2 className="text-white font-bold text-lg">{t("posterLineup")} · {ev.title}</h2>
        <p className="text-white text-sm">{t("posterPackHint")}</p>
        {ev.matchMode && !split && <p className="text-yellow-300 text-sm">{t(draft ? "posterPackDraft" : "posterPackNoTeams")}</p>}
        {failed ? <p role="alert" className="text-red-400 text-sm">{t("resolutionFailed")}</p>
          : !images ? <LoadingBar />
          : images.length === 0 ? <p className="text-white text-sm">{t("noRegistrations")}</p>
          : <PictureGrid images={images} />}
        <button type="button" onClick={onClose} className="w-full px-4 py-2 rounded-lg bg-gray-700 text-white text-sm">{t("close")}</button>
      </div>
    </div>
  );
}
