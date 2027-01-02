import { useEffect, useRef, useState } from "react";
import { advance } from "@/lib/tactic-433";

/** The clock of a film of `total` pictures: it plays by itself, but not while scrolled out of sight. */
export function useFilm(total: number, speed = 1) {
  const [frame, setFrame] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [visible, setVisible] = useState(false);
  const [fps, setFps] = useState(0);
  const clock = useRef({ frame: 0, rest: 0 });
  const board = useRef<SVGSVGElement>(null);
  const running = playing && visible;
  // The clock goes on past the end, where the last picture stays for a moment
  const now = Math.min(frame, total);

  function seek(to: number) {
    clock.current = { frame: Math.max(0, Math.min(total, to)), rest: 0 };
    setFrame(clock.current.frame);
  }

  useEffect(() => {
    if (!running) return;
    let before = 0;
    let since = 0;
    let drawn = 0;
    let request = requestAnimationFrame(function tick(time) {
      if (before) {
        const last = clock.current.frame;
        clock.current = advance(clock.current, time - before, speed, total);
        if (clock.current.frame !== last) { drawn++; setFrame(clock.current.frame); }
        if (time - since >= 1000) { setFps(Math.round((drawn * 1000) / (time - since))); since = time; drawn = 0; }
      } else since = time;
      before = time;
      request = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(request);
  }, [running, speed, total]);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.4 });
    if (board.current) observer.observe(board.current);
    return () => observer.disconnect();
  }, []);

  return {
    board, now, fps, playing, running, setPlaying,
    /** The picture number, also while the end is held. */
    frame,
    seek,
    pauseAt: (to: number) => { setPlaying(false); seek(to); },
    /** From the first picture, playing. */
    restart: () => { clock.current = { frame: 0, rest: 0 }; setFrame(0); setPlaying(true); },
  };
}
