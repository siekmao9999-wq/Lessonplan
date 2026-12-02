'use client';

import React, { useId } from 'react';
import { GraphCurveSpec, VariationTableData } from '@/types/exam';
import { MathText } from '@/components/MathText';

interface ExamGraphSvgProps {
  spec: GraphCurveSpec;
}

/**
 * High-precision printable SVG mathematical plotter for Cambodian MoEYS answer keys
 * (rational functions with asymptotes, horizontal/vertical parabolas with focus & directrix,
 * ellipses, hyperbolas, and circles in an orthonormal coordinate system).
 */
export function ExamGraphSvg({ spec }: ExamGraphSvgProps) {
  const uniqueId = useId().replace(/:/g, '');
  const clipId = `exam-graph-clip-${uniqueId}`;

  const width = 360;
  const height = 280;
  const pad = 32;
  const plotW = width - pad * 2;
  const plotH = height - pad * 2;

  const h = spec.h ?? 0;
  const k = spec.k ?? 0;

  let xMin = spec.xMin ?? -6;
  let xMax = spec.xMax ?? 6;
  let yMin = spec.yMin ?? -6;
  let yMax = spec.yMax ?? 6;

  // Enforce 1:1 orthonormal aspect ratio (តម្រុយអរតូណរមេ) for conics & circles
  if (spec.type === 'parabola' || spec.type === 'circle' || spec.type === 'ellipse') {
    const spanX = xMax - xMin;
    const spanY = yMax - yMin;
    const scale = Math.min(plotW / spanX, plotH / spanY);
    const neededSpanX = plotW / scale;
    const neededSpanY = plotH / scale;
    const cx = (xMin + xMax) / 2;
    const cy = (yMin + yMax) / 2;
    xMin = cx - neededSpanX / 2;
    xMax = cx + neededSpanX / 2;
    yMin = cy - neededSpanY / 2;
    yMax = cy + neededSpanY / 2;
  }

  const toX = (x: number) => pad + ((x - xMin) / (xMax - xMin)) * plotW;
  const toY = (y: number) => height - pad - ((y - yMin) / (yMax - yMin)) * plotH;

  const originX = toX(0);
  const originY = toY(0);
  const clampedOriginX = Math.max(pad, Math.min(width - pad, originX));
  const clampedOriginY = Math.max(pad, Math.min(height - pad, originY));

  // Build integer grid lines
  const xTicks: number[] = [];
  for (let x = Math.ceil(xMin); x <= Math.floor(xMax); x++) {
    if (x !== 0) xTicks.push(x);
  }
  const yTicks: number[] = [];
  for (let y = Math.ceil(yMin); y <= Math.floor(yMax); y++) {
    if (y !== 0) yTicks.push(y);
  }
  const xLabelStep = xTicks.length > 10 ? 2 : 1;
  const yLabelStep = yTicks.length > 10 ? 2 : 1;

  // Build paths depending on curve type
  const curvePaths: string[] = [];

  if (spec.type === 'rational') {
    const a = spec.a ?? 1;
    const b = spec.b ?? 0;
    const c = spec.c ?? 0;
    const p = spec.p ?? 0;

    const buildBranch = (start: number, end: number) => {
      const steps = 160;
      const pts: string[] = [];
      for (let i = 0; i <= steps; i++) {
        const x = start + ((end - start) * i) / steps;
        if (Math.abs(x - p) < 0.08) continue;
        const y = (a * x * x + b * x + c) / (x - p);
        if (y >= yMin - 1 && y <= yMax + 1) {
          pts.push(`${pts.length === 0 ? 'M' : 'L'} ${toX(x).toFixed(1)} ${toY(y).toFixed(1)}`);
        }
      }
      if (pts.length > 1) curvePaths.push(pts.join(' '));
    };

    buildBranch(xMin, p - 0.08);
    buildBranch(p + 0.08, xMax);
  } else if (spec.type === 'hyperbola') {
    const rx = spec.rx ?? 3;
    const ry = spec.ry ?? 5;
    const vertical = spec.verticalAxis ?? true;

    if (vertical) {
      for (const sign of [1, -1]) {
        const pts: string[] = [];
        for (let i = 0; i <= 140; i++) {
          const x = xMin + ((xMax - xMin) * i) / 140;
          const y = k + sign * ry * Math.sqrt(1 + ((x - h) * (x - h)) / (rx * rx));
          if (y >= yMin - 0.5 && y <= yMax + 0.5) {
            pts.push(`${pts.length === 0 ? 'M' : 'L'} ${toX(x).toFixed(1)} ${toY(y).toFixed(1)}`);
          }
        }
        if (pts.length > 1) curvePaths.push(pts.join(' '));
      }
    } else {
      for (const sign of [1, -1]) {
        const pts: string[] = [];
        for (let i = 0; i <= 140; i++) {
          const y = yMin + ((yMax - yMin) * i) / 140;
          const x = h + sign * rx * Math.sqrt(1 + ((y - k) * (y - k)) / (ry * ry));
          if (x >= xMin - 0.5 && x <= xMax + 0.5) {
            pts.push(`${pts.length === 0 ? 'M' : 'L'} ${toX(x).toFixed(1)} ${toY(y).toFixed(1)}`);
          }
        }
        if (pts.length > 1) curvePaths.push(pts.join(' '));
      }
    }
  } else if (spec.type === 'parabola') {
    const pts: string[] = [];
    if (spec.parabolaAxis === 'horizontal' && spec.p !== undefined && Math.abs(spec.p) > 1e-6) {
      // (y - k)^2 = 4p(x - h)
      for (let i = 0; i <= 180; i++) {
        const y = yMin + ((yMax - yMin) * i) / 180;
        const x = h + ((y - k) * (y - k)) / (4 * spec.p);
        if (x >= xMin - 1 && x <= xMax + 1) {
          pts.push(`${pts.length === 0 ? 'M' : 'L'} ${toX(x).toFixed(1)} ${toY(y).toFixed(1)}`);
        }
      }
    } else if (spec.p !== undefined && Math.abs(spec.p) > 1e-6 && spec.a === undefined) {
      // (x - h)^2 = 4p(y - k)
      for (let i = 0; i <= 180; i++) {
        const x = xMin + ((xMax - xMin) * i) / 180;
        const y = k + ((x - h) * (x - h)) / (4 * spec.p);
        if (y >= yMin - 1 && y <= yMax + 1) {
          pts.push(`${pts.length === 0 ? 'M' : 'L'} ${toX(x).toFixed(1)} ${toY(y).toFixed(1)}`);
        }
      }
    } else {
      const a = spec.a ?? 1;
      const b = spec.b ?? 0;
      const c = spec.c ?? 0;
      for (let i = 0; i <= 160; i++) {
        const x = xMin + ((xMax - xMin) * i) / 160;
        const y = a * x * x + b * x + c;
        if (y >= yMin - 1 && y <= yMax + 1) {
          pts.push(`${pts.length === 0 ? 'M' : 'L'} ${toX(x).toFixed(1)} ${toY(y).toFixed(1)}`);
        }
      }
    }
    if (pts.length > 1) curvePaths.push(pts.join(' '));
  }

  return (
    <div className="inline-flex flex-col items-center bg-white border border-slate-300 rounded-lg p-3 my-2 break-inside-avoid">
      <div className="text-[11.5px] font-bold text-slate-800 mb-1.5">{spec.title}</div>
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        className="overflow-visible select-none"
        style={{ fontFamily: "'Times New Roman', 'STIX Two Text', Georgia, serif" }}
      >
        <defs>
          <clipPath id={clipId}>
            <rect x={pad} y={pad} width={plotW} height={plotH} />
          </clipPath>
        </defs>

        {/* Light coordinate grid */}
        {xTicks.map((x) => (
          <line
            key={`gx-${x}`}
            x1={toX(x)}
            y1={pad}
            x2={toX(x)}
            y2={height - pad}
            stroke="#e2e8f0"
            strokeWidth={0.75}
          />
        ))}
        {yTicks.map((y) => (
          <line
            key={`gy-${y}`}
            x1={pad}
            y1={toY(y)}
            x2={width - pad}
            y2={toY(y)}
            stroke="#e2e8f0"
            strokeWidth={0.75}
          />
        ))}

        {/* Coordinate axes */}
        <line x1={pad} y1={clampedOriginY} x2={width - pad + 10} y2={clampedOriginY} stroke="#0f172a" strokeWidth={1.3} />
        <polygon
          points={`${width - pad + 13},${clampedOriginY} ${width - pad + 6},${clampedOriginY - 3.5} ${width - pad + 6},${clampedOriginY + 3.5}`}
          fill="#0f172a"
        />
        <text x={width - pad + 16} y={clampedOriginY + 4} fontSize={12} fontStyle="italic" fontWeight={600} fill="#0f172a">
          x
        </text>

        <line x1={clampedOriginX} y1={height - pad} x2={clampedOriginX} y2={pad - 10} stroke="#0f172a" strokeWidth={1.3} />
        <polygon
          points={`${clampedOriginX},${pad - 13} ${clampedOriginX - 3.5},${pad - 6} ${clampedOriginX + 3.5},${pad - 6}`}
          fill="#0f172a"
        />
        <text x={clampedOriginX + 7} y={pad - 5} fontSize={12} fontStyle="italic" fontWeight={600} fill="#0f172a">
          y
        </text>

        <text x={clampedOriginX - 11} y={clampedOriginY + 13} fontSize={10.5} fontStyle="italic" fill="#334155">
          O
        </text>

        {/* Axis tick marks & labels */}
        {xTicks
          .filter((x) => Math.abs(x) % xLabelStep === 0)
          .map((x) => (
            <g key={`tx-${x}`}>
              <line x1={toX(x)} y1={clampedOriginY - 2.5} x2={toX(x)} y2={clampedOriginY + 2.5} stroke="#334155" strokeWidth={0.9} />
              <text x={toX(x)} y={clampedOriginY + 13} textAnchor="middle" fontSize={9} fill="#475569">
                {x}
              </text>
            </g>
          ))}
        {yTicks
          .filter((y) => Math.abs(y) % yLabelStep === 0)
          .map((y) => (
            <g key={`ty-${y}`}>
              <line x1={clampedOriginX - 2.5} y1={toY(y)} x2={clampedOriginX + 2.5} y2={toY(y)} stroke="#334155" strokeWidth={0.9} />
              <text x={clampedOriginX - 6} y={toY(y) + 3} textAnchor="end" fontSize={9} fill="#475569">
                {y}
              </text>
            </g>
          ))}

        {/* Clipped curves, directrix, asymptotes & points */}
        <g clipPath={`url(#${clipId})`}>
          {/* Parabola Directrix */}
          {spec.directrix && spec.directrix.axis === 'x' && (
            <>
              <line
                x1={toX(spec.directrix.value)}
                y1={pad}
                x2={toX(spec.directrix.value)}
                y2={height - pad}
                stroke="#dc2626"
                strokeWidth={1.3}
                strokeDasharray="5 3"
              />
              <text
                x={toX(spec.directrix.value) + 4}
                y={pad + 14}
                fontSize={10.5}
                fontWeight={700}
                fontStyle="italic"
                fill="#dc2626"
              >
                {spec.directrix.label}
              </text>
            </>
          )}
          {spec.directrix && spec.directrix.axis === 'y' && (
            <>
              <line
                x1={pad}
                y1={toY(spec.directrix.value)}
                x2={width - pad}
                y2={toY(spec.directrix.value)}
                stroke="#dc2626"
                strokeWidth={1.3}
                strokeDasharray="5 3"
              />
              <text
                x={width - pad - 54}
                y={toY(spec.directrix.value) - 5}
                fontSize={10.5}
                fontWeight={700}
                fontStyle="italic"
                fill="#dc2626"
              >
                {spec.directrix.label}
              </text>
            </>
          )}

          {/* Dashed helper projection lines to axes */}
          {spec.helperGuides?.map((pt, idx) => (
            <g key={`hg-${idx}`}>
              <line
                x1={toX(pt.x)}
                y1={toY(pt.y)}
                x2={toX(pt.x)}
                y2={clampedOriginY}
                stroke="#64748b"
                strokeWidth={0.95}
                strokeDasharray="3 3"
              />
              <line
                x1={toX(pt.x)}
                y1={toY(pt.y)}
                x2={clampedOriginX}
                y2={toY(pt.y)}
                stroke="#64748b"
                strokeWidth={0.95}
                strokeDasharray="3 3"
              />
            </g>
          ))}

          {/* Rational asymptotes */}
          {spec.type === 'rational' && spec.p !== undefined && (
            <line
              x1={toX(spec.p)}
              y1={pad}
              x2={toX(spec.p)}
              y2={height - pad}
              stroke="#dc2626"
              strokeWidth={1.15}
              strokeDasharray="4 3"
            />
          )}
          {spec.type === 'rational' && spec.obliqueM !== undefined && (
            <line
              x1={toX(xMin)}
              y1={toY((spec.obliqueM ?? 1) * xMin + (spec.obliqueK ?? 0))}
              x2={toX(xMax)}
              y2={toY((spec.obliqueM ?? 1) * xMax + (spec.obliqueK ?? 0))}
              stroke="#dc2626"
              strokeWidth={1.15}
              strokeDasharray="4 3"
            />
          )}

          {/* Hyperbola asymptotes & helper box */}
          {spec.type === 'hyperbola' && spec.rx && spec.ry && (
            <>
              <rect
                x={toX(h - spec.rx)}
                y={toY(k + spec.ry)}
                width={toX(h + spec.rx) - toX(h - spec.rx)}
                height={toY(k - spec.ry) - toY(k + spec.ry)}
                fill="none"
                stroke="#94a3b8"
                strokeWidth={0.9}
                strokeDasharray="3 3"
              />
              <line
                x1={toX(xMin)}
                y1={toY(k + (spec.ry / spec.rx) * (xMin - h))}
                x2={toX(xMax)}
                y2={toY(k + (spec.ry / spec.rx) * (xMax - h))}
                stroke="#dc2626"
                strokeWidth={1.1}
                strokeDasharray="4 3"
              />
              <line
                x1={toX(xMin)}
                y1={toY(k - (spec.ry / spec.rx) * (xMin - h))}
                x2={toX(xMax)}
                y2={toY(k - (spec.ry / spec.rx) * (xMax - h))}
                stroke="#dc2626"
                strokeWidth={1.1}
                strokeDasharray="4 3"
              />
            </>
          )}

          {/* Ellipse or Circle */}
          {(spec.type === 'ellipse' || spec.type === 'circle') && spec.rx && spec.ry && (
            <ellipse
              cx={toX(h)}
              cy={toY(k)}
              rx={Math.abs(toX(h + spec.rx) - toX(h))}
              ry={Math.abs(toY(k + spec.ry) - toY(k))}
              fill="none"
              stroke="#0369a1"
              strokeWidth={2.2}
            />
          )}

          {/* Plotted path curves */}
          {curvePaths.map((d, idx) => (
            <path key={idx} d={d} fill="none" stroke="#0369a1" strokeWidth={2.3} strokeLinecap="round" strokeLinejoin="round" />
          ))}

          {/* Key labeled points */}
          {spec.keyPoints?.map((pt, idx) => {
            const fill = pt.color || '#0f172a';
            const px = toX(pt.x);
            const py = toY(pt.y);
            const isLeft = pt.x < h;
            const isBelow = pt.y < k;
            const labelDx = isLeft ? -6 : 6;
            const anchor = isLeft ? 'end' : 'start';
            const labelDy = isBelow ? 13 : -7;
            return (
              <g key={idx}>
                <circle cx={px} cy={py} r={3.4} fill={fill} stroke="#ffffff" strokeWidth={1} />
                <text
                  x={px + labelDx}
                  y={py + labelDy}
                  textAnchor={anchor}
                  fontSize={9.5}
                  fontWeight={700}
                  fill={fill}
                >
                  {pt.label}
                </text>
              </g>
            );
          })}
        </g>
      </svg>
    </div>
  );
}

