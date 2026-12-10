import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// Carga .env (si existe) para tomar la URL del backend sin tocar código.
const envPath = fileURLToPath(new URL('.env', import.meta.url));
if (existsSync(envPath)) process.loadEnvFile(envPath);

const target = process.env.API_TARGET;
if (!target) throw new Error('Falta API_TARGET en .env (ver .env.example)');

export default {
  '/api': {
    target,
    secure: true,
    changeOrigin: true,
    // Si el backend usa cookies (ej. refresco), que el navegador las acepte en localhost.
    cookieDomainRewrite: { '*': '' },
    logLevel: 'info',
    headers: { 'ngrok-skip-browser-warning': 'true' },
  },
};
