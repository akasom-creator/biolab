import { CheckCircle2 } from 'lucide-react';
import { calculateRelativeMobility } from '@/src/lib/calculations/dnaEngine';
import {
  DnaFragment,
  DnaProbe,
  DnaSample,
  ElectrophoresisConditions,
} from '@/src/types/biolab';

interface SouthernBlotVisualizerProps {
  lanes: {
    sample: DnaSample;
    fragments: DnaFragment[];
  }[];
  conditions: ElectrophoresisConditions;
  probe: DnaProbe;
  blotStep: number; // 1..6 corresponding to Southern blot workflow
}

const BLOT_STEPS = [
  { id: 1, label: '1. Alkaline Denaturation', desc: 'NaOH treatment separates dsDNA fragments into single strands (ssDNA).' },
  { id: 2, label: '2. Capillary Transfer', desc: 'Buffer draws ssDNA upward from the agarose gel onto a positively charged nylon membrane.' },
  { id: 3, label: '3. UV Immobilization', desc: 'UV crosslinking covalently binds the single-stranded DNA bands onto the membrane matrix.' },
  { id: 4, label: '4. Probe Hybridization', desc: 'Labeled complementary ssDNA probe incubates across the membrane and base-pairs to target loci.' },
  { id: 5, label: '5. Stringent Wash', desc: 'Saline-citrate wash removes excess unbound or non-specifically attached probes.' },
  { id: 6, label: '6. Autoradiograph Detection', desc: 'Only hybridized target bands emit chemiluminescent/fluorescent signal on detection film.' },
];

