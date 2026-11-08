import { describe, expect, it } from 'vitest';
import { isTrustedRenderer, validateDevServerUrl } from './security';

describe('privileged IPC origin checks', () => {
  const renderer = 'file:///C:/Nihon/apps/desktop/dist/index.html';

  it('accepts the application document including local hash navigation', () => {
    expect(isTrustedRenderer(renderer, renderer)).toBe(true);
    expect(isTrustedRenderer(`${renderer}#settings`, renderer)).toBe(true);
    expect(isTrustedRenderer('http://127.0.0.1:5173/', 'http://127.0.0.1:5173/')).toBe(true);
  });

  it.each([
    'file:///C:/Nihon/other.html',
    `${renderer}?untrusted=true`,
    'https://example.com/',
    'http://127.0.0.1:5174/',
    'not a URL',
    'javascript:alert(1)',
  ])('rejects unrelated documents: %s', (candidate) => {
    expect(isTrustedRenderer(candidate, renderer)).toBe(false);
  });

  it('rejects another dev port and path', () => {
    expect(isTrustedRenderer('http://127.0.0.1:5174/', 'http://127.0.0.1:5173/')).toBe(false);
    expect(isTrustedRenderer('http://127.0.0.1:5173/other', 'http://127.0.0.1:5173/')).toBe(false);
  });
});

describe('development URL validation', () => {
  it('allows only a loopback development server', () => {
    expect(validateDevServerUrl('http://127.0.0.1:5173')).toBe('http://127.0.0.1:5173/');
  });

  it.each([
    'https://example.com/',
    'http://localhost:5173/',
    'http://user:secret@127.0.0.1:5173/',
    'file:///tmp/index.html',
    'http://127.0.0.1:5173/other',
    'http://127.0.0.1:5173/?remote=true',
  ])('rejects unsafe development locations: %s', (value) => {
    expect(() => validateDevServerUrl(value)).toThrow();
  });
});
