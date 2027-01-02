// What every position does, in Indonesian and English. Pure data, no "@/"
// imports, so the tests can load this file directly.

export const SCENES = ["area", "defend", "attack", "stray", "punished", "back", "safe"] as const;
export type SceneKey = (typeof SCENES)[number];
type Lang = "id" | "en";

type RoleText = Record<"area" | "defend" | "attack" | "stray" | "punished", string>;

const BEK: Record<Lang, RoleText> = {
  id: {
    area: "Dari depan gawang sendiri sampai garis tengah.",
    defend: "Jaga lawan terdekat dan tutup jalan ke gawang. Jangan dua bek mengejar satu bola.",
    attack: "Oper ke pemain tengah (CM) atau sayap. Boleh naik sampai garis tengah, tapi harus ada bek yang tetap di belakang.",
    stray: "Kamu ikut menyerang sampai ke depan.",
    punished: "Striker lawan bebas sendirian di depan gawang.",
  },
  en: {
    area: "From the front of your own goal to the halfway line.",
    defend: "Mark the nearest opponent and block the way to goal. Never two defenders chasing one ball.",
    attack: "Pass to midfield or the wings. You may move up to the halfway line, but one defender always stays back.",
    stray: "You joined the attack all the way up front.",
    punished: "Their striker is all alone in front of your goal.",
  },
};

const TENGAH: Record<Lang, RoleText> = {
  id: {
    area: "Bagian tengah lapangan, penghubung bek dan penyerang.",
    defend: "Turun bantu bek dan tutup jalan lewat tengah.",
    attack: "Minta bola dari bek, lihat kanan kiri, lalu oper ke sayap atau striker (ST).",
    stray: "Kamu terlalu maju dan melebar ke pinggir.",
    punished: "Lawan leluasa membawa bola lewat tengah.",
  },
  en: {
    area: "The middle of the pitch, linking defence and attack.",
    defend: "Drop back to help the defenders and close the middle.",
    attack: "Ask for the ball from the defenders, look around, then pass to a winger or the striker.",
    stray: "You went too far forward and out to the side.",
    punished: "They walk the ball straight through the middle.",
  },
};

