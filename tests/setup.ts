import '@testing-library/jest-dom/vitest';
import dataset from '../src/data/generated/dataset.json';
import { loadDataset } from '@/lib/dataset';

await loadDataset(() => Promise.resolve(dataset));
