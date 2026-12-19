export type PoemRouteData = {
  v: 1;
  createdAt: number;
  poem: { form: 'quote' | 'couplet' | 'poem'; title: string; verses: string[] };
};

const LINK_LIFETIME = 30 * 60 * 1000;

function toBase64Url(bytes: Uint8Array) {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(value: string) {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - value.length % 4) % 4);
  const binary = atob(base64);
  return Uint8Array.from(binary, char => char.charCodeAt(0));
}

export async function createPoemPath(poem: PoemRouteData['poem']) {
  const record: PoemRouteData = { v: 1, createdAt: Date.now(), poem };
  const source = new TextEncoder().encode(JSON.stringify(record));
  let marker = 'p';
  let content = source;
  if ('CompressionStream' in globalThis) {
    try {
      const stream = new Blob([source]).stream().pipeThrough(new CompressionStream('deflate'));
      content = new Uint8Array(await new Response(stream).arrayBuffer());
      marker = 'z';
    } catch { /* Fall back to plain UTF-8 for browsers without usable compression support. */ }
  }
  const random = new Uint8Array(6);
  crypto.getRandomValues(random);
  const code = Array.from(random, byte => byte.toString(16).padStart(2, '0')).join('');
  return `/s-arab/${code}-${marker}${toBase64Url(content)}`;
}

export async function readPoemPath(pathname: string): Promise<PoemRouteData | null> {
  try {
    const match = pathname.match(/^\/s-arab\/([a-f\d]{12})-([zp])([\w-]+)\/?$/i);
    if (!match) return null;
    const [, , marker, token] = match;
    let bytes = fromBase64Url(token);
    if (marker === 'z') {
      if (!('DecompressionStream' in globalThis)) return null;
      const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate'));
      bytes = new Uint8Array(await new Response(stream).arrayBuffer());
    }
    const record = JSON.parse(new TextDecoder().decode(bytes)) as PoemRouteData;
    if (record.v !== 1 || !Number.isFinite(record.createdAt) || Date.now() - record.createdAt >= LINK_LIFETIME || Date.now() < record.createdAt) return null;
    if (!record.poem || !['quote', 'couplet', 'poem'].includes(record.poem.form) || typeof record.poem.title !== 'string' || !Array.isArray(record.poem.verses) || !record.poem.verses.every(line => typeof line === 'string')) return null;
    return record;
  } catch {
    // Malformed, expired, or unsupported compressed links should resolve as invalid, never leak a browser exception.
    return null;
  }
}