/**
 * Official Cambodian MoEYS Variation Table (តារាងអថេរភាព) & Helper Table (តារាងជំនួយ)
 */
export function VariationTableBox({ data }: { data: VariationTableData }) {
  return (
    <div className="my-3 space-y-2.5">
      <div>
        <div className="text-xs font-bold text-slate-800 mb-1">តារាងអថេរភាព៖</div>
        <div className="overflow-x-auto">
          <table className="border-collapse border border-slate-800 text-xs text-slate-900 bg-white min-w-[340px]">
            <tbody>
              {/* Row 1: x */}
              <tr>
                <td className="border border-slate-800 px-3 py-1.5 font-semibold text-center bg-slate-50 w-16">
                  <MathText text="$x$" />
                </td>
                <td className="border border-slate-800 px-3 py-1.5" colSpan={Math.max(1, data.derivativeSigns.length)}>
                  <div className="flex items-center justify-between gap-4">
                    {data.xValues.map((v, i) => (
                      <span key={i} className="font-medium">
                        <MathText text={v} />
                      </span>
                    ))}
                  </div>
                </td>
              </tr>

              {/* Row 2: f'(x) */}
              <tr>
                <td className="border border-slate-800 px-3 py-1.5 font-semibold text-center bg-slate-50">
                  <MathText text="$f'(x)$" />
                </td>
                {data.derivativeSigns.map((sig, i) => (
                  <td key={i} className="border border-slate-800 px-3 py-1.5 text-center font-semibold">
                    {sig === '||' ? (
                      <span className="inline-block border-l-2 border-r-2 border-slate-900 w-1.5 h-4 align-middle" />
                    ) : (
                      <MathText text={`$${sig}$`} />
                    )}
                  </td>
                ))}
              </tr>

              {/* Row 3: f(x) */}
              <tr>
                <td className="border border-slate-800 px-3 py-4 font-semibold text-center bg-slate-50">
                  <MathText text="$f(x)$" />
                </td>
                <td className="border border-slate-800 px-3 py-3" colSpan={Math.max(1, data.derivativeSigns.length)}>
                  <div className="flex items-center justify-between gap-2 min-h-[44px]">
                    {data.fxEntries.map((entry, idx) => (
                      <React.Fragment key={idx}>
                        <div
                          className={`text-center font-medium ${
                            entry.position === 'top'
                              ? 'self-start'
                              : entry.position === 'bottom'
                              ? 'self-end'
                              : 'self-center'
                          }`}
                        >
                          {entry.position === 'doublebar' ? (
                            <span className="inline-flex items-center gap-1 text-[11px]">
                              <MathText text={entry.text.split('||')[0]?.trim() || ''} />
                              <span className="inline-block border-l-2 border-r-2 border-slate-900 w-1.5 h-8" />
                              <MathText text={entry.text.split('||')[1]?.trim() || ''} />
                            </span>
                          ) : (
                            <MathText text={entry.text} />
                          )}
                        </div>
                        {entry.arrowAfter === 'up' && (
                          <span className="text-sky-700 font-bold text-base leading-none select-none">↗</span>
                        )}
                        {entry.arrowAfter === 'down' && (
                          <span className="text-rose-700 font-bold text-base leading-none select-none">↘</span>
                        )}
                      </React.Fragment>
                    ))}
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {data.helperTable && (
        <div>
          <div className="text-xs font-bold text-slate-800 mb-1">តារាងជំនួយ៖</div>
          <table className="border-collapse border border-slate-800 text-xs text-slate-900 bg-white">
            <tbody>
              <tr>
                <td className="border border-slate-800 px-3 py-1 font-semibold bg-slate-50 text-center">
                  <MathText text="$x$" />
                </td>
                {data.helperTable.x.map((xv, i) => (
                  <td key={i} className="border border-slate-800 px-3 py-1 text-center">
                    <MathText text={xv} />
                  </td>
                ))}
              </tr>
              <tr>
                <td className="border border-slate-800 px-3 py-1 font-semibold bg-slate-50 text-center">
                  <MathText text="$y = f(x)$" />
                </td>
                {data.helperTable.y.map((yv, i) => (
                  <td key={i} className="border border-slate-800 px-3 py-1 text-center">
                    <MathText text={yv} />
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
