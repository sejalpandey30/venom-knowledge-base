import { AlertTriangle } from 'lucide-react';
import { Icon } from '@astryxdesign/core/Icon';
import { AppLink } from '@/components/AppLink';
import { Eyebrow } from '@/components/atlas';
import { AntivenomBadge } from '@/components/badges';
import type { CompiledSpecies } from '@/schemas';

interface NeutralizationGapsProps {
  species: CompiledSpecies[];
}

/** Landing-page callout for the species with no effective antivenom documented. */
export function NeutralizationGaps({ species }: NeutralizationGapsProps) {
  const gaps = species
    .filter((s) => s.antivenom.hasEffectiveAntivenom === 'no')
    .sort((a, b) => a.scientificName.localeCompare(b.scientificName));
  const partialCount = species.filter((s) => s.antivenom.hasEffectiveAntivenom === 'partial').length;

  if (gaps.length === 0) return null;

  return (
    <section
      id="overview-gaps"
      className="atlas-gaps"
      data-spy-section
      aria-labelledby="overview-gaps-title"
    >
      <div className="atlas-gaps-intro">
        <Eyebrow>
          <Icon icon={AlertTriangle} size="sm" />
          Neutralization gaps
        </Eyebrow>
        <h2 id="overview-gaps-title" className="atlas-gaps-title">
          {gaps.length} species have no effective antivenom
        </h2>
        <p className="atlas-gaps-desc">
          No product neutralizes these venoms, or the antivenoms that exist do not cover the
          populations at risk. Each entry links to the profile and its documented gap.
        </p>
        <div className="atlas-gaps-actions">
          <AppLink to="/explorer?av=no">Filter the Explorer to gap species →</AppLink>
          {partialCount > 0 ? (
            <span className="atlas-gaps-note">
              Plus {partialCount} species with only partial or regional coverage.
            </span>
          ) : null}
        </div>
      </div>

      <ul className="atlas-gaps-list" aria-label="Species with no effective antivenom">
        {gaps.map((s) => (
          <li key={s.id} className="atlas-gap-row">
            <span className="atlas-gap-head">
              <AppLink to={`/species/${s.slug}`} className="atlas-gap-species">
                {s.scientificName}
              </AppLink>
              <AntivenomBadge status={s.antivenom.hasEffectiveAntivenom} />
            </span>
            <span className="atlas-gap-common">{s.commonNames[0]}</span>
            <span className="atlas-gap-regions" title={s.regions.join(', ')}>
              {s.regions.join(' · ')}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
