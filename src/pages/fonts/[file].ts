import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { webFonts, fontRoot } from '../../lib/editions.mjs';
import type { APIRoute } from 'astro';
export const getStaticPaths = () =>
  webFonts().map(({ file, source }) => ({ params: { file }, props: { source } }));
export const GET: APIRoute = ({ props }) =>
  new Response(new Uint8Array(readFileSync(join(fontRoot, props.source))), {
    headers: { 'Content-Type': 'font/woff2' },
  });
