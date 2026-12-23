import type { CompiledSpecies, Reference } from '@/schemas';

export const SYNONYMS: Record<string, string[]> = {
  'three-finger': ['3ftx'],
  'three finger': ['3ftx'],
  neurotoxin: ['3ftx', 'neurotoxic', 'α-neurotoxin', 'bungarotoxin', 'dendrotoxin'],
  cytotoxin: ['3ftx', 'cytotoxic'],
  phospholipase: ['pla2'],
  metalloproteinase: ['svmp'],
  metalloprotease: ['svmp'],
  'serine protease': ['svsp'],
  'serine proteinase': ['svsp'],
  lectin: ['ctl', 'snaclec'],
  antivenin: ['antivenom'],
  cobra: ['naja', 'ophiophagus'],
  viper: ['viperidae', 'echis', 'daboia', 'bitis', 'bothrops', 'hypnale', 'calloselasma'],
  krait: ['bungarus'],
  'sea snake': ['hydrophis'],
  rattlesnake: ['crotalus'],
  taipan: ['oxyuranus'],
  'pit viper': ['crotalinae', 'bothrops', 'hypnale', 'calloselasma'],
  'brown snake': ['pseudonaja'],
  spitting: ['nigricollis'],
  mamba: ['dendroaspis'],
  spider: ['araneae', 'ick'],
  scorpion: ['scorpiones', 'ick', 'natx'],
  'cone snail': ['conidae', 'conotoxin'],
  jellyfish: ['chironex', 'cftx', 'cubozoa'],
  octopus: ['hapalochlaena', 'ttx', 'tetrodotoxin'],
  'blue-ringed': ['hapalochlaena', 'ttx', 'tetrodotoxin'],
  tetrodotoxin: ['ttx', 'hapalochlaena'],
  'gila monster': ['heloderma', 'exendin'],
  exenatide: ['exendin', 'heloderma'],
  honeybee: ['apis', 'melittin', 'hymenoptera'],
  bee: ['apis', 'melittin', 'hymenoptera'],
  melittin: ['apis', 'hymenoptera'],
  boomslang: ['dispholidus', 'colubridae'],
  'black widow': ['latrodectus', 'latrotoxin'],
  'funnel-web': ['atrax', 'natx', 'hexatoxin'],
  'tiger snake': ['notechis'],
  cottonmouth: ['agkistrodon'],
  copperhead: ['agkistrodon', 'contortrix'],
  gaboon: ['bitis', 'gabonica'],
  'inland taipan': ['oxyuranus', 'microlepidotus'],
  'malayan krait': ['bungarus', 'candidus'],
  'chinese cobra': ['naja', 'atra'],
  'egyptian cobra': ['naja', 'haje'],
  'brown recluse': ['loxosceles', 'reclusa', 'smased', 'dermonecrotic'],
  'recluse': ['loxosceles', 'smased'],
  smased: ['loxosceles', 'sphingomyelinase', 'pld'],
  'wandering spider': ['phoneutria', 'nigriventer'],
  redback: ['latrodectus', 'hasselti', 'latrotoxin'],
  deathstalker: ['leiurus', 'quinquestriatus', 'chlorotoxin'],
  chlorotoxin: ['leiurus', 'cltx'],
  'bark scorpion': ['centruroides', 'sculpturatus', 'anascorp'],
  irukandji: ['carukia', 'barnesi'],
  'beaded lizard': ['heloderma', 'horridum', 'exendin'],
  hornet: ['vespa', 'mandarinia', 'hymenoptera'],
  'fire ant': ['solenopsis', 'invicta', 'hymenoptera'],
  'poison frog': ['phyllobates', 'terribilis', 'batrachotoxin', 'amphibian'],
  batrachotoxin: ['phyllobates', 'terribilis', 'btx'],
  stonefish: ['synanceia', 'verrucosa', 'stonustoxin'],
  stonustoxin: ['synanceia', 'sntx', 'macpf'],
  ziconotide: ['conus', 'magus', 'prialt', 'conotoxin'],
  ld50: ['toxicology', 'lethal'],
  'hundred-pace': ['deinagkistrodon', 'acutus'],
  lancehead: ['bothrops', 'atrox', 'asper'],
};

