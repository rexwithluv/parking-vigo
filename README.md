# Parking Vigo: plazas libres en tiempo real

![Svelte](https://img.shields.io/badge/sveltekit-%23f1413d.svg?style=for-the-badge&logo=svelte&logoColor=white)
![TypeScript](https://img.shields.io/badge/typescript-%23007ACC.svg?style=for-the-badge&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/tailwindcss-%2338B2AC.svg?style=for-the-badge&logo=tailwind-css&logoColor=white)
![JSON](https://img.shields.io/badge/JSON-%23000000.svg?style=for-the-badge&logo=json)

Una web para saber cuántas plazas libres quedan en los parkings de Vigo. Toma los [datos abiertos del Concello de Vigo](https://datos-ckan.vigo.org/dataset/t-parking-real) y los muestra de forma más clara, pensada sobre todo para el móvil.

Está publicada en **[rexwithluv.dev/parking-vigo](https://rexwithluv.dev/parking-vigo)**.

## Qué hace

- Muestra las plazas libres y la ocupación de los parkings que publican datos en tiempo real, con un color y un texto según lo lleno que esté (no solo el color).
- Junta los dos conjuntos de datos del Concello (`parkings-ocupacion.json` y `aparcamientos-od.json`) por su identificador, así que cada parking sale una sola vez y con su dirección, teléfono y web.
- Botón **Cómo llegar** en cada parking, que abre la ruta en Google Maps o en Apple Maps (se elige en el pie).
- **Ordenar por cercanía** si lo pides con el botón: la ubicación se usa solo en el navegador para calcular la distancia a cada parking, no se envía ni se guarda.
- **Buscar un sitio** (calle, plaza, lugar de Vigo) para ordenar los parkings por cercanía a él y verlo en el mapa. La búsqueda la hace [Nominatim](https://nominatim.org/), el buscador de OpenStreetMap: recibe solo el texto buscado, y solo al pulsar Buscar, como pide su [política de uso](https://operations.osmfoundation.org/policies/nominatim/).
- **Favoritos** con una estrella: salen siempre arriba y se guardan solo en el navegador.
- Vista de **mapa (beta)** con las plazas libres de cada parking, como complemento a la lista. Los que se tapan se agrupan con la suma de plazas libres. Al tocar un parking se ven sus plazas, la barra de ocupación y el porcentaje, y con «Mi ubicación» te marca en el mapa y te sigue mientras lo tengas abierto (solo si lo pides, sin guardarlo ni enviarlo). Usa teselas de OpenStreetMap y solo se cargan si abres el mapa.
- Avisa si el Concello lleva un rato sin publicar datos nuevos o si no se han podido descargar.
- Se actualiza cada minuto (y deja de pedir datos con la pestaña en segundo plano).
- En castellano y en gallego (`/parking-vigo/gl/`), con un enlace arriba para cambiar de idioma. Los textos están en `src/lib/i18n.ts`.
- Tema claro u oscuro: por defecto el del sistema, y en el pie se puede elegir a mano (solo entonces se guarda la elección en el navegador). Se puede instalar en el móvil como app. No funciona sin conexión a propósito: sin red, la ocupación de hace un rato engaña más que ayuda.
- Accesible (WCAG AA): contraste comprobado en los tests y revisión automática con axe en las pruebas E2E.

## Desarrollo

Necesitas Node 24 (`.nvmrc`).

```bash
npm ci
npm run dev
```

La aplicación estará disponible en `http://localhost:5173`. Antes de subir cambios:

```bash
npm run lint && npm run check && npm test
```

Las pruebas de extremo a extremo (Playwright) compilan la web con la ruta `/parking-vigo` y la prueban en un móvil simulado, con los datos del Concello sacados de `e2e/fixtures/`. Incluyen una revisión automática de accesibilidad (axe, WCAG AA) en tema claro y oscuro:

```bash
npx playwright install chromium   # solo la primera vez
npm run test:e2e
```

En cada PR, el CI pasa las comprobaciones rápidas y, en paralelo, construye la imagen Docker, la arranca como en el clúster y lanza estas mismas pruebas contra ella.

## Despliegue

Cada push a `main` (normalmente al fusionar una PR) lanza `.github/workflows/release.yaml`:

1. Comprueba lint, tipos y tests.
2. **semantic-release** calcula la versión a partir de los [Conventional Commits](https://www.conventionalcommits.org/es/) (`feat` → minor, `fix`/`perf` → patch), actualiza el `CHANGELOG.md` y crea el release en GitHub.
3. Publica la imagen `ghcr.io/rexwithluv/parking-vigo:<versión>` (y `latest`).
4. Actualiza la etiqueta de la imagen en `k8s/deployment.yaml` con un commit del bot.

Después, en el clúster:

```bash
git pull
kubectl apply -k .
```

La imagen compila la web con `BASE_PATH=/parking-vigo` y la sirve con nginx sin root en el puerto 8080, así que el Ingress no necesita quitar el prefijo. Para probarla en local:

```bash
docker build -t parking-vigo .
docker run --rm -p 8080:8080 parking-vigo
```

Y abre `http://localhost:8080/parking-vigo/`.

## Datos

Fuente de los datos: [Concello de Vigo](https://datos.vigo.org), con licencia Open Data Commons Attribution. La web junta la ocupación y la ficha de cada parking, da formato a las direcciones y oculta las lecturas que llevan más de dos horas sin actualizarse. Los ficheros de `e2e/fixtures/` son una copia de esos datos para las pruebas. Esta web no es del Concello ni está respaldada por él.

## Roadmap

Lo pendiente está en las [issues](https://github.com/rexwithluv/parking-vigo/issues). Lo más próximo: sacar el mapa de beta.
