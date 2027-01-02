"use client";

import { useState } from "react";
import { useI18n } from "@/lib/i18n";
import type { TeamInfo } from "@/lib/team-info";
import PictureGrid, { type Picture } from "./PictureGrid";
import { teamPictures } from "./team-pictures";
import type { EventItem } from "./types";

/** Pictures of the teams to share: each formation, plus a list of everybody. */
export default function TeamImages({ ev, teams }: { ev: EventItem; teams: TeamInfo[] }) {
  const { t } = useI18n();
  const [images, setImages] = useState<Picture[]>([]);
  const count = teams.length + 1;

  if (images.length > 0) return <PictureGrid images={images} />;
  return (
    <button type="button" onClick={async () => setImages(await teamPictures(ev, teams, t))}
      className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium">
      🖼️ {t("createImages")} ({count} PNG)
    </button>
  );
}
