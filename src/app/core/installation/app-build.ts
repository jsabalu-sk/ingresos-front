const ENTRY_FILES = /\b(?:main|styles)-[\w-]+\.(?:js|css)\b/g;

/** Identifica la versión publicada por los nombres con hash de sus archivos; vacío si no los hay (desarrollo). */
export function appBuild(html: string): string {
  return [...new Set(html.match(ENTRY_FILES) ?? [])].sort().join(' ');
}
