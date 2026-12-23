import { Badge } from '@astryxdesign/core/Badge';
import { Icon } from '@astryxdesign/core/Icon';
import { Text } from '@astryxdesign/core/Text';
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHeaderCell,
  TableRow,
} from '@astryxdesign/core/Table';
import { DATASET } from '@/lib/dataset';
import { PageIntro, SectionHeading } from '@/components/atlas';
import { AppLink } from '@/components/AppLink';
import { AntivenomBadge } from '@/components/badges';

export function AntivenomsPage() {
  const { antivenoms, species } = DATASET;
  const speciesMap = new Map(species.map((s) => [s.id, s]));
  const gapSpecies = species.filter((s) => s.antivenom.hasEffectiveAntivenom !== 'yes');

  return (
    <div>
      <PageIntro
        eyebrow="05 · Antivenoms"
        title="Antivenoms & Neutralization Gaps"
        description={`Catalogue of ${antivenoms.length} antivenom products referenced across our literature set, alongside species with documented regional efficacy gaps.`}
      />

      <div className="atlas-sections">
        <section className="atlas-section">
          <SectionHeading
            index="01"
            title={`Species with No Effective or Partial/Region-Limited Antivenom (${gapSpecies.length})`}
          />
          <div className="atlas-gap-grid">
            {gapSpecies.map((s) => (
              <AppLink
                key={s.id}
                to={`/species/${s.slug}`}
                className="atlas-gap-card"
                data-status={s.antivenom.hasEffectiveAntivenom}
              >
                <span className="atlas-row-between">
                  <span className="atlas-gap-name">{s.scientificName}</span>
                  <AntivenomBadge status={s.antivenom.hasEffectiveAntivenom} isShort />
                </span>
                <span className="atlas-gap-meta">
                  {s.commonNames[0]} · {s.regions.join(', ')}
                </span>
              </AppLink>
            ))}
          </div>
        </section>

        <section className="atlas-section">
          <SectionHeading index="02" title="Antivenom Products" />
          <div className="atlas-table-card">
            <Table density="compact" dividers="rows">
              <TableHeader>
                <TableRow isHeaderRow>
                  <TableHeaderCell>Product &amp; Manufacturer</TableHeaderCell>
                  <TableHeaderCell>Format</TableHeaderCell>
                  <TableHeaderCell>Regions Served</TableHeaderCell>
                  <TableHeaderCell>Immunizing Species (in KB)</TableHeaderCell>
                  <TableHeaderCell>Notes</TableHeaderCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                {antivenoms.map((av) => (
                  <TableRow key={av.id}>
                    <TableCell>
                      <span className="atlas-stack-tight">
                        <span className="atlas-product">
                          <Icon icon="success" size="sm" color="accent" />
                          <span className="atlas-cell-strong">{av.name}</span>
                        </span>
                        <Text type="supporting" as="span">
                          {av.manufacturer} ({av.country})
                        </Text>
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className="atlas-row">
                        <Badge variant="neutral" label={av.valence} />
                        <span className="atlas-plain-tag">{av.antibodyFormat}</span>
                      </span>
                    </TableCell>
                    <TableCell>
                      <Text type="supporting" as="span">
                        {av.regionsServed.join(', ')}
                      </Text>
                    </TableCell>
                    <TableCell>
                      <span className="atlas-stack-tight">
                        {av.immunizingSpeciesIds.map((spId) => {
                          const sp = speciesMap.get(spId);
                          return sp ? (
                            <AppLink
                              key={spId}
                              to={`/species/${sp.slug}`}
                              className="atlas-latin"
                            >
                              {sp.scientificName}
                            </AppLink>
                          ) : (
                            <span key={spId}>{spId}</span>
                          );
                        })}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Text type="supporting" as="span">
                        {av.notes ?? '—'}
                      </Text>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </section>
      </div>
    </div>
  );
}
