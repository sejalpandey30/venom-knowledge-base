import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@astryxdesign/core/reset.css';
import '@astryxdesign/core/astryx.css';
import '@/theme.css';
import '@/styles/index.css';
import { loadDataset } from '@/lib/dataset';

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('Could not find the application root element.');

const root = createRoot(rootElement);

void Promise.all([loadDataset(), import('./App')])
  .then(([, { default: App }]) => {
    rootElement.removeAttribute('aria-busy');
    root.render(
      <StrictMode>
        <App />
      </StrictMode>
    );
  })
  .catch((error: unknown) => {
    console.error('Failed to load the application.', error);
    rootElement.removeAttribute('aria-busy');
    root.render(
      <p role="alert">
        The knowledge base could not load. Please refresh the page to try again.
      </p>
    );
  });
