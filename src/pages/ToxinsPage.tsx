import { Badge } from '@astryxdesign/core/Badge';
import { Button } from '@astryxdesign/core/Button';
import { Heading } from '@astryxdesign/core/Heading';
import { Icon } from '@astryxdesign/core/Icon';
import { Text } from '@astryxdesign/core/Text';
import { DATASET } from '@/lib/dataset';
import { PageIntro, SectionHeading } from '@/components/atlas';
import { AppLink } from '@/components/AppLink';
import { VenomTypeBadge } from '@/components/badges';

export function ToxinsPage() {
  const { toxinFamilies, venomTypes, species } = DATASET;

  return (
    <div>
      <PageIntro
        eyebrow="04 · Toxins"
        title="Toxin Families & Venom Types"
        description="Mechanistic reference linking protein/peptide families and clinical envenoming syndromes directly to profiled species. Includes starter scaffolds for spiders, scorpions, and cone snails."
      />

      <div className="atlas-sections">
        <section className="atlas-section">
          <SectionHeading index="01" title="Venom Types" />
          <div className="atlas-entry-grid">
            {venomTypes.map((vt) => {
              const count = species.filter((s) => s.primaryVenomTypes.includes(vt.id)).length;
              return (
                <div key={vt.id} className="atlas-encyclopedia-item">
                  <div className="atlas-row-between">
                    <VenomTypeBadge colorToken={vt.colorToken} label={vt.label} />
                    <AppLink to={`/explorer?venom=${encodeURIComponent(vt.id)}`}>
                      {count} species →
                    </AppLink>
                  </div>
                  <Text as="p" color="secondary" className="atlas-encyclopedia-mechanism">
                    {vt.description}
                  </Text>
                  <div className="atlas-row">
                    {vt.clinicalHallmarks.map((hallmark) => (
                      <span key={hallmark} className="atlas-plain-tag">
                        {hallmark}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="atlas-section">
          <SectionHeading
            index="02"
            title={`Toxin Family Encyclopedia (${toxinFamilies.length})`}
          />
          <div className="atlas-encyclopedia">
            {toxinFamilies.map((tf) => {
              const matching = species.filter((s) => s.toxinFamilyIds.includes(tf.id));
              return (
                <article key={tf.id} id={tf.id} className="atlas-encyclopedia-item">
                  <div className="atlas-row-between">
                    <div className="atlas-stack-tight">
                      <div className="atlas-row">
                        <Heading level={3} className="atlas-encyclopedia-name">
                          {tf.name}
                        </Heading>
                        <Badge variant="neutral" label={tf.shortName} />
                        <Badge variant="neutral" label={tf.category.replace('_', ' ')} />
                      </div>
                      {tf.typicalMassKda && (
                        <span className="atlas-encyclopedia-meta">
                          Typical mass: {tf.typicalMassKda}
                        </span>
                      )}
                    </div>
                    {tf.venomZoneUrl && (
                      <Button
                        label="VenomZone"
                        variant="secondary"
                        size="sm"
                        href={tf.venomZoneUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        endContent={<Icon icon="externalLink" size="sm" />}
                      />
                    )}
                  </div>

                  <Text as="p" className="atlas-encyclopedia-mechanism">
                    {tf.mechanism}
                  </Text>

                  <div className="atlas-row">
                    {tf.primaryEffects.map((effect) => (
                      <span key={effect} className="atlas-plain-tag">
                        {effect}
                      </span>
                    ))}
                  </div>

                  <div className="atlas-encyclopedia-taxa">
                    <span className="atlas-entry-label atlas-entry-note">
                      Taxa: {tf.venomGroups.join(', ')} ·
                    </span>
                    {matching.length > 0 ? (
                      matching.slice(0, 8).map((s) => (
                        <AppLink key={s.id} to={`/species/${s.slug}`}>
                          {s.scientificName}
                        </AppLink>
                      ))
                    ) : (
                      <Text type="supporting" as="span">
                        Ready for future non-snake species
                      </Text>
                    )}
                    {matching.length > 8 && (
                      <Text type="supporting" as="span">
                        +{matching.length - 8} more
                      </Text>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
