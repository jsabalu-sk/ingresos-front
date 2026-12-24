// Reenvía /api/* al backend (API_TARGET). Cloudflare Pages exige esta carpeta y este nombre de archivo.
export async function onRequest({ request, env }) {
  const target = env.API_TARGET?.trim().replace(/\/+$/, '');
  if (!target) return Response.json({ message: 'Falta API_TARGET en el servidor' }, { status: 500 });

  const { pathname, search } = new URL(request.url);
  const forwarded = new Request(target + pathname + search, request);
  forwarded.headers.delete('host');
  try {
    return await fetch(forwarded, { redirect: 'manual' });
  } catch {
    return Response.json({ message: 'No se pudo conectar con el servidor' }, { status: 502 });
  }
}
