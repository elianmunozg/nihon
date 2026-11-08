/** Only the exact application document may call privileged IPC. Hash routes are local. */
export function isTrustedRenderer(candidate: string, rendererUrl: string): boolean {
  try {
    const actual = new URL(candidate);
    const expected = new URL(rendererUrl);
    if (!['file:', 'http:'].includes(expected.protocol)) return false;
    return (
      actual.protocol === expected.protocol &&
      actual.host === expected.host &&
      actual.pathname === expected.pathname &&
      actual.search === expected.search &&
      actual.username === '' &&
      actual.password === ''
    );
  } catch {
    return false;
  }
}

export function validateDevServerUrl(value: string): string {
  const url = new URL(value);
  if (
    url.protocol !== 'http:' ||
    url.hostname !== '127.0.0.1' ||
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    url.pathname !== '/'
  ) {
    throw new Error('The development renderer must use an http://127.0.0.1:<port>/ origin.');
  }
  return url.href;
}
