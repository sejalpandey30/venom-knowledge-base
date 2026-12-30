import { useMemo } from 'react';
import { geoNaturalEarth1, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import worldData from 'world-atlas/countries-110m.json';
import type { CompiledSpecies, Region } from '@/schemas';

interface WorldMapProps {
  species: CompiledSpecies[];
  regions: Region[];
  highlightRegionLabels?: string[];
  compact?: boolean;
  onSelectRegion?: (label: string) => void;
}

const DENSITY_LEGEND = [
  { label: '1', color: 'var(--atlas-density-1)' },
  { label: '2', color: 'var(--atlas-density-2)' },
  { label: '3–4', color: 'var(--atlas-density-3)' },
  { label: '5+', color: 'var(--atlas-density-4)' },
];

export function WorldMap({
  species,
  regions,
  highlightRegionLabels,
  compact = false,
  onSelectRegion,
}: WorldMapProps) {
  const width = 860;
  const height = compact ? 320 : 400;

  const { countries, pathGen, countsByIso, regionMarkers } = useMemo(() => {
    const topo = worldData as unknown as Topology<{ countries: GeometryCollection }>;
    const geo = feature(topo, topo.objects.countries);
    const projection = geoNaturalEarth1().fitSize([width - 16, height - 16], geo);
    projection.translate([width / 2, height / 2 + 8]);
    const pathGenerator = geoPath(projection);

    const regionMap = new Map(regions.map((r) => [r.label.toLowerCase(), r]));
    const activeSpecies = highlightRegionLabels
      ? species.filter((s) => s.regions.some((r) => highlightRegionLabels.includes(r)))
      : species;

    const speciesByIso = new Map<string, Set<string>>();
    const markerCounts = new Map<string, { region: Region; count: number; names: string[] }>();

    const relevantRegions =
      highlightRegionLabels ?? Array.from(new Set(activeSpecies.flatMap((s) => s.regions)));

    for (const label of relevantRegions) {
      const reg = regionMap.get(label.toLowerCase());
      if (!reg) continue;
      const matchingSpecies = species.filter((s) => s.regions.includes(label));
      if (!matchingSpecies.length && !highlightRegionLabels) continue;

      for (const code of reg.isoNumericCodes) {
        const speciesInCountry = speciesByIso.get(code) ?? new Set<string>();
        matchingSpecies.forEach((s) => speciesInCountry.add(s.id));
        speciesByIso.set(code, speciesInCountry);
      }

      if (reg.centroid) {
        const existing = markerCounts.get(reg.id);
        if (!existing) {
          markerCounts.set(reg.id, {
            region: reg,
            count: highlightRegionLabels ? 1 : matchingSpecies.length,
            names: matchingSpecies.map((s) => s.scientificName),
          });
        }
      }
    }

    const projectedMarkers = Array.from(markerCounts.values())
      .map((m) => {
        const coords = m.region.centroid ? projection(m.region.centroid) : null;
        return coords ? { ...m, x: coords[0], y: coords[1] } : null;
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));

    return {
      countries: geo.features,
      pathGen: pathGenerator,
      countsByIso: new Map(
        Array.from(speciesByIso, ([code, countrySpecies]) => [code, countrySpecies.size])
      ),
      regionMarkers: projectedMarkers,
    };
  }, [species, regions, highlightRegionLabels, width, height]);

  const getFill = (iso: string | number | undefined) => {
    const key = String(iso ?? '').padStart(3, '0');
    const count = countsByIso.get(key) ?? 0;
    if (count === 0) return 'var(--color-background-muted)';
    if (highlightRegionLabels) return 'var(--color-accent)';
    if (count >= 5) return 'var(--atlas-density-4)';
    if (count >= 3) return 'var(--atlas-density-3)';
    if (count >= 2) return 'var(--atlas-density-2)';
    return 'var(--atlas-density-1)';
  };

  return (
    <div className="atlas-map">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="Global distribution map of documented venomous species"
      >
        <g>
          {countries.map((f, idx) => {
            const iso = String(f.id ?? idx);
            const d = pathGen(f) ?? '';
            const count = countsByIso.get(iso.padStart(3, '0')) ?? 0;
            return (
              <path
                key={iso}
                d={d}
                fill={getFill(f.id)}
                stroke="var(--color-background-surface)"
                strokeWidth={0.6}
                strokeLinejoin="round"
              >
                {count > 0 && (
                  <title>{`${(f.properties as { name?: string })?.name ?? 'Region'}: ${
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
              const label = `${m.region.label}: ${m.count} species (${m.names
                .slice(0, 4)
                .join(', ')}${m.names.length > 4 ? '…' : ''})`;
              return (
                <g
                  key={m.region.id}
                  transform={`translate(${m.x}, ${m.y})`}
                  className={onSelectRegion ? 'atlas-map-marker' : undefined}
                  role={onSelectRegion ? 'button' : undefined}
                  tabIndex={onSelectRegion ? 0 : undefined}
                  aria-label={
                    onSelectRegion
                      ? `Filter Explorer by ${m.region.label}, ${m.count} species`
                      : undefined
                  }
                  onClick={() => onSelectRegion?.(m.region.label)}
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
      </svg>
      {!highlightRegionLabels && (
        <div className="atlas-map-foot">
          <span>Click any marker to filter the Explorer by that region.</span>
          <div className="atlas-map-legend" aria-label="Species density legend">
            <span>Species density:</span>
            {DENSITY_LEGEND.map((item) => (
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
