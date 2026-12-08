import { useState } from 'react';
import {
  DNA_LADDER_BP,
  calculateRelativeMobility,
} from '@/src/lib/calculations/dnaEngine';
import {
  DnaFragment,
  DnaSample,
  ElectrophoresisConditions,
} from '@/src/types/biolab';

interface AgaroseGelCanvasProps {
  lanes: {
    sample: DnaSample;
    fragments: DnaFragment[];
  }[];
  conditions: ElectrophoresisConditions;
  progressFraction: number; // 0 to 1 animated run progress
  highlightProbeMatches?: boolean;
  probeColor?: string;
}

export function AgaroseGelCanvas({
  lanes,
  conditions,
  progressFraction,
  highlightProbeMatches = false,
  probeColor = '#06B6D4',
}: AgaroseGelCanvasProps) {
  const [hoveredBand, setHoveredBand] = useState<{
    laneLabel: string;
    lengthBp: number;
    mobilityMm: number;
    matched: boolean;
  } | null>(null);

  const gelWidth = 620;
  const gelHeight = 360;
  const wellTopY = 44;
  const maxMigrationPx = 272;
  const gelLengthMm = 80; // Standard 80 mm mini-gel tray

  const totalColumns = lanes.length + 1; // Ladder + Sample lanes
  const laneSpacing = (gelWidth - 110) / Math.max(2, totalColumns);
  const startX = 95;

  const effectiveConditions: ElectrophoresisConditions = {
    ...conditions,
    runMinutes: conditions.runMinutes * progressFraction,
  };

  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-slate-800 bg-[#0B1422] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3 text-xs text-slate-300">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-white">
              UV Transilluminator Chamber ({conditions.agarosePercent.toFixed(1)}% Agarose · {conditions.voltage} V)
            </span>
          </div>
          <div className="font-mono text-slate-400 tabular-nums">
            Elapsed: {(conditions.runMinutes * progressFraction).toFixed(0)} / {conditions.runMinutes} min
          </div>
        </div>

        <svg
          viewBox={`0 0 ${gelWidth} ${gelHeight}`}
          className="w-full h-auto rounded-lg bg-[#080F1A] border border-slate-800"
          role="img"
          aria-label="Agarose gel electrophoresis migration lanes"
        >
          {/* Cathode (-) at top, Anode (+) at bottom */}
          <line x1="20" y1="16" x2={gelWidth - 20} y2="16" stroke="#475569" strokeWidth="2" />
          <text x="24" y="13" fill="#94A3B8" fontSize="10" fontFamily="IBM Plex Mono, monospace">
            (-) Cathode · Sample Wells
          </text>

          <line
            x1="20"
            y1={gelHeight - 16}
            x2={gelWidth - 20}
            y2={gelHeight - 16}
            stroke="#DC2626"
            strokeWidth="2"
          />
          <text
            x="24"
            y={gelHeight - 22}
            fill="#FCA5A5"
            fontSize="10"
            fontFamily="IBM Plex Mono, monospace"
          >
            (+) Anode · DNA migrates downward
          </text>

          {/* Vertical millimeter ruler */}
          {[0, 20, 40, 60, 80].map((mm) => {
            const y = wellTopY + 12 + (mm / gelLengthMm) * maxMigrationPx;
            return (
              <g key={mm}>
                <line x1="48" y1={y} x2="56" y2={y} stroke="#475569" strokeWidth="1" />
                <text
                  x="44"
                  y={y + 3}
                  textAnchor="end"
                  fill="#64748B"
                  fontSize="9"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  {mm}mm
                </text>
              </g>
            );
          })}

          {/* Gel Slab Background */}
          <rect
            x="64"
            y="26"
            width={gelWidth - 88}
            height={gelHeight - 54}
            rx="6"
            fill="#0F1C2E"
            stroke="#1E293B"
            strokeWidth="1.5"
          />

          {/* Lane 0: DNA Ladder */}
          <g>
            <text
              x={startX + laneSpacing * 0.5}
              y="40"
              textAnchor="middle"
              fill="#CBD5E1"
              fontSize="10"
              fontWeight="600"
              fontFamily="IBM Plex Mono, monospace"
            >
              Ladder
            </text>
            <rect
              x={startX + laneSpacing * 0.5 - 20}
              y={wellTopY + 4}
              width="40"
              height="8"
              rx="1.5"
              fill="#020617"
              stroke="#334155"
            />
            {DNA_LADDER_BP.map((bp) => {
              const mobility = calculateRelativeMobility(bp, effectiveConditions);
              const y = wellTopY + 14 + mobility * maxMigrationPx;
              const isReferenceThick = bp === 3000 || bp === 1000;
              return (
                <g
                  key={bp}
                  className="cursor-pointer"
                  onMouseEnter={() =>
                    setHoveredBand({
                      laneLabel: 'DNA Ladder Standard',
                      lengthBp: bp,
                      mobilityMm: Number((mobility * gelLengthMm).toFixed(1)),
                      matched: false,
                    })
                  }
                  onMouseLeave={() => setHoveredBand(null)}
                >
                  <rect
                    x={startX + laneSpacing * 0.5 - 18}
                    y={y}
                    width="36"
                    height={isReferenceThick ? 4.5 : 3}
                    rx="1"
                    fill="#94A3B8"
                    opacity={progressFraction > 0.02 ? 0.9 : 0.25}
                  />
                  {progressFraction > 0.15 && (
                    <text
                      x={startX + laneSpacing * 0.5 - 24}
                      y={y + 3.5}
                      textAnchor="end"
                      fill="#94A3B8"
                      fontSize="8.5"
                      fontFamily="IBM Plex Mono, monospace"
                    >
                      {bp}
                    </text>
                  )}
                </g>
              );
            })}
          </g>

          {/* Sample Lanes */}
          {lanes.map((lane, laneIdx) => {
            const centerX = startX + laneSpacing * (laneIdx + 1.5);
            const shortName = lane.sample.label.split(' ')[0] + ' ' + lane.sample.label.split(' ')[1];
            return (
              <g key={lane.sample.id}>
                <text
                  x={centerX}
                  y="40"
                  textAnchor="middle"
                  fill="#E2E8F0"
                  fontSize="10"
                  fontWeight="600"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  {shortName}
                </text>
                {/* Sample loading well */}
                <rect
                  x={centerX - 20}
                  y={wellTopY + 4}
                  width="40"
                  height="8"
                  rx="1.5"
                  fill="#020617"
                  stroke="#334155"
                />

                {/* Migrating DNA fragments */}
                {lane.fragments.map((frag) => {
                  const mobility = calculateRelativeMobility(
                    frag.lengthBp,
                    effectiveConditions,
                  );
                  const y = wellTopY + 14 + mobility * maxMigrationPx;
                  const thickness = Math.max(3, Math.min(6.5, 2.5 + frag.lengthBp / 1400));
                  const isProbeHit = highlightProbeMatches && frag.containsProbeTarget;
                  const fillColor = isProbeHit ? probeColor : '#38BDF8';

                  return (
                    <g
                      key={frag.id}
                      className="cursor-pointer"
                      onMouseEnter={() =>
                        setHoveredBand({
                          laneLabel: lane.sample.label,
                          lengthBp: frag.lengthBp,
                          mobilityMm: Number((mobility * gelLengthMm).toFixed(1)),
                          matched: frag.containsProbeTarget,
                        })
                      }
                      onMouseLeave={() => setHoveredBand(null)}
                    >
                      <rect
                        x={centerX - 19}
                        y={y}
                        width="38"
                        height={thickness}
                        rx="1.5"
                        fill={fillColor}
                        opacity={progressFraction > 0.02 ? (isProbeHit ? 1 : 0.85) : 0.2}
                      />
                      {progressFraction > 0.25 && (
                        <text
                          x={centerX + 23}
                          y={y + thickness * 0.85}
                          fill={isProbeHit ? probeColor : '#64748B'}
                          fontSize="8.5"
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
        </svg>

        <div className="mt-2.5 flex min-h-[24px] items-center justify-between text-xs text-slate-400">
          {hoveredBand ? (
            <div className="font-mono text-cyan-300 tabular-nums">
              {hoveredBand.laneLabel} · Fragment: {hoveredBand.lengthBp} bp · Distance: {hoveredBand.mobilityMm} mm
              {hoveredBand.matched ? ' · Probe complementary match' : ''}
            </div>
          ) : (
            <span>Hover any DNA band to inspect fragment size (bp) and migration distance (mm).</span>
          )}
        </div>
      </div>
    </div>
  );
}
