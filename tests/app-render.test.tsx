import { describe, expect, it, beforeAll } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { OverviewPage } from '@/pages/OverviewPage';
import { ExplorerPage } from '@/pages/ExplorerPage';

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
