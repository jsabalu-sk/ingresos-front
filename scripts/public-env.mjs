import { existsSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// Genera src/environments/public-env.ts con las variables públicas de .env (o del entorno del servidor de build).
const envPath = fileURLToPath(new URL('../.env', import.meta.url));
if (existsSync(envPath)) process.loadEnvFile(envPath);

const googleClientId = process.env.GOOGLE_CLIENT_ID?.trim();
if (!googleClientId) throw new Error('Falta GOOGLE_CLIENT_ID en .env (ver .env.example)');

// true = el backend guarda el refresh token en una cookie httpOnly; false (por defecto) = viaja en el JSON.
const refreshInCookie = process.env.REFRESH_IN_COOKIE?.trim().toLowerCase() === 'true';

const outPath = fileURLToPath(new URL('../src/environments/public-env.ts', import.meta.url));
const content = `// Archivo generado por scripts/public-env.mjs desde .env. No editar ni versionar.
export const publicEnv = {
  googleClientId: ${JSON.stringify(googleClientId)},
  refreshInCookie: ${refreshInCookie},
} as const;
`;
writeFileSync(outPath, content);
console.info('[public-env] src/environments/public-env.ts generado');
