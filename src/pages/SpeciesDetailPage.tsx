import { useParams } from 'react-router-dom';
import { Button } from '@astryxdesign/core/Button';
import { Code } from '@astryxdesign/core/Code';
import { Heading } from '@astryxdesign/core/Heading';
import { Icon } from '@astryxdesign/core/Icon';
import { Text } from '@astryxdesign/core/Text';
import { getSpeciesBySlug } from '@/lib/dataset';
import { SpeciesProfileView } from '@/components/SpeciesProfileView';

export function SpeciesDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const species = slug ? getSpeciesBySlug(slug) : undefined;

  if (!species) {
    return (
      <div className="atlas-empty atlas-stack">
        <Heading level={1}>Species not found</Heading>
        <Text as="p" color="secondary">
          No profile matches <Code>{slug}</Code>.
        </Text>
        <div>
          <Button
            label="Return to Explorer"
            variant="primary"
            href="#/explorer"
            icon={<Icon icon="chevronLeft" size="sm" />}
          />
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="atlas-detail-bar">
        <Button
          label="Back to Explorer"
          variant="secondary"
          size="sm"
          href="#/explorer"
          icon={<Icon icon="chevronLeft" size="sm" />}
        />
        <span className="atlas-detail-date">Last updated: {species.lastUpdated}</span>
      </div>
      <SpeciesProfileView species={species} isPageTitle />
    </div>
  );
}
