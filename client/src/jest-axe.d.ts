// jest-axe v9 ships no type declarations. This ambient module declaration lets
// TypeScript resolve it (as `any`) so the a11y tests typecheck.
declare module 'jest-axe';