const ROLES: Record<string, Record<Lang, RoleText>> = {
  kiper: {
    id: {
      area: "Kotak di depan gawang.",
      defend: "Berdiri di antara bola dan tengah gawang. Teriak arahkan bek kamu.",
      attack: "Maju sedikit, tetap di dalam kotak. Siap menerima bola kalau teman buntu.",
      stray: "Kamu maju meninggalkan gawang.",
      punished: "Lawan tinggal menendang dari jauh ke gawang kosong.",
    },
    en: {
      area: "The box in front of the goal.",
      defend: "Stand between the ball and the middle of the goal. Shout to direct your defenders.",
      attack: "Step up a little but stay in the box. Be ready for a back pass when a teammate is stuck.",
      stray: "You left your goal and went forward.",
      punished: "They only have to shoot from far into an empty goal.",
    },
  },
  bek: BEK,
  bekTengah: BEK,
  bekSayap: {
    id: {
      area: "Sisi pinggir di belakang, sampai garis tengah.",
      defend: "Jaga sayap lawan. Jangan biarkan dia mengumpan ke depan gawang.",
      attack: "Bantu sayap dari belakang dan jadi tujuan oper. Begitu bola hilang, langsung turun.",
      stray: "Kamu naik sampai ujung lapangan dan tidak turun.",
      punished: "Sayap lawan bebas berlari di sisi yang kamu tinggalkan.",
    },
    en: {
      area: "Your side of the defence, up to the halfway line.",
      defend: "Mark their winger. Do not let them cross in front of your goal.",
      attack: "Support your winger from behind and offer a pass. Once the ball is lost, drop back at once.",
      stray: "You ran up to the far end and did not come back.",
      punished: "Their winger runs free on the side you left.",
    },
  },
  gelandangBertahan: {
    id: {
      area: "Di depan bek, sebelum garis tengah dan sedikit setelahnya.",
      defend: "Jadi tameng di depan bek. Potong operan lawan ke striker mereka.",
      attack: "Ambil bola dari bek lalu oper dengan aman. Tetap di belakang bola untuk jaga-jaga.",
      stray: "Kamu ikut maju sampai ke depan gawang lawan.",
      punished: "Tidak ada tameng, bek kamu langsung berhadapan dengan lawan.",
    },
    en: {
      area: "In front of the defenders, up to just past the halfway line.",
      defend: "Be the shield for your defence. Cut out passes to their striker.",
      attack: "Take the ball from the defenders and pass it safely. Stay behind the ball just in case.",
      stray: "You went all the way up to their goal.",
      punished: "The shield is gone and your defenders face them alone.",
    },
  },
  tengah: TENGAH,
  gelandangTengah: TENGAH,
  gelandangSerang: {
    id: {
      area: "Di belakang striker, di daerah lawan.",
      defend: "Ganggu pemain lawan yang membawa bola supaya mereka tidak gampang mengoper.",
      attack: "Cari ruang kosong di belakang striker, beri operan terakhir, atau tembak.",
      stray: "Kamu turun terlalu jauh sampai ke daerah bek.",
      punished: "Striker kamu sendirian dan lawan bebas mengatur serangan.",
    },
    en: {
      area: "Behind the striker, in their half.",
      defend: "Bother whoever has the ball so they cannot pass easily.",
      attack: "Find space behind the striker, play the last pass, or shoot.",
      stray: "You dropped back as far as your defenders.",
      punished: "Your striker is alone and they build up freely.",
    },
  },
  sayap: {
    id: {
      area: "Sisi pinggir lapangan, dari tengah sampai depan.",
      defend: "Turun bantu bek di sisi kamu. Jangan berdiri saja di depan.",
      attack: "Melebar ke pinggir, bawa bola maju, lalu umpan ke depan gawang.",
      stray: "Kamu masuk ke tengah dan tidak menjaga sisi kamu.",
      punished: "Sisi lapangan kosong, bek kamu dikeroyok.",
    },
    en: {
      area: "The side of the pitch, from midfield to the front.",
      defend: "Drop back to help the defender on your side. Do not just wait up front.",
      attack: "Stay wide, carry the ball forward, then cross in front of the goal.",
      stray: "You moved into the middle and left your side.",
      punished: "The side is empty and your defender is outnumbered.",
    },
  },
  striker: {
    id: {
      area: "Bagian depan, dekat gawang lawan.",
      defend: "Tekan bek lawan yang membawa bola. Tidak perlu turun sampai belakang.",
      attack: "Cari ruang kosong di depan gawang, minta bola, lalu tembak.",
      stray: "Kamu turun terlalu jauh menjemput bola.",
      punished: "Tidak ada yang bisa dioper di depan, bola direbut lawan.",
    },
    en: {
      area: "Up front, close to their goal.",
      defend: "Press the defender who has the ball. No need to drop all the way back.",
      attack: "Find space in front of the goal, ask for the ball, then shoot.",
      stray: "You dropped too deep to fetch the ball.",
      punished: "There is nobody to pass to up front, so they win the ball.",
    },
  },
  // Futsal: "attack" shows the rotation
  pemain: {
    id: {
      area: "Tempat kamu mulai. Di futsal, tempat ini terus berputar.",
      defend: "Semua turun. Masing-masing jaga satu lawan yang terdekat.",
      attack: "Habis mengoper langsung pindah ke tempat berikutnya. Teman mengisi tempat yang kamu tinggalkan.",
      stray: "Kamu pindah, tapi tidak ada yang mengisi tempatmu.",
      punished: "Lawan masuk lewat tempat yang kosong.",
    },
    en: {
      area: "Where you start. In futsal these places keep rotating.",
      defend: "Everybody drops back. Each marks the nearest opponent.",
      attack: "After a pass, move to the next place at once. A teammate fills the place you left.",
      stray: "You moved, but nobody filled your place.",
      punished: "They come in through the empty place.",
    },
  },
  // Positions the admin made up
  lainnya: {
    id: {
      area: "Area di sekitar tempat kamu berdiri. Tanyakan tugas khususnya ke admin.",
      defend: "Turun bantu teman dan jaga lawan yang terdekat.",
      attack: "Cari ruang kosong dan minta bola, tapi jangan jauh dari area kamu.",
      stray: "Kamu terlalu jauh dari area kamu.",
      punished: "Lawan memakai ruang yang kamu tinggalkan.",
    },
    en: {
      area: "The area around where you stand. Ask the admin for your special tasks.",
      defend: "Drop back to help and mark the nearest opponent.",
      attack: "Find space and ask for the ball, but do not go far from your area.",
      stray: "You are too far from your area.",
      punished: "They use the space you left.",
    },
  },
};

const ENDING: Record<Lang, { back: string; safe: string; futsalSafe: string }> = {
  id: {
    back: "Lari balik ke area kamu sekarang juga, walaupun capek!",
    safe: "Keluar posisi? Harus rela capek balik!",
    futsalSafe: "Kalau pindah, pastikan tempatmu ada yang isi. Keluar posisi? Harus rela capek balik!",
  },
  en: {
    back: "Run back to your area right now, even if you are tired!",
    safe: "Out of position? Then be ready to run all the way back!",
    futsalSafe: "When you move, make sure somebody fills your place. Out of position? Then be ready to run all the way back!",
  },
};

export const hasRoleText = (role: string | undefined): role is string => role !== undefined && role in ROLES;

export function guideText(role: string, scene: SceneKey, lang: Lang): string {
  if (scene === "back") return ENDING[lang].back;
  if (scene === "safe") return role === "pemain" ? ENDING[lang].futsalSafe : ENDING[lang].safe;
  return (ROLES[role] ?? ROLES.lainnya)[lang][scene];
}
