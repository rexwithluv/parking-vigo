# Parking-Vigo | Plazas Libres en Tiempo Real

![Svelte](https://img.shields.io/badge/sveltekit-%23f1413d.svg?style=for-the-badge&logo=svelte&logoColor=white)
![TypeScript](https://img.shields.io/badge/typescript-%23007ACC.svg?style=for-the-badge&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/tailwindcss-%2338B2AC.svg?style=for-the-badge&logo=tailwind-css&logoColor=white)
![JSON](https://img.shields.io/badge/JSON-%23000000.svg?style=for-the-badge&logo=json)

Una aplicación web para consultar la ocupación y el número de plazas libres en varios parkings principales de la ciudad de Vigo, Galicia. Esta aplicación toma los datos públicos del sitio web oficial del [Ayuntamiento de Vigo](https://datos-ckan.vigo.org/dataset/t-parking-real/resource/2b58ebc4-5a74-4ddc-bbfb-2376530390c3) y los muestra de forma más amigable.

El proyecto está desplegado y es accesible en la siguiente URL -> **[https://rexwithluv.dev/parking-vigo](https://rexwithluv.dev/parking-vigo)**

## Qué hace

- Muestra las plazas libres y la ocupación de los parkings que publican datos en tiempo real, con un color y un texto según lo lleno que esté (no solo el color).
- Junta los dos conjuntos de datos del Concello (`parkings-ocupacion.json` y `aparcamientos-od.json`) por su identificador, así que cada parking sale una sola vez y con su dirección, teléfono y web.
- Botón **Cómo llegar** en cada parking, que abre la ruta en Google Maps.
- Vista de **mapa (beta)** con las plazas libres de cada parking, como complemento a la lista. Usa teselas de OpenStreetMap y solo se cargan si abres el mapa.
- Avisa si el Concello lleva un rato sin publicar datos nuevos o si no se han podido descargar.
- Se actualiza cada minuto (y deja de pedir datos con la pestaña en segundo plano).
- Modo oscuro según el sistema y se puede instalar en el móvil como app (PWA). Sin modo sin conexión a propósito: sin red, la ocupación de hace un rato engaña más que ayuda.

## Uso y Desarrollo

Necesitas Node 24 (`.nvmrc`).

```bash
npm ci
npm run dev
```

La aplicación estará disponible en `http://localhost:5173`. Antes de subir cambios:

```bash
npm run lint && npm run check && npm test
```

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

## Roadmap

- Sacar el mapa de beta: valorar teselas propias o de un proveedor con mejor política de uso que los servidores de OpenStreetMap.
- Ordenar por cercanía usando la ubicación del dispositivo.
