import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fonts, fontRoot } from '../../lib/editions.mjs';
import type { APIRoute } from 'astro';
export const getStaticPaths = () => fonts.map((file) => ({ params: { file } }));
export const GET: APIRoute = ({ params }) =>
  new Response(new Uint8Array(readFileSync(join(fontRoot, params.file!))), {
    headers: { 'Content-Type': 'font/woff2' },
  });
