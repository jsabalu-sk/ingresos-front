# ingresa · Front

Portal web para gestionar el ingreso de personas a las sedes de una empresa: solicitudes de ingreso, inducciones, control en
garita y configuración. Atiende a varias empresas y se puede instalar en el celular.

Está hecho con Angular 22, TypeScript y Tailwind CSS 4. Al compilar genera **archivos estáticos**: el servidor no necesita
Node para funcionar, solo para compilar.

## Instalar y ejecutar en local

Requiere **Node 24** (ver `.node-version`).

```bash
npm ci
cp .env.example .env   # y completar los valores
npm start              # http://localhost:4200
```

En local, `/api` se redirige al backend indicado en `API_TARGET`. Si cambias `.env`, reinicia `npm start`.

## Variables

| Variable            | Se usa al                               | Obligatoria   | Para qué                                                            |
| ------------------- | --------------------------------------- | ------------- | ------------------------------------------------------------------- |
| `GOOGLE_CLIENT_ID`  | Compilar                                | Sí            | Inicio de sesión con Google. Sin ella, la compilación se detiene    |
| `REFRESH_IN_COOKIE` | Compilar                                | No (`false`)  | `true` si el backend guarda el refresh token en una cookie httpOnly |
| `API_TARGET`        | Ejecutar en local y en Cloudflare Pages | Según el caso | URL del backend, sin `/api` al final                                |

- Se leen de `.env` o de las variables del entorno donde se compila. `.env` no se sube al repositorio.
- Lo que se usa al compilar queda dentro de los archivos: si cambia, hay que **volver a compilar**. No debe contener secretos.

## Comandos

| Comando                     | Qué hace                                                       |
| --------------------------- | -------------------------------------------------------------- |
| `npm start`                 | Servidor de desarrollo                                         |
| `npm run build`             | Compila para producción en `dist/ingresos-multi-front/browser` |
| `npm test -- --watch=false` | Ejecuta las pruebas una vez                                    |
| `npm run lint`              | Revisa el estilo del código                                    |

## Publicar

```bash
npm ci
npm run build
```

Se publica el contenido de `dist/ingresos-multi-front/browser`. El servidor debe cumplir lo siguiente:

1. **Rutas internas**: lo que no sea un archivo responde `index.html`. Si no, recargar `/inicio` da 404.
2. **`/api`**: se reenvía al backend **conservando `/api`** en la ruta (`/api/users` → `{backend}/api/users`). El front siempre
   llama a su propio dominio.
3. **HTTPS**: sin él no funcionan la cámara de Garita, los avisos, la instalación en el celular ni el inicio con Google.
4. **Archivos grandes**: aceptar envíos de al menos 50 MB, el máximo que permite el front por documento.
5. **Caché**: `index.html` y `sw.js` sin caché, para que los usuarios reciban cada versión nueva.

### En un servidor con Nginx

Ejemplo de referencia, **sin probar en un servidor real**. Cambia el dominio, las rutas y la dirección del backend.

```nginx
server {
  listen 443 ssl;
  server_name ingresos.ejemplo.com;

  ssl_certificate     /ruta/al/certificado.pem;
  ssl_certificate_key /ruta/a/la/clave.pem;

  root /var/www/ingresos-front;
  index index.html;
  client_max_body_size 55m;

  # Sin barra ni ruta al final de proxy_pass: así se conserva /api.
  location /api/ {
    proxy_pass https://backend.ejemplo.com;
    proxy_set_header Host backend.ejemplo.com;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_ssl_server_name on;
  }

  location = /index.html { add_header Cache-Control "no-cache"; }
  location = /sw.js      { add_header Cache-Control "no-cache"; }

  location / {
    try_files $uri $uri/ /index.html;
  }
}

server {
  listen 80;
  server_name ingresos.ejemplo.com;
  return 301 https://$host$request_uri;
}
```

El lector de códigos de Garita usa un archivo `.wasm`, que debe servirse con el tipo `application/wasm`.

### En Cloudflare Pages

- Comando: `npm run build`. Carpeta de salida: `dist/ingresos-multi-front/browser`.
- Definir las variables de la tabla, incluida `API_TARGET`.
- `functions/` reenvía `/api` al backend. Solo la usa Cloudflare; en otro servidor se ignora.

### Al estrenar un dominio

- Autorizarlo en Google Cloud (orígenes de JavaScript del cliente OAuth).
- Actualizar en el backend el enlace del correo para recuperar la contraseña:
  `https://{dominio}/auth/nueva-contrasena?token={token}`.
- Quien tenga la app instalada desde otro dominio debe instalarla de nuevo.

### Comprobar que quedó bien

- [ ] Recargar `/inicio` no da 404.
- [ ] `/api/auth/me` sin sesión responde 401 y no una página web.
- [ ] Se puede entrar con correo y con Google.
- [ ] La cámara abre en Garita.
- [ ] Se puede subir y abrir un documento.

## Organización del código

| Carpeta            | Contenido                                                                 |
| ------------------ | ------------------------------------------------------------------------- |
| `src/app/core`     | Sesión, empresa activa, conexión con el backend, permisos y configuración |
| `src/app/shared`   | Componentes y utilidades que se reutilizan                                |
| `src/app/layout`   | Menú, barra superior y estructura de las páginas                          |
| `src/app/features` | Un módulo por área: solicitudes, inducciones, garita, usuarios…           |
| `src/environments` | Configuración de desarrollo y de producción                               |
| `src/styles`       | Colores y estilos compartidos                                             |
| `public`           | Iconos, imágenes y archivos de la app instalable                          |
| `functions`        | Reenvío de `/api` en Cloudflare Pages                                     |
| `scripts`          | Genera la configuración pública a partir de las variables                 |
