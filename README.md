# Sitio Web — Acrílicos 3D Studio

Sitio web corporativo y portafolio interactivo de **Acrílicos 3D Studio** (Pasto, Nariño, Colombia).

## Estructura del proyecto
- `index.html` — Estructura principal de la página.
- `css/styles.css` — Estilos, paleta de marca (fondo oscuro + amarillo LED `#FFD600`) y diseño adaptable a celular/tablet/PC.
- `js/data.js` — Datos de contacto, líneas de producto, 34 fotos de portafolio y 4 videos.
- `js/main.js` — Filtros del portafolio, visor ampliado (lightbox) y cotizador directo a WhatsApp/correo.
- `assets/logos/` — Logos oficiales de Acrílicos 3D Studio.
- `assets/projects/` — 34 fotografías reales optimizadas para carga rápida.
- `assets/videos/` — 4 videos MP4 optimizados de proyectos en acción.

## Cómo verlo en tu computador
Puedes abrir `index.html` directamente con doble clic o servir la carpeta localmente con:
```powershell
npx serve .
```

## Cómo agregar o cambiar fotos y videos
1. Copia la nueva imagen en `assets/projects/` (o video `.mp4` en `assets/videos/`).
2. Agrega una nueva entrada en `js/data.js` dentro de `PORTFOLIO_PROJECTS` o `SHOWCASE_VIDEOS`.

## Cómo publicarlo en internet (gratis)
- **Netlify Drop:** Entra a https://app.netlify.com/drop y arrastra la carpeta `acrilicos-3d-studio`.
- **Vercel / GitHub Pages / Hostinger:** Sube los archivos tal cual; no requiere compilación ni servidor backend.
