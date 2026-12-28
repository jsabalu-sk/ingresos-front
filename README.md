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

## APIs y variables

Los valores reales **no están en este repositorio**: se piden al responsable del proyecto y se guardan en `.env` (en local) o en
las variables del servidor donde se compila.

```bash
API_TARGET=
GOOGLE_CLIENT_ID=
REFRESH_IN_COOKIE=
```

### `API_TARGET` · API del backend

- **Para qué sirve**: es el servidor con todos los datos: sesión, usuarios, solicitudes, inducciones, garita, archivos y avisos.
- **Qué debe ir**: la dirección del backend con `https://`, sin barra final y sin `/api`.
- **Quién la da**: el equipo de backend.
- **Dónde se usa**: en local y en Cloudflare Pages. En un servidor propio no se lee: la dirección va en la configuración de Nginx
  (`proxy_pass`).

### `GOOGLE_CLIENT_ID` · Inicio de sesión con Google

- **Para qué sirve**: identifica a la aplicación ante Google para mostrar el botón de inicio con Google.
- **Qué debe ir**: el **ID de cliente** OAuth de tipo aplicación web; termina en `.apps.googleusercontent.com`. Es un dato público.
  **Nunca** poner aquí el secreto del cliente.
- **Quién la da**: quien administra el proyecto en Google Cloud (APIs y servicios → Credenciales). Debe ser el mismo que usa el
  backend.
- **Dónde se usa**: al compilar. Es obligatoria: sin ella, la compilación se detiene.

### `REFRESH_IN_COOKIE` · Renovación de la sesión

- **Para qué sirve**: indica cómo entrega el backend el token que renueva la sesión.
- **Qué debe ir**: `true` si lo guarda en una cookie httpOnly; `false`, o vacía, si lo envía en la respuesta.
- **Quién la da**: el equipo de backend.
- **Dónde se usa**: al compilar. Es opcional.

### Servicios que no necesitan variable

- **Avisos del navegador**: la clave pública la entrega el backend; no se configura en el front.
- **Google Fonts**: carga la letra de la web; no necesita clave.

> Las variables que se usan al compilar quedan dentro de los archivos publicados. Si cambian, hay que **volver a compilar**, y no
> deben contener secretos.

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
- Definir las variables de [APIs y variables](#apis-y-variables), incluida `API_TARGET`.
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
