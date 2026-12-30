import { describe, expect, it, beforeAll } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { OverviewPage } from '@/pages/OverviewPage';
import { ExplorerPage } from '@/pages/ExplorerPage';
import { SpeciesProfileView } from '@/components/SpeciesProfileView';
import { WorldMap } from '@/components/WorldMap';
import { DATASET } from '@/lib/dataset';

beforeAll(() => {
  if (!window.matchMedia) {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: (query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => false,
      }),
    });
  }
  if (!globalThis.ResizeObserver) {
    globalThis.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver;
  }
});

describe('OverviewPage render smoke test', () => {
  it('renders the Overview dashboard, KPIs, map, and charts without crashing', () => {
    render(
      <MemoryRouter>
        <OverviewPage />
      </MemoryRouter>
    );
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: /Venom & Antivenom Knowledge Dashboard/i,
      })
    ).toBeInTheDocument();
    expect(screen.getByText(/Global Species Distribution/i)).toBeInTheDocument();
    expect(screen.getByText(/Reviewed Venom Proteins/i)).toBeInTheDocument();
  }, 20000);
});

describe('ExplorerPage render smoke test', () => {
  it('renders species cards and opens a species profile without crashing', () => {
    render(
      <MemoryRouter initialEntries={['/explorer?species=naja-naja']}>
        <ExplorerPage />
      </MemoryRouter>
    );
    expect(screen.getByRole('heading', { level: 2, name: 'Naja naja' })).toBeInTheDocument();
  });
});

describe('SpeciesProfileView duplicate content', () => {
  it('does not repeat profile distribution facts or duplicate the section jump label', () => {
    const cases = [
      {
        slug: 'c-barnesi',
        fact: 'Carukia barnesi is an extremely venomous box jellyfish found near Australia.',
      },
      {
        slug: 't-serrulatus',
        fact: 'It is native to Brazil, and its venom is extremely toxic.',
      },
      {
        slug: 'h-horridum',
        fact: 'The Mexican beaded lizard (Heloderma horridum) or beaded lizard is a species of venomous lizard in the family Helodermatidae, one of the two species of venomous beaded lizards found principally in Mexico and southern Guatemala.',
      },
    ];

    for (const { slug, fact } of cases) {
      const species = DATASET.species.find((entry) => entry.slug === slug);
      if (!species) throw new Error(`Expected ${slug} in the dataset`);

      const { container, unmount } = render(<SpeciesProfileView species={species} />);
      expect(container.textContent?.split(fact).length).toBe(2);

      if (slug === 'c-barnesi') {
        const sectionLabels = [...container.querySelectorAll('.atlas-toc button')].map((button) =>
          button.textContent?.trim()
        );
        expect(sectionLabels.filter((label) => label === 'Natural History')).toHaveLength(1);
        expect(sectionLabels.filter((label) => label === 'Extended Natural History')).toHaveLength(1);
      }

      unmount();
    }
  });

  it('shows the reviewed UniProt count only with its external database link', () => {
    const species = DATASET.species.find(
      (entry) => (entry.uniprotData?.reviewedVenomProteins ?? 0) > 0
    );
    if (!species?.uniprotData) throw new Error('Expected a species with reviewed UniProt proteins');

    const count = species.uniprotData.reviewedVenomProteins;
    render(<SpeciesProfileView species={species} />);

    expect(screen.queryByText(`UniProt: ${count} reviewed`)).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: `UniProt Tox-Prot (${count} reviewed)` })).toBeInTheDocument();
  });
});

describe('WorldMap data updates', () => {
  it('updates overlapping country counts when a species is added', () => {
    const india = DATASET.regions.find((region) => region.label === 'India')!;
    const southAsia = DATASET.regions.find((region) => region.label === 'South Asia')!;
    const source = DATASET.species[0];
    const species = [
      { ...source, id: 'map-species-one', slug: 'map-species-one', regions: ['India'] },
      { ...source, id: 'map-species-two', slug: 'map-species-two', regions: ['South Asia'] },
    ];

    const { rerender } = render(<WorldMap species={species} regions={[india, southAsia]} />);
    const hasCountryTitle = (title: string) =>
      [...document.querySelectorAll('svg title')].some((element) => element.textContent === title);
    expect(hasCountryTitle('India: 2 documented species')).toBe(true);

    rerender(
      <WorldMap
        species={[
          ...species,
          { ...source, id: 'map-species-three', slug: 'map-species-three', regions: ['India'] },
        ]}
        regions={[india, southAsia]}
      />
    );
    expect(hasCountryTitle('India: 3 documented species')).toBe(true);
  });
});
