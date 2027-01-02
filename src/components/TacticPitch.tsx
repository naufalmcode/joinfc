import type { Spot } from "@/lib/tactic-433";

// The pitch is 105 by 68 m, so 100 wide and 154.4 high, our goal at the bottom
export const H = (105 / 68) * 100;
export const px = ([x, y]: Spot): [number, number] => [y, H - (x * H) / 100];
export const VIEW = `-3 -10 106 ${H + 20}`;

/** Grass, lines and both nets; a net with a ball in it shakes. For inside an svg. */
export default function TacticPitch({ theirs = 0, ours = 0 }: { theirs?: number; ours?: number }) {
  return (
    <g>
      <rect x={-3} y={-10} width={106} height={H + 20} fill="#14532d" />
      {Array.from({ length: 10 }, (_, i) => <rect key={i} x={0} y={(i * H) / 10} width={100} height={H / 10} fill={i % 2 ? "#15803d" : "#167f3e"} />)}
      <g fill="none" stroke="#fff" strokeOpacity={0.55} strokeWidth={0.6}>
        <rect x={0} y={0} width={100} height={H} />
        <path d={`M0 ${H / 2}H100M21 0V${0.155 * H}H79V0M21 ${H}V${0.845 * H}H79V${H}`} />
        <circle cx={50} cy={H / 2} r={13.5} />
        {[-7, H].map((top, i) => (
          <g key={top} transform={`translate(${i === 0 ? theirs : ours} ${top})`} strokeOpacity={0.9}>
            <rect x={42.5} y={0} width={15} height={7} />
            <path d="M45 0V7M47.5 0V7M50 0V7M52.5 0V7M55 0V7M42.5 2.3H57.5M42.5 4.6H57.5" strokeWidth={0.3} />
          </g>
        ))}
      </g>
    </g>
  );
}
