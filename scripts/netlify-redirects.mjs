import { existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Genera dist/.../browser/_redirects para Netlify: /api al backend (API_TARGET) y el resto a index.html (SPA).
// En Cloudflare Pages no hace falta: /api lo atiende functions/ y las rutas de la SPA van solas a index.html.
if (process.env.CF_PAGES) process.exit(0);

const envPath = fileURLToPath(new URL('../.env', import.meta.url));
if (existsSync(envPath)) process.loadEnvFile(envPath);

const outDir = fileURLToPath(new URL('../dist/ingresos-multi-front/browser/', import.meta.url));
if (!existsSync(outDir)) throw new Error(`[netlify-redirects] No existe ${outDir}: ejecuta antes ng build`);

const target = process.env.API_TARGET?.trim().replace(/\/+$/, '');
const lines = [];
if (target) lines.push(`/api/*  ${target}/api/:splat  200!`);
else console.warn('[netlify-redirects] Sin API_TARGET: /api no se redirigirá al backend');
lines.push('/*  /index.html  200');

writeFileSync(join(outDir, '_redirects'), lines.join('\n') + '\n');
console.info('[netlify-redirects] _redirects generado');