export function expandQueryTerms(raw: string): string[] {
  const ql = raw.toLowerCase().trim();
  if (!ql) return [];
  const base = ql.split(/\s+/).filter(Boolean);
  const extras: string[] = [];
  for (const [phrase, mapped] of Object.entries(SYNONYMS)) {
    if (ql.includes(phrase)) {
      extras.push(...mapped);
    }
  }
  return Array.from(new Set([...base, ...extras]));
}

export function buildSpeciesSearchText(
  s: CompiledSpecies,
  refs: Record<string, Reference>
): string {
  const paperText = s.paperRefs
    .map((p) => {
      const r = refs[p.refId];
      return r ? `${r.title} ${r.authors.join(' ')} ${r.journal ?? ''} ${r.pmid ?? ''} ${r.pmcid ?? ''} ${r.doi ?? ''}` : '';
    })
    .join(' • ');

  return [
    s.summary,
    s.distribution.text,
    s.genome?.text ?? '',
    s.clinical?.summary ?? '',
    ...(s.clinical?.symptoms ?? []),
    s.toxicology?.venomYield ?? '',
    s.toxicology?.estimatedHumanLethalDose ?? '',
    s.toxicology?.untreatedMortality ?? '',
    ...(s.toxicology?.ld50.map((l) => `${l.value} ${l.route ?? ''} ${l.model ?? ''}`) ?? []),
    s.iucnStatus ?? '',
    ...s.notableToxins,
    ...s.composition.map((c) => `${c.population}: ${c.finding}`),
    ...s.antivenom.notes.map((n) => n.text),
    paperText,
  ]
    .filter(Boolean)
    .join(' • ');
}

export function scoreSpecies(
  s: CompiledSpecies,
  terms: string[],
  refs: Record<string, Reference>
): { score: number; snippet: string } {
  if (!terms.length) return { score: 1, snippet: '' };
  const sci = s.scientificName.toLowerCase();
  const com = s.commonNames.join(' ').toLowerCase();
  const fam = `${s.taxonomy.family} ${s.taxonomy.subfamily ?? ''} ${s.venomGroup}`.toLowerCase();
  const tox = `${s.toxinFamilyIds.join(' ')} ${s.primaryVenomTypes.join(' ')}`.toLowerCase();
  const reg = s.regions.join(' ').toLowerCase();
  const body = buildSpeciesSearchText(s, refs);
  const bodyLow = body.toLowerCase();

  let score = 0;
  for (const t of terms) {
    if (sci.includes(t)) score += 6;
    if (com.includes(t)) score += 5;
    if (tox.includes(t)) score += 3;
    if (fam.includes(t)) score += 3;
    if (reg.includes(t)) score += 2;
    if (bodyLow.includes(t)) score += 1;
  }

  let snippet = '';
  if (score > 0) {
    for (const t of terms) {
      const idx = bodyLow.indexOf(t);
      if (idx > -1) {
        const start = Math.max(0, idx - 42);
        const end = Math.min(body.length, idx + 96);
        snippet = `${start > 0 ? '…' : ''}${body.slice(start, end)}${end < body.length ? '…' : ''}`;
        break;
      }
    }
  }
  return { score, snippet };
}

/**
 * Safe text-splitting highlighter: never manipulates HTML strings,
 * so escaped entities (&amp;, &lt;, &gt;, &quot;) are never corrupted.
 */
export function splitHighlightParts(
  text: string,
  terms: string[]
): Array<{ text: string; match: boolean }> {
  const usable = terms
    .filter((t) => t.trim().length >= 2)
    .sort((a, b) => b.length - a.length);
  if (!usable.length || !text) return [{ text, match: false }];

  const escaped = usable.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const regex = new RegExp(`(${escaped.join('|')})`, 'gi');
  const parts = text.split(regex);
  const lowerSet = new Set(usable.map((t) => t.toLowerCase()));
  return parts
    .filter((p) => p.length > 0)
    .map((p) => ({
      text: p,
      match: lowerSet.has(p.toLowerCase()),
    }));
}