export function SouthernBlotVisualizer({
  lanes,
  conditions,
  probe,
  blotStep,
}: SouthernBlotVisualizerProps) {
  const currentInfo = BLOT_STEPS[Math.min(5, Math.max(0, blotStep - 1))];

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <h4 className="text-base font-semibold text-[#101B2B]">{currentInfo.label}</h4>
          <p className="text-sm text-slate-600 mt-1">{currentInfo.desc}</p>
        </div>
        <div className="text-xs font-mono text-slate-500">
          Active Probe: <span className="text-[#2563EB] font-semibold">{probe.name}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* Left: Capillary Transfer Stack Cross-Section */}
        <div className="rounded-lg border border-slate-200 bg-[#F5F8FC] p-4 flex flex-col justify-between">
          <div className="text-xs font-medium text-slate-500 mb-2">
            Capillary Blot Apparatus Cross-Section
          </div>
          <svg viewBox="0 0 380 230" className="w-full h-auto" role="img" aria-label="Southern blot transfer apparatus">
            {/* Weight */}
            <rect x="115" y="14" width="150" height="22" rx="3" fill="#334155" />
            <text x="190" y="29" textAnchor="middle" fill="#F8FAFC" fontSize="10" fontFamily="IBM Plex Mono, monospace">
              500g Glass Weight
            </text>

            {/* Absorbent paper stack */}
            <rect x="105" y="40" width="170" height="32" rx="2" fill="#E2E8F0" stroke="#94A3B8" />
            <text x="190" y="60" textAnchor="middle" fill="#475569" fontSize="10">
              Absorbent Paper Towels (Capillary Draw)
            </text>

            {/* Nylon Membrane */}
            <rect
              x="95"
              y="76"
              width="190"
              height="16"
              rx="2"
              fill={blotStep >= 2 ? '#FFFFFF' : '#F8FAFC'}
              stroke={blotStep >= 3 ? '#2563EB' : '#64748B'}
              strokeWidth={blotStep >= 3 ? '2' : '1'}
            />
            <text x="190" y="87" textAnchor="middle" fill="#101B2B" fontSize="9.5" fontWeight="600">
              Nitrocellulose / Nylon Membrane
            </text>

            {/* Agarose Gel */}
            <rect x="95" y="96" width="190" height="24" rx="2" fill="#BAE6FD" stroke="#0284C7" />
            <text x="190" y="112" textAnchor="middle" fill="#0C4A6E" fontSize="10" fontWeight="500">
              Denatured Agarose Gel ({conditions.agarosePercent.toFixed(1)}%)
            </text>

            {/* Filter paper wick & buffer reservoir */}
            <rect x="65" y="124" width="250" height="14" rx="2" fill="#CBD5E1" />
            <rect x="35" y="146" width="310" height="58" rx="4" fill="#EFF6FF" stroke="#93C5FD" />
            <rect x="42" y="160" width="296" height="38" rx="2" fill="#DBEAFE" />
            <text x="190" y="183" textAnchor="middle" fill="#1E40AF" fontSize="10.5" fontFamily="IBM Plex Mono, monospace">
              20× SSC Transfer Buffer Reservoir
            </text>

            {/* Animated upward capillary arrows during transfer */}
            {[135, 190, 245].map((x) => (
              <g key={x}>
                <line
                  x1={x}
                  y1="145"
                  x2={x}
                  y2={blotStep >= 2 ? '84' : '116'}
                  stroke="#2563EB"
                  strokeWidth="1.5"
                  strokeDasharray="3 3"
                />
                <polygon
                  points={`${x - 4},${blotStep >= 2 ? 89 : 121} ${x + 4},${blotStep >= 2 ? 89 : 121} ${x},${blotStep >= 2 ? 82 : 114}`}
                  fill="#2563EB"
                />
              </g>
            ))}
          </svg>

          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] font-mono text-slate-600">
            <span>Probe (5′→3′): {probe.sequence}</span>
            <span>·</span>
            <span>Label: {probe.labelType}</span>
          </div>
        </div>

        {/* Right: Membrane / Detection Autoradiograph View */}
        <div className="rounded-lg border border-slate-800 bg-[#0B1422] p-4 text-slate-100 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="font-semibold text-white">
              {blotStep >= 6
                ? 'Final Autoradiograph / Chemiluminescent Detection'
                : 'Nylon Membrane Surface View'}
            </span>
            <span className="font-mono text-slate-400">
              {blotStep === 4
                ? 'Incubating probe...'
                : blotStep === 5
                  ? 'Washing unbound probe'
                  : blotStep >= 6
                    ? 'Specific bands resolved'
                    : 'Waiting for probe'}
            </span>
          </div>

          <svg viewBox="0 0 380 230" className="w-full h-auto rounded bg-[#070E18] border border-slate-800">
            {lanes.map((lane, idx) => {
              const colW = 320 / Math.max(2, lanes.length);
              const cx = 30 + colW * (idx + 0.5);

              return (
                <g key={lane.sample.id}>
                  <text
                    x={cx}
                    y="18"
                    textAnchor="middle"
                    fill="#CBD5E1"
                    fontSize="10"
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    {lane.sample.label.split(' ').slice(0, 2).join(' ')}
                  </text>
                  {lane.fragments.map((frag) => {
                    const mobility = calculateRelativeMobility(frag.lengthBp, conditions);
                    const y = 34 + mobility * 170;

                    // Before step 2, fragments are not yet on membrane
                    if (blotStep < 2) return null;

                    // In steps 2-3, all transferred ssDNA bands are faintly visible on membrane
                    // In step 4, unbound probe haze + hybridized bands
                    // In steps 5-6, only probe-matched bands remain lit
                    const showFaintAll = blotStep <= 4;
                    const isHit = frag.containsProbeTarget && blotStep >= 4;

                    if (!showFaintAll && !isHit) return null;

                    return (
                      <g key={frag.id}>
                        <rect
                          x={cx - 24}
                          y={y}
                          width="48"
                          height={isHit ? 5.5 : 3}
                          rx="1.5"
                          fill={isHit ? probe.emissionColor : '#475569'}
                          opacity={isHit ? 1 : 0.35}
                        />
                        {isHit && blotStep >= 5 && (
                          <text
                            x={cx + 30}
                            y={y + 5}
                            fill={probe.emissionColor}
                            fontSize="9"
                            fontFamily="IBM Plex Mono, monospace"
                          >
                            {frag.lengthBp} bp
                          </text>
                        )}
                      </g>
                    );
                  })}
                </g>
              );
            })}

            {/* Unbound probe background dots during step 4 before wash */}
            {blotStep === 4 &&
              [42, 95, 148, 210, 268, 325].map((x, idx) => (
                <circle
                  key={x}
                  cx={x}
                  cy={55 + ((idx * 37) % 130)}
                  r="2.5"
                  fill={probe.emissionColor}
                  opacity="0.45"
                />
              ))}
          </svg>

          <div className="mt-2.5 flex items-center gap-2 text-xs text-slate-300">
            <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0" />
            <span>
              {lanes.reduce(
                (sum, l) => sum + l.fragments.filter((f) => f.containsProbeTarget).length,
                0,
              )}{' '}
              complementary target fragment(s) hybridized across selected lanes.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
