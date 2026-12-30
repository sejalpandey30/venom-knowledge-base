import { useEffect, useRef, useState } from 'react';
import { useColorMode } from '@/color-mode';
import { buildVenomGraphData, type VenomGraphData } from '@/lib/venom-graph';

interface VenomGraphElement extends HTMLElement {
  graph: VenomGraphData;
}

let componentLoad: Promise<void> | undefined;

function loadGraphComponent(): Promise<void> {
  if (customElements.get('venom-graph')) return Promise.resolve();
  if (!componentLoad) {
    componentLoad = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = `${import.meta.env.BASE_URL}venom-graph/venom-graph.js`;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error('Could not load the knowledge graph component.'));
      document.head.append(script);
    });
  }
  return componentLoad;
}

export function KnowledgeGraphPage() {
  const { mode } = useColorMode();
  const mountRef = useRef<HTMLDivElement>(null);
  const graphRef = useRef<VenomGraphElement | null>(null);
  const modeRef = useRef(mode);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    loadGraphComponent()
      .then(() => {
        if (!active || !mountRef.current) return;
        const graph = document.createElement('venom-graph') as VenomGraphElement;
        graph.graph = buildVenomGraphData();
        graph.setAttribute('views', 'overview,explore,species,antivenoms,profiles,connect,about');
        graph.setAttribute('theme', modeRef.current);
        graphRef.current = graph;
        mountRef.current.replaceChildren(graph);
      })
      .catch((error: unknown) => {
        if (active) {
          setLoadError(
            error instanceof Error ? error.message : 'Could not load the knowledge graph.'
          );
        }
      });

    return () => {
      active = false;
      graphRef.current?.remove();
      graphRef.current = null;
    };
  }, []);

  useEffect(() => {
    modeRef.current = mode;
    graphRef.current?.setAttribute('theme', mode);
  }, [mode]);

  return (
    <section className="venom-graph-page" aria-labelledby="knowledge-graph-heading">
      <h1 id="knowledge-graph-heading" className="atlas-sr-only">
        Venom Knowledge Graph
      </h1>
      {loadError && (
        <p className="atlas-empty" role="alert">
          {loadError}
        </p>
      )}
      <p className="atlas-entry-note">
        Graph links are derived from structured knowledge-base records and are not independent
        confirmation of scientific claims. Publication nodes show recorded citation verification
        status; review the linked source and its verification details in Sources.
      </p>
      <div ref={mountRef} />
    </section>
  );
}
