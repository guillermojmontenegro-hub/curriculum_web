# PáginaCurriculum (Blood)

Transcripción en **Blood** del sitio Next.js original
(`/mnt/ssd_storage/ParaAgentes/PaginaCurriculum`, CV/portfolio de Guillermo J.
Montenegro): un generador de sitio estático escrito íntegramente en Blood, sin
Node ni framework de servidor.

## Uso

```sh
blood run      # genera el sitio en out/ (limpia y recrea out/ cada vez)
blood test     # 37 tests
blood check    # type-check
blood lint     # linter (0 findings)
```

Para previsualizar el sitio generado:

```sh
python3 -m http.server 8000 --directory out
```

Los 301 de `/articulos` → `/articulos/` son esperados (redirección de
trailing slash del servidor HTTP, igual que el original servido por Next).

## Estructura

| Ruta | Contenido |
|---|---|
| `main.blood` | Pipeline del generador: limpieza de `out/`, copia de assets, render de páginas ES+EN, 404/sitemap/robots |
| `templates.blood` | Shell HTML (`html_document` + struct `PageMeta`) y plantillas de home, artículos, detalle, consultoría, 404, sitemap, robots |
| `articles.blood` | Parser de frontmatter, render Markdown (`md` paquete, flavor GFM), reescritura de URLs de assets |
| `i18n.blood` | Diccionario ES/EN de la UI |
| `locale.blood` | Rutas por locale (`locale_url`, `strip_en_prefix`, toggle) |
| `profile.blood` | Carga de `content/profile/profile.{es,en}.json` |
| `formatters.blood` | Fechas es-AR/en-US sin ICU (tablas de meses manuales) |
| `fsx.blood` | Helpers de filesystem: `copy_tree`, `copy_static_assets`, `copy_article_assets`, `copy_optional_wasm`, `reset_out`, `write_page` |
| `content/` | Perfiles JSON (copiados del original) |
| `Articulos/` | Los 7 artículos del original (markdown + imágenes de preview) |
| `public/` | Assets del original: fuentes, CVs en PDF, imágenes |
| `static/css/` | globals.css, portfolio.css, motion.css (copiados del original) + wasm-bg.css (nuevo) |
| `static/js/` | Interactividad portada a JS vanilla: theme, menu, local-time, motion, articles-explorer, expertise-explorer, wasm-bg |
| `docs/wasm-background.md` | Contrato para enchufar la animación WASM de fondo futura |
| `out/` | Salida generada (ignora por git) |

## Fidedignidad verificada

- **Markdown**: el HTML de cada artículo es estructuralmente idéntico al
  render del original (`marked` 18.0.0, `gfm: true, breaks: false`), salvo
  diferencias de serialización invisibles (`<br />` vs `<br>`, `&#39;` vs `'`,
  whitespace entre bloques). Verificado comparando tokens de los 7 artículos.
- **Valores numéricos del original reproducidos exactamente**: delays y
  números de los exploradores (`0{index+1}`, `--delay: ${index*80}ms`,
  `index*90`/`index*100` en consultoría/proceso).
- **i18n**: diccionario ES/EN completo; `<html lang>` refleja el locale;
  fechas formateadas es-AR/en-US.

## Desviaciones documentadas frente al original

1. **Inglés bajo `/en/...`** en lugar de `?lang=en`: el original cambia de
   idioma con un query param en runtime; en hosting estático puro cada idioma
   es una ruta. El toggle enlaza al espejo del otro locale.
2. **Assets de artículos en `/assets/articles/<slug>/<ruta>`** en lugar de
   `/api/article-asset/<slug>/<ruta>` (el original tiene un API route; el
   generador estático copia los archivos).
3. **Artículo sin preview → se omite el `<img>`** en la grilla (el original
   asumía preview presente; mejora defensiva).
4. **`sitemap.xml` solo incluye URLs ES** (raíz + `/en/` omitido), igual que
   el sitemap del original.
5. **El asunto del `mailto` de consultoría está codificado en español en
   ambos locales** (fiel al original; el texto visible sí se traduce).
6. **CSS sin `@import "tailwindcss"`**: verificado que el TSX original no usa
   ninguna utility de Tailwind; se agregó un bloque `@font-face` para las
   fuentes servidas desde `/assets/fonts/*.woff2`.
7. **`hero-spotlight.tsx` del original no se portó** (no se usa en ninguna
   página del original).
8. **404 estático en español** (`404.html` en la raíz): los hosting estáticos
   lo sirve para rutas inexistentes; el original genera el 404 por idioma.

## Fondo WASM (líquido con gravedad)

Cada página lleva `<canvas id="wasm-bg">` + loader `static/js/wasm-bg.js` con
degradación suave. El módulo actual simula un líquido que se acumula en el
borde inferior como una poza con gravedad; al scrollear, el "piso" se mueve y
la poza se arrastra y chapotea con inercia, y al detenerse el scroll vuelve
a un reposo plano. Render interno de alta resolución (estira sólo 2x).
Fuentes: `wasm-src/liquid-sim.ts`
(AssemblyScript, compila con `./scripts/build-wasm.sh`), pegamento
`wasm/wasm-background.mjs`, prueba rápida `node scripts/smoke-wasm.mjs`.
Contrato y capas de CSS: `docs/wasm-background.md`.

## Notas de toolchain

- Blood 0.0.26 (`~/.blood/bin`). Paquetes: `md` (Markdown→HTML) y `html`.
- Sintaxis Blood aplicada en este proyecto (sin `let mut`, `needs` antes de
  `fails`, `std.text.Builder.push_str` de un argumento, service wiring con
  `provide { std.sys.SystemFs }` en tests, etc.) — ver memoria del proyecto.