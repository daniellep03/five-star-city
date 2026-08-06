import '@testing-library/jest-dom/vitest';
import { afterEach, expect } from 'vitest';
import { cleanup } from '@testing-library/react';
import { toHaveNoViolations } from 'jest-axe';

// Register the axe matcher and jsdom DOM matchers for all tests.
expect.extend(toHaveNoViolations);

afterEach(() => {
  cleanup();
});
