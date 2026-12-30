import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { Badge } from '@astryxdesign/core/Badge';
import { Button } from '@astryxdesign/core/Button';
import { Icon } from '@astryxdesign/core/Icon';
import { IconButton } from '@astryxdesign/core/IconButton';
import { Selector } from '@astryxdesign/core/Selector';
import { Text } from '@astryxdesign/core/Text';
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHeaderCell,
  TableRow,
} from '@astryxdesign/core/Table';
import {
  DATASET,
  getAntivenomMap,
  getToxinMap,
  getVenomTypeMap,
} from '@/lib/dataset';
import { PageIntro } from '@/components/atlas';
import { AppLink } from '@/components/AppLink';
import { AntivenomBadge, FamilyBadge, VenomTypeBadge } from '@/components/badges';

export function ComparePage() {
  const [params, setParams] = useSearchParams();
  const initialIds = (params.get('ids') ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter((slug) => DATASET.species.some((sp) => sp.slug === slug))
    .slice(0, 4);

  const [selectedSlugs, setSelectedSlugs] = useState<string[]>(
    initialIds.length >= 1 ? initialIds : ['naja-naja', 'b-caeruleus', 'd-russelii']
  );
  const [picker, setPicker] = useState('');

  const toxinMap = useMemo(() => getToxinMap(), []);
  const venomTypeMap = useMemo(() => getVenomTypeMap(), []);
  const antivenomMap = useMemo(() => getAntivenomMap(), []);

  const compared = useMemo(
    () =>
      selectedSlugs
        .map((slug) => DATASET.species.find((s) => s.slug === slug))
        .filter((s): s is NonNullable<typeof s> => Boolean(s)),
    [selectedSlugs]
  );

  const updateSlugs = (next: string[]) => {
    setSelectedSlugs(next);
    setParams(next.length ? { ids: next.join(',') } : {}, { replace: true });
  };

  const addSpecies = () => {
    if (!picker || selectedSlugs.includes(picker) || selectedSlugs.length >= 4) return;
    updateSlugs([...selectedSlugs, picker]);
    setPicker('');
  };

  const allToxins = useMemo(() => {
    const ids = new Set<string>();
    compared.forEach((s) => s.toxinFamilyIds.forEach((id) => ids.add(id)));
    return Array.from(ids);
  }, [compared]);

  return (
    <div>
      <PageIntro
        eyebrow="03 · Compare"
        title="Side-by-Side Species Comparison"
        description="Compare up to 4 venomous species across toxin families, venom types, regions, completeness, and antivenom coverage."
        actions={
          <>
            <Selector
              label="Choose species to add"
              isLabelHidden
              size="sm"
              placeholder={`Add species (${selectedSlugs.length}/4)…`}
              hasClear
              hasSearch
              searchPlaceholder="Search species…"
              isDisabled={selectedSlugs.length >= 4}
              disabledMessage="Remove a species to add another — the comparison holds up to four."
              value={picker || null}
              onChange={(value) => setPicker(value ?? '')}
              options={DATASET.species
                .filter((s) => !selectedSlugs.includes(s.slug))
                .map((s) => ({
                  value: s.slug,
                  label: `${s.scientificName} (${s.commonNames[0]})`,
                }))}
            />
            <Button
              label="Add"
              variant="primary"
              size="sm"
              icon={<Icon icon={Plus} size="sm" />}
              isDisabled={!picker || selectedSlugs.length >= 4}
              onClick={addSpecies}
            />
          </>
        }
      />

      {compared.length > 0 && (
        <div className="atlas-row atlas-compare-chips">
          {compared.map((s) => (
            <span key={s.slug} className="atlas-selected-chip">
              <em className="atlas-latin">{s.scientificName}</em>
              <IconButton
                label={`Remove ${s.scientificName}`}
                icon={<Icon icon="close" size="xsm" />}
                variant="ghost"
                size="sm"
                onClick={() => updateSlugs(selectedSlugs.filter((x) => x !== s.slug))}
              />
            </span>
          ))}
        </div>
      )}

      {compared.length === 0 ? (
        <div className="atlas-empty">
          <Text as="p" color="secondary">
            Select at least one species above to begin comparing profiles.
          </Text>
        </div>
      ) : (
        <div className="atlas-table-card atlas-compare-table">
          <Table density="compact" dividers="rows">
            <TableHeader>
              <TableRow isHeaderRow>
                <TableHeaderCell>Attribute</TableHeaderCell>
                {compared.map((s) => (
                  <TableHeaderCell key={s.id}>
                    <span className="atlas-stack-tight">
                      <AppLink
                        to={`/species/${s.slug}`}
                        className="atlas-compare-head-name"
                      >
                        {s.scientificName}
                      </AppLink>
                      <span className="atlas-result-sub">{s.commonNames[0]}</span>
                    </span>
                  </TableHeaderCell>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow>
                <TableCell className="atlas-cell-strong">Family &amp; WHO Cat</TableCell>
                {compared.map((s) => (
                  <TableCell key={s.id}>
                    <span className="atlas-row">
                      <FamilyBadge family={s.taxonomy.family} />
                      <Badge variant="neutral" label={`Cat ${s.taxonomy.whoCategory}`} />
                    </span>
                  </TableCell>
                ))}
              </TableRow>
              <TableRow>
                <TableCell className="atlas-cell-strong">Venom Types</TableCell>
                {compared.map((s) => (
                  <TableCell key={s.id}>
                    <span className="atlas-row">
                      {s.primaryVenomTypes.map((vt) => (
                        <VenomTypeBadge
                          key={vt}
                          colorToken={venomTypeMap.get(vt)?.colorToken ?? ''}
                          label={venomTypeMap.get(vt)?.shortLabel ?? vt}
                        />
                      ))}
                    </span>
                  </TableCell>
                ))}
              </TableRow>
              <TableRow>
                <TableCell className="atlas-cell-strong">Regions</TableCell>
                {compared.map((s) => (
                  <TableCell key={s.id}>
                    <Text type="supporting" as="span">
                      {s.regions.join(', ')}
                    </Text>
                  </TableCell>
                ))}
              </TableRow>
              <TableRow>
                <TableCell className="atlas-cell-strong">Antivenom Status</TableCell>
                {compared.map((s) => (
                  <TableCell key={s.id}>
                    <span className="atlas-stack-tight">
                      <AntivenomBadge status={s.antivenom.hasEffectiveAntivenom} />
                      <Text type="supporting" as="span">
                        {s.antivenom.coveredByIds.length
                          ? s.antivenom.coveredByIds
                              .map((id) => antivenomMap.get(id)?.name ?? id)
                              .join('; ')
                          : 'None listed'}
                      </Text>
                    </span>
                  </TableCell>
                ))}
              </TableRow>
              <TableRow>
                <TableCell className="atlas-cell-strong">Completeness / Refs</TableCell>
                {compared.map((s) => (
                  <TableCell key={s.id}>
                    <span className="atlas-mono">
                      {s.completeness.score}% · {s.verifiedRefCount}/{s.totalRefCount} verified / secondary
                    </span>
                  </TableCell>
                ))}
              </TableRow>
              <TableRow>
                <TableCell className="atlas-cell-strong">Genome</TableCell>
                {compared.map((s) => (
                  <TableCell key={s.id}>
                    <Text type="supporting" as="span">
                      {s.genome ? `${s.genome.assemblyStatus ?? 'Available'}` : 'Not yet documented'}
                    </Text>
                  </TableCell>
                ))}
              </TableRow>

              {/* Toxin presence matrix */}
              <TableRow className="atlas-compare-group">
                <TableCell colSpan={compared.length + 1}>Toxin Family Matrix</TableCell>
              </TableRow>
              {allToxins.map((tfId) => {
                const tf = toxinMap.get(tfId);
                return (
                  <TableRow key={tfId}>
                    <TableCell>
                      <span className="atlas-stack-tight">
                        <span className="atlas-cell-strong">{tf?.shortName ?? tfId}</span>
                        <Text type="supporting" as="span">
                          {tf?.name}
                        </Text>
                      </span>
                    </TableCell>
                    {compared.map((s) => {
                      const has = s.toxinFamilyIds.includes(tfId);
                      const quant = s.quantified.find((q) => q.toxinFamilyId === tfId);
                      const qText = quant
                        ? quant.percentage !== undefined
                          ? `${quant.percentage}%`
                          : `${quant.minPct ?? '?'}–${quant.maxPct ?? '?'}%`
                        : null;
                      return (
                        <TableCell key={s.id}>
                          {has ? (
                            <Badge
                              variant="green"
                              label={`✓ Present${qText ? ` (${qText})` : ''}`}
                            />
                          ) : (
                            <Text type="supporting" as="span" color="disabled">
                              —
                            </Text>
                          )}
                        </TableCell>
                      );
                    })}
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
