import { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { Badge } from '@astryxdesign/core/Badge';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Code } from '@astryxdesign/core/Code';
import { Icon } from '@astryxdesign/core/Icon';
import { Selector } from '@astryxdesign/core/Selector';
import { TextArea } from '@astryxdesign/core/TextArea';
import { TextInput } from '@astryxdesign/core/TextInput';
import { DATASET } from '@/lib/dataset';
import { SpeciesRecordSchema } from '@/schemas';
import { triggerDownload } from '@/lib/export';
import { PageIntro } from '@/components/atlas';

export function ContributePage() {
  const [scientificName, setScientificName] = useState('');
  const [commonName, setCommonName] = useState('');
  const [venomGroup, setVenomGroup] = useState('spider');
  const [family, setFamily] = useState('');
  const [regions, setRegions] = useState('');
  const [venomTypes, setVenomTypes] = useState('neurotoxic');
  const [toxins, setToxins] = useState('ICK');
  const [summary, setSummary] = useState('');
  const [distribution, setDistribution] = useState('');
  const [compPop, setCompPop] = useState('');
  const [compFinding, setCompFinding] = useState('');
  const [refId, setRefId] = useState('ref_new_study');
  const [avStatus, setAvStatus] = useState<'yes' | 'partial' | 'no' | 'unknown'>('unknown');
  const [copied, setCopied] = useState(false);

  const generated = useMemo(() => {
    const cleanSci = scientificName.trim() || 'Genus species';
    const parts = cleanSci.split(/\s+/);
    const genus = parts[0] || 'Genus';
    const species = parts[1] || 'species';
    const slug = cleanSci.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'genus-species';
    const id = `${genus[0]?.toLowerCase() ?? 'g'}_${species.toLowerCase()}`.replace(/[^a-z0-9_]/g, '');

    const record = {
      id,
      slug,
      scientificName: cleanSci,
      commonNames: [commonName.trim() || 'Common name'],
      venomGroup,
      taxonomy: {
        kingdom: 'Animalia',
        phylum: ['snake', 'lizard', 'amphibian', 'fish'].includes(venomGroup) ? 'Chordata' : 'Arthropoda',
        class: ['snake', 'lizard'].includes(venomGroup) ? 'Reptilia' : venomGroup === 'spider' || venomGroup === 'scorpion' ? 'Arachnida' : 'Unknown',
        order: ['snake', 'lizard'].includes(venomGroup) ? 'Squamata' : 'Unknown',
        family: family.trim() || 'FamilyName',
        genus,
        species,
        subspecies: [],
        whoCategory: 'not_applicable' as const,
      },
      regions: regions.split(',').map((s) => s.trim()).filter(Boolean).length
        ? regions.split(',').map((s) => s.trim()).filter(Boolean)
        : ['Region'],
      primaryVenomTypes: venomTypes.split(',').map((s) => s.trim()).filter(Boolean),
      toxinFamilyIds: toxins.split(',').map((s) => s.trim()).filter(Boolean),
      summary: summary.trim() || `Concise overview of medical importance and venom profile for ${cleanSci}.`,
      distribution: {
        text: distribution.trim() || `Known geographic range of ${cleanSci}.`,
        refIds: refId.trim() ? [refId.trim()] : [],
      },
      composition: [
        {
          population: compPop.trim() || 'Primary study',
          finding: compFinding.trim() || 'Key proteomic or transcriptomic finding paraphrased from cited paper.',
          refIds: refId.trim() ? [refId.trim()] : ['ref_id'],
        },
      ],
      quantified: [],
      antivenom: {
        coveredByIds: [],
        notes: [],
        hasEffectiveAntivenom: avStatus,
      },
      notableToxins: [],
      paperRefs: [{ label: 'S1', refId: refId.trim() || 'ref_id' }],
      externalLinks: [],
      lastUpdated: new Date().toISOString().slice(0, 10),
    };

    const validation = SpeciesRecordSchema.safeParse(record);
    const groupMeta = DATASET.venomGroups.find((g) => g.id === venomGroup);
    const filePath = `data/species/${groupMeta?.folder ?? venomGroup}/${slug}.json`;
    return { json: JSON.stringify(record, null, 2), validation, filePath, slug };
  }, [scientificName, commonName, venomGroup, family, regions, venomTypes, toxins, summary, distribution, compPop, compFinding, refId, avStatus]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(generated.json);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      triggerDownload(`${generated.slug}.json`, generated.json, 'application/json');
    }
  };

  return (
    <div>
      <PageIntro
        eyebrow="07 · Add Species"
        title="Add a New Species (Extensible Studio)"
        description={
          <>
            Build a schema-validated JSON record for any venomous taxon (snakes, spiders, scorpions,
            cone snails, jellyfish, cephalopods, lizards, amphibians, or insects). Drop the file
            into the suggested repository folder and run{' '}
            <Code size="inherit" style={{ whiteSpace: 'nowrap' }}>{'npm run validate && npm run build'}</Code>
            .
          </>
        }
      />

      <div className="atlas-studio">
        {/* Record builder */}
        <form className="atlas-stack" onSubmit={(e) => e.preventDefault()}>
          <div className="atlas-field-grid">
            <TextInput
              label="Scientific name"
              value={scientificName}
              onChange={setScientificName}
              placeholder="e.g. Atrax robustus"
            />
            <TextInput
              label="Common name"
              value={commonName}
              onChange={setCommonName}
              placeholder="e.g. Sydney funnel-web spider"
            />
          </div>

          <div className="atlas-field-grid">
            <Selector
              label="Venom taxon group"
              value={venomGroup}
              onChange={setVenomGroup}
              options={DATASET.venomGroups.map((g) => ({ value: g.id, label: g.label }))}
            />
            <TextInput
              label="Taxonomic family"
              value={family}
              onChange={setFamily}
              placeholder="e.g. Atracidae"
            />
          </div>

          <div className="atlas-field-grid">
            <TextInput
              label="Regions (comma-separated)"
              value={regions}
              onChange={setRegions}
              placeholder="e.g. Australia"
            />
            <Selector
              label="Antivenom status"
              value={avStatus}
              onChange={(value) => setAvStatus(value as typeof avStatus)}
              options={[
                { value: 'yes', label: 'Effective AV available' },
                { value: 'partial', label: 'Partial / regional gaps' },
                { value: 'no', label: 'No effective AV' },
                { value: 'unknown', label: 'Unknown / not documented' },
              ]}
            />
          </div>

          <div className="atlas-field-grid">
            <TextInput
              label="Venom types (IDs, comma-separated)"
              value={venomTypes}
              onChange={setVenomTypes}
              placeholder="neurotoxic, cytotoxic"
            />
            <TextInput
              label="Toxin families (IDs, comma-separated)"
              value={toxins}
              onChange={setToxins}
              placeholder="ICK, PLA2, Conotoxin"
            />
          </div>

          <TextArea
            label="Summary"
            value={summary}
            onChange={setSummary}
            rows={2}
            placeholder="Medical importance and dominant venom effects..."
          />

          <TextArea
            label="Distribution"
            value={distribution}
            onChange={setDistribution}
            rows={2}
            placeholder="Geographic range and studied populations..."
          />

          <div className="atlas-field-grid">
            <TextInput
              label="Composition population"
              value={compPop}
              onChange={setCompPop}
              placeholder="e.g. Eastern Australia"
            />
            <TextInput
              label="Reference ID (in references.json)"
              value={refId}
              onChange={setRefId}
              placeholder="e.g. pmid_12345678"
            />
          </div>

          <TextArea
            label="Composition finding"
            value={compFinding}
            onChange={setCompFinding}
            rows={2}
            placeholder="Key proteomic/transcriptomic finding..."
          />
        </form>

        {/* Live output */}
        <div className="atlas-studio-column">
          <Card padding={4}>
            <div className="atlas-stack">
              <div className="atlas-output-head">
                <span className="atlas-output-path">
                  Target path: <strong>{generated.filePath}</strong>
                </span>
                <Badge
                  variant={generated.validation.success ? 'green' : 'error'}
                  label={generated.validation.success ? '✓ Zod Schema Valid' : '✗ Schema Error'}
                />
              </div>

              <div className="atlas-output-actions">
                <Button
                  label={copied ? 'Copied JSON' : 'Copy JSON'}
                  variant="primary"
                  size="sm"
                  onClick={handleCopy}
                  icon={<Icon icon={copied ? 'check' : 'copy'} size="sm" />}
                />
                <Button
                  label="Download .json"
                  variant="secondary"
                  size="sm"
                  icon={<Icon icon={Download} size="sm" />}
                  onClick={() =>
                    triggerDownload(`${generated.slug}.json`, generated.json, 'application/json')
                  }
                />
              </div>

              <pre className="atlas-pre atlas-pre-tall">{generated.json}</pre>
            </div>
          </Card>

          <Card padding={4}>
            <div className="atlas-stack">
              <div className="atlas-cli-title">
                <Icon icon="wrench" size="sm" color="accent" />
                CLI Workflow for Adding Species
              </div>
              <pre className="atlas-pre">{`npm run add:species   # Interactive JSON scaffold
npm run verify:refs   # Verify new refs via PubMed/Europe PMC/Crossref
npm run validate      # Zod + foreign-key + completeness check
npm run build         # Rebuild dataset index & production app`}</pre>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
