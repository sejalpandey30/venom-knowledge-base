import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { geoNaturalEarth1, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import worldData from 'world-atlas/countries-110m.json';
import { Minus, Plus, RotateCcw } from 'lucide-react';
import { Icon } from '@astryxdesign/core/Icon';
import type { CompiledSpecies, Region } from '@/schemas';

interface WorldMapProps {
  species: CompiledSpecies[];
  regions: Region[];
  highlightRegionLabels?: string[];
  compact?: boolean;
  onSelectRegion?: (label: string) => void;
}

type MapMode = 'density' | 'gaps';

interface CountryBucket {
  ids: Set<string>;
  gapIds: Set<string>;
  partialIds: Set<string>;
  coveredIds: Set<string>;
  names: Set<string>;
}

interface RegionSummary {
  region: Region;
  count: number;
  gapCount: number;
}

interface HoverInfo {
  name: string;
  count: number;
  gapCount: number;
  partialCount: number;
  names: string[];
}

interface ViewState {
  k: number;
  x: number;
  y: number;
}

const MAX_ZOOM = 5;

const DENSITY_LEGEND = [
  { label: '1', color: 'var(--atlas-density-1)' },
  { label: '2', color: 'var(--atlas-density-2)' },
  { label: '3–4', color: 'var(--atlas-density-3)' },
  { label: '5+', color: 'var(--atlas-density-4)' },
];

const GAP_LEGEND = [
  { label: 'No effective AV', color: 'var(--atlas-gap-severe)' },
  { label: 'Partial only', color: 'var(--atlas-gap-partial)' },
  { label: 'Covered', color: 'var(--atlas-gap-covered)' },
  { label: 'No data', color: 'var(--color-background-muted)' },
];

const EMPTY_VIEW: ViewState = { k: 1, x: 0, y: 0 };

function clampPan(value: number, zoom: number, size: number) {
  const limit = ((zoom - 1) * size) / 2;
  return Math.min(Math.max(value, -limit), limit);
}

function zoomAround(
  previous: ViewState,
  requestedZoom: number,
  viewX: number,
  viewY: number,
  width: number,
  height: number
): ViewState {
  const k = Math.min(MAX_ZOOM, Math.max(1, requestedZoom));
  const cx = width / 2;
  const cy = height / 2;
  const ratio = k / previous.k;
  return {
    k,
    x: clampPan(viewX - cx - ratio * (viewX - cx - previous.x), k, width),
    y: clampPan(viewY - cy - ratio * (viewY - cy - previous.y), k, height),
  };
}

export function WorldMap({
  species,
  regions,
  highlightRegionLabels,
  compact = false,
  onSelectRegion,
}: WorldMapProps) {
  const width = 860;
  const height = compact ? 320 : 400;
  const showAnalytics = !highlightRegionLabels;

  const canvasRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const tipRef = useRef<HTMLDivElement | null>(null);
  const pointerRef = useRef({ x: 0, y: 0 });
  const draggedRef = useRef(false);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    panX: number;
    panY: number;
    rectWidth: number;
    rectHeight: number;
  } | null>(null);

  const [mode, setMode] = useState<MapMode>('density');
  const [view, setView] = useState<ViewState>(EMPTY_VIEW);
  const [dragging, setDragging] = useState(false);
  const [hover, setHover] = useState<HoverInfo | null>(null);
  const viewRef = useRef(view);

  useEffect(() => {
    viewRef.current = view;
  }, [view]);

  const { countries, pathGen, statsByIso, regionMarkers, regionSummaries } = useMemo(() => {
    const topo = worldData as unknown as Topology<{ countries: GeometryCollection }>;
    const geo = feature(topo, topo.objects.countries);
    const projection = geoNaturalEarth1().fitSize([width - 16, height - 16], geo);
    projection.translate([width / 2, height / 2 + 8]);
    const pathGenerator = geoPath(projection);

    const regionMap = new Map(regions.map((r) => [r.label.toLowerCase(), r]));
    const relevantRegions =
      highlightRegionLabels ?? Array.from(new Set(species.flatMap((s) => s.regions)));

    const buckets = new Map<string, CountryBucket>();
    const markerMap = new Map<string, { region: Region; count: number; names: string[] }>();
    const summaries: RegionSummary[] = [];

    for (const label of relevantRegions) {
      const reg = regionMap.get(label.toLowerCase());
      if (!reg) continue;
      const matchingSpecies = species.filter((s) => s.regions.includes(label));
      if (!matchingSpecies.length && !highlightRegionLabels) continue;

      summaries.push({
        region: reg,
        count: matchingSpecies.length,
        gapCount: matchingSpecies.filter(
          (s) => s.antivenom.hasEffectiveAntivenom === 'no'
        ).length,
      });

      for (const code of reg.isoNumericCodes) {
        const key = code.padStart(3, '0');
        const bucket =
          buckets.get(key) ??
          ({
            ids: new Set<string>(),
            gapIds: new Set<string>(),
            partialIds: new Set<string>(),
            coveredIds: new Set<string>(),
            names: new Set<string>(),
          } satisfies CountryBucket);
        for (const entry of matchingSpecies) {
          bucket.ids.add(entry.id);
          bucket.names.add(entry.scientificName);
          if (entry.antivenom.hasEffectiveAntivenom === 'no') bucket.gapIds.add(entry.id);
          else if (entry.antivenom.hasEffectiveAntivenom === 'partial') bucket.partialIds.add(entry.id);
          else if (entry.antivenom.hasEffectiveAntivenom === 'yes') bucket.coveredIds.add(entry.id);
        }
        buckets.set(key, bucket);
      }

      if (reg.centroid && !markerMap.has(reg.id)) {
        markerMap.set(reg.id, {
          region: reg,
          count: highlightRegionLabels ? 1 : matchingSpecies.length,
          names: matchingSpecies.map((s) => s.scientificName),
        });
      }
    }

    const projectedMarkers = Array.from(markerMap.values())
      .map((m) => {
        const coords = m.region.centroid ? projection(m.region.centroid) : null;
        return coords ? { ...m, x: coords[0], y: coords[1] } : null;
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));

    return {
      countries: geo.features,
      pathGen: pathGenerator,
      statsByIso: buckets,
      regionMarkers: projectedMarkers,
      regionSummaries: summaries,
    };
  }, [species, regions, highlightRegionLabels, width, height]);

  const getFill = (stats: CountryBucket | undefined) => {
    if (!stats || stats.ids.size === 0) return 'var(--color-background-muted)';
    if (highlightRegionLabels) return 'var(--color-accent)';
    if (mode === 'gaps') {
      if (stats.gapIds.size > 0) return 'var(--atlas-gap-severe)';
      if (stats.partialIds.size > 0) return 'var(--atlas-gap-partial)';
      if (stats.coveredIds.size > 0) return 'var(--atlas-gap-covered)';
      return 'var(--color-border-emphasized)';
    }
    const count = stats.ids.size;
    if (count >= 5) return 'var(--atlas-density-4)';
    if (count >= 3) return 'var(--atlas-density-3)';
    if (count >= 2) return 'var(--atlas-density-2)';
    return 'var(--atlas-density-1)';
  };

  const moveTip = useCallback((x: number, y: number) => {
    const tip = tipRef.current;
    const canvas = canvasRef.current;
    if (!tip || !canvas) return;
    const rect = canvas.getBoundingClientRect();
    const tipWidth = tip.offsetWidth;
    const tipHeight = tip.offsetHeight;
    let left = x + 16;
    if (left + tipWidth > rect.width - 8) left = x - tipWidth - 16;
    left = Math.max(8, left);
    let top = y + 16;
    if (top + tipHeight > rect.height - 8) top = y - tipHeight - 16;
    top = Math.max(8, top);
    tip.style.transform = `translate(${left}px, ${top}px)`;
  }, []);

  useLayoutEffect(() => {
    if (!hover) return;
    moveTip(pointerRef.current.x, pointerRef.current.y);
  }, [hover, moveTip]);

  const trackPointer = (event: ReactPointerEvent<SVGPathElement>) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    pointerRef.current = { x: event.clientX - rect.left, y: event.clientY - rect.top };
  };

  const handleCountryEnter = (
    event: ReactPointerEvent<SVGPathElement>,
    name: string,
    stats: CountryBucket | undefined
  ) => {
    if (dragRef.current) return;
    trackPointer(event);
    if (!stats || stats.ids.size === 0) {
      setHover(null);
      return;
    }
    setHover({
      name,
      count: stats.ids.size,
      gapCount: stats.gapIds.size,
      partialCount: stats.partialIds.size,
      names: Array.from(stats.names),
    });
  };

  const handleCountryMove = (event: ReactPointerEvent<SVGPathElement>) => {
    if (!hover) return;
    trackPointer(event);
    moveTip(pointerRef.current.x, pointerRef.current.y);
  };

  const handlePointerDown = (event: ReactPointerEvent<SVGSVGElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    draggedRef.current = false;
    if (!showAnalytics || view.k <= 1) return;
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return;
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      panX: view.x,
      panY: view.y,
      rectWidth: rect.width,
      rectHeight: rect.height,
    };
    if (typeof event.currentTarget.setPointerCapture === 'function') {
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    setDragging(true);
    setHover(null);
  };

  const handlePointerMove = (event: ReactPointerEvent<SVGSVGElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    if (!draggedRef.current && Math.hypot(dx, dy) < 4) return;
    draggedRef.current = true;
    const scaleX = width / drag.rectWidth;
    const scaleY = height / drag.rectHeight;
    setView((previous) => ({
      ...previous,
      x: clampPan(drag.panX + dx * scaleX, previous.k, width),
      y: clampPan(drag.panY + dy * scaleY, previous.k, height),
    }));
  };

  const endDrag = (event: ReactPointerEvent<SVGSVGElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    dragRef.current = null;
    setDragging(false);
    if (
      typeof event.currentTarget.hasPointerCapture === 'function' &&
      event.currentTarget.hasPointerCapture(drag.pointerId) &&
      typeof event.currentTarget.releasePointerCapture === 'function'
    ) {
      event.currentTarget.releasePointerCapture(drag.pointerId);
    }
  };

  const zoomBy = (factor: number) => {
    setHover(null);
    setView((previous) =>
      zoomAround(previous, previous.k * factor, width / 2, height / 2, width, height)
    );
  };

  const resetView = () => {
    setHover(null);
    setView(EMPTY_VIEW);
  };

  useEffect(() => {
    if (!showAnalytics) return;
    const svg = svgRef.current;
    if (!svg) return;
    const onWheel = (event: WheelEvent) => {
      // Plain wheel scroll still moves the page; ctrl/⌘ or an already-zoomed map zooms instead.
      if (!event.ctrlKey && !event.metaKey && viewRef.current.k <= 1) return;
      event.preventDefault();
      const rect = svg.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const viewX = ((event.clientX - rect.left) / rect.width) * width;
      const viewY = ((event.clientY - rect.top) / rect.height) * height;
      const factor = event.deltaY < 0 ? 1.2 : 1 / 1.2;
      setHover(null);
      setView((previous) => zoomAround(previous, previous.k * factor, viewX, viewY, width, height));
    };
    svg.addEventListener('wheel', onWheel, { passive: false });
    return () => svg.removeEventListener('wheel', onWheel);
  }, [showAnalytics, width, height]);

  const cx = width / 2;
  const cy = height / 2;
  const mapTransform = `translate(${view.x + cx} ${view.y + cy}) scale(${view.k}) translate(${-cx} ${-cy})`;

  const orderedRegions = [...regionSummaries].sort((a, b) =>
    mode === 'gaps'
      ? b.gapCount - a.gapCount || b.count - a.count
      : b.count - a.count || a.region.label.localeCompare(b.region.label)
  );
  const legend = mode === 'gaps' ? GAP_LEGEND : DENSITY_LEGEND;

  return (
    <div className="atlas-map">
      {showAnalytics ? (
        <div className="atlas-map-toolbar">
          <div className="atlas-map-modes" role="group" aria-label="Map colouring mode">
            <button
              type="button"
              className="atlas-map-mode"
              aria-pressed={mode === 'density'}
              onClick={() => setMode('density')}
            >
              Species density
            </button>
            <button
              type="button"
              className="atlas-map-mode"
              aria-pressed={mode === 'gaps'}
              onClick={() => setMode('gaps')}
            >
              Antivenom gaps
            </button>
          </div>
          <div className="atlas-map-zoom" role="group" aria-label="Map zoom controls">
            <button
              type="button"
              className="atlas-map-zoom-btn"
              aria-label="Zoom in"
              disabled={view.k >= MAX_ZOOM}
              onClick={() => zoomBy(1.5)}
            >
              <Icon icon={Plus} size="sm" />
            </button>
            <button
              type="button"
              className="atlas-map-zoom-btn"
              aria-label="Zoom out"
              disabled={view.k <= 1}
              onClick={() => zoomBy(1 / 1.5)}
            >
              <Icon icon={Minus} size="sm" />
            </button>
            <button
              type="button"
              className="atlas-map-zoom-btn"
              aria-label="Reset map view"
              disabled={view.k === 1 && view.x === 0 && view.y === 0}
              onClick={resetView}
            >
              <Icon icon={RotateCcw} size="sm" />
            </button>
            <span className="atlas-map-zoom-value" aria-live="polite">
              {view.k.toFixed(1)}×
            </span>
          </div>
        </div>
      ) : null}

      <div className="atlas-map-layout">
        <div className="atlas-map-canvas" ref={canvasRef}>
          <svg
            ref={svgRef}
            className={`atlas-map-svg${dragging ? ' is-dragging' : ''}`}
            viewBox={`0 0 ${width} ${height}`}
            role="group"
            aria-label="Global distribution map of documented venomous species"
            style={
              showAnalytics ? { touchAction: view.k > 1 ? 'none' : 'pan-y' } : undefined
            }
            onPointerDown={showAnalytics ? handlePointerDown : undefined}
            onPointerMove={showAnalytics ? handlePointerMove : undefined}
            onPointerUp={showAnalytics ? endDrag : undefined}
            onPointerCancel={showAnalytics ? endDrag : undefined}
            onPointerLeave={showAnalytics ? () => setHover(null) : undefined}
          >
            <g transform={mapTransform}>
              <g>
                {countries.map((f, idx) => {
                  const iso = String(f.id ?? idx);
                  const stats = statsByIso.get(iso.padStart(3, '0'));
                  const count = stats?.ids.size ?? 0;
                  const name = (f.properties as { name?: string } | undefined)?.name ?? 'Region';
                  const d = pathGen(f) ?? '';
                  return (
                    <path
                      key={iso}
                      className="atlas-map-country"
                      d={d}
                      fill={getFill(stats)}
                      vectorEffect="non-scaling-stroke"
                      onPointerEnter={
                        showAnalytics
                          ? (event) => handleCountryEnter(event, name, stats)
                          : undefined
                      }
                      onPointerMove={showAnalytics ? handleCountryMove : undefined}
                      onPointerLeave={showAnalytics ? () => setHover(null) : undefined}
                    >
                      {count > 0 && (
                        <title>{`${name}: ${
                          highlightRegionLabels ? 'present' : `${count} documented species`
                        }`}</title>
                      )}
                    </path>
                  );
                })}
              </g>
              {!highlightRegionLabels && (
                <g>
                  {regionMarkers.map((m) => {
                    const label = `${m.region.label}: ${m.count} species (${
                      m.names.slice(0, 4).join(', ') + (m.names.length > 4 ? '…' : '')
                    })`;
                    return (
                      <g
                        key={m.region.id}
                        transform={`translate(${m.x}, ${m.y}) scale(${1 / view.k})`}
                        className={onSelectRegion ? 'atlas-map-marker' : undefined}
                        role={onSelectRegion ? 'button' : undefined}
                        tabIndex={onSelectRegion ? 0 : undefined}
                        aria-label={
                          onSelectRegion
                            ? `Filter Explorer by ${m.region.label}, ${m.count} species`
                            : undefined
                        }
                        onClick={(event) => {
                          if (!onSelectRegion) return;
                          if (event.detail > 0 && draggedRef.current) return;
                          onSelectRegion(m.region.label);
                        }}
                        onKeyDown={(event) => {
                          if (!onSelectRegion) return;
                          if (event.key === 'Enter' || event.key === ' ') {
                            event.preventDefault();
                            onSelectRegion(m.region.label);
                          }
                        }}
                      >
                        <circle
                          r={Math.min(13, 4.5 + m.count * 1.1)}
                          fill="var(--color-accent)"
                          fillOpacity={0.22}
                          stroke="var(--color-background-surface)"
                          strokeWidth={1}
                        />
                        <circle r={3} fill="var(--color-accent)" />
                        <title>{label}</title>
                      </g>
                    );
                  })}
                </g>
              )}
            </g>
          </svg>

          {hover ? (
            <div className="atlas-map-tooltip" ref={tipRef} aria-hidden="true">
              <span className="atlas-map-tooltip-title">{hover.name}</span>
              <span className="atlas-map-tooltip-row">{hover.count} documented species</span>
              {hover.gapCount > 0 ? (
                <span className="atlas-map-tooltip-row atlas-map-tooltip-gap">
                  {hover.gapCount} with no effective antivenom
                </span>
              ) : null}
              {hover.partialCount > 0 ? (
                <span className="atlas-map-tooltip-row atlas-map-tooltip-partial">
                  {hover.partialCount} with partial coverage
                </span>
              ) : null}
              {hover.names.length > 0 ? (
                <span className="atlas-map-tooltip-species">
                  {hover.names.slice(0, 4).join(', ')}
                  {hover.names.length > 4 ? ` +${hover.names.length - 4} more` : ''}
                </span>
              ) : null}
            </div>
          ) : null}
        </div>

        {showAnalytics ? (
          <aside className="atlas-map-regions" aria-label="Regions mapped">
            <div className="atlas-map-regions-head">
              <span>Regions</span>
              <span className="atlas-map-regions-count">{orderedRegions.length}</span>
            </div>
            <p className="atlas-map-regions-hint">
              {mode === 'gaps' ? 'Most gaps first' : 'Most species first'}
            </p>
            {orderedRegions.length === 0 ? (
              <p className="atlas-map-regions-empty">No regions mapped yet.</p>
            ) : (
              <ul className="atlas-map-regions-list">
                {orderedRegions.map((summary) => {
                  const body = (
                    <>
                      <span className="atlas-map-region-name">{summary.region.label}</span>
                      <span className="atlas-map-region-meta">
                        {summary.count} species
                        {summary.gapCount > 0 ? ` · ${summary.gapCount} gaps` : ''}
                      </span>
                    </>
                  );
                  return (
                    <li key={summary.region.id}>
                      {onSelectRegion ? (
                        <button
                          type="button"
                          className="atlas-map-region-row atlas-map-region-btn"
                          aria-label={`Filter Explorer by ${summary.region.label}: ${summary.count} species${
                            summary.gapCount > 0
                              ? `, ${summary.gapCount} with no effective antivenom`
                              : ''
                          }`}
                          onClick={() => onSelectRegion(summary.region.label)}
                        >
                          {body}
                        </button>
                      ) : (
                        <div className="atlas-map-region-row">{body}</div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </aside>
        ) : null}
      </div>

      {!highlightRegionLabels && (
        <div className="atlas-map-foot">
          <span>
            Hover a country for detail, drag to pan when zoomed, and use +/− or Ctrl/Cmd +
            scroll to zoom. Click a marker or region to filter the Explorer.
          </span>
          <div
            className="atlas-map-legend"
            aria-label={mode === 'gaps' ? 'Antivenom gap legend' : 'Species density legend'}
          >
            <span>{mode === 'gaps' ? 'Antivenom coverage:' : 'Species density:'}</span>
            {legend.map((item) => (
              <span key={item.label} className="atlas-map-legend-item">
                <span className="atlas-map-swatch" style={{ background: item.color }} />
                {item.label}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
