# Portfolio de Juan Cruz Dillon: el pensadero

Sitio inmersivo en español e inglés. Se entra con un _Lumos_ al despacho,
se elige un frasco de recuerdo, se lo vuelca en el pensadero y se cae
adentro. El contacto es una lechuza que lleva la carta por mail.

Este repositorio es el frontend (Vite, Vue 3 y Three.js). La API en Go y la
base de datos están en
[portfoliogo](https://github.com/juandillonia/portfoliogo).

## Cómo levantarlo

```bash
npm install
npm run dev      # http://localhost:5173
```

El sitio funciona solo, con una copia local del contenido. Para mandar
lechuzas y descargar el CV hace falta la API en `localhost:8080`.

| Comando             | Qué hace                                    |
| ------------------- | ------------------------------------------- |
| `npm run dev`       | Servidor de desarrollo                      |
| `npm run build`     | Revisa tipos y arma `dist/`                 |
| `npm test`          | Prueba los hechizos y el contenido          |
| `npm run contenido` | Copia el contenido desde `../portfoliogo`   |
| `npm run formato`   | Ordena el código: tabs de 4 y 80 caracteres |

## Dónde está cada cosa

```
src/
├── content/        Textos y datos. Nada de lógica visual.
│   ├── fallback.json   Copia local de tu experiencia y proyectos
│   ├── ui-text.ts      Botones y mensajes, en los dos idiomas
│   └── api.ts          Pedidos al backend
├── seo/            Lo que leen Google y las IA (se arma al compilar)
├── composables/    Estado que comparten los componentes
│   ├── use-journey.ts  En qué lugar está la persona y a dónde puede ir
│   ├── use-walk-keys.ts Caminar con W y S
│   └── use-language.ts Idioma elegido
├── components/     Interfaz en Vue, encima del 3D
│   ├── ui/             Botón "Volver" e íconos
│   ├── memory/         Panel de cada recuerdo
│   ├── letter/         Carta para la lechuza
│   └── wand/           Varita, chispas y trazos
├── experience/     Todo lo 3D
│   ├── experience.ts   Punto de entrada: Vue solo habla con esta clase
│   ├── core/           Cámara, luces, materiales, imagen final, calidad
│   ├── scenes/         Lugares: despacho y los cuatro recuerdos
│   ├── objects/        Pensadero, frascos, velas, libros
│   ├── creatures/      Patronus y lechuza
│   ├── sequences/      Animaciones largas: inmersión y vuelo
│   ├── spells/         Hechizos y lectura de los gestos
│   ├── audio/          Sonidos, generados en el momento
│   └── shaders/        Código de la placa de video (GLSL)
└── styles/         Estilos compartidos; los botones, en buttons.css
```

## Cómo cambiar algo

- **Un proyecto, trabajo o hobby:** editá `portfolio.json` en `portfoliogo`
  y después corré `npm run contenido` acá.
- **Un texto de la interfaz:** `src/content/ui-text.ts`.
- **La animación de entrada al pensadero:** `sequences/dive.ts`, contada
  paso a paso.
- **Un hechizo nuevo:** el gesto en `spells/spells.ts` y su efecto en
  `spells/spell-caster.ts`.
- **Tu foto:** `public/juan-cruz.jpg`. Conviene que sea cuadrada y de 800
  píxeles o más.
- **La voz de un hechizo:** reemplazá su archivo en `public/voces/es` o
  `public/voces/en`. Podés grabar la tuya.
- **La posición de los frascos:** `scenes/office/layout.ts`.

## Direcciones útiles

- `/experiencia`, `/proyectos`, `/hobbies`, `/sobre-mi` y `/lechuza` llevan
  directo a cada lugar.
- `/en.html` abre el sitio en inglés. Cada recuerdo tiene su página en
  los dos idiomas (`/proyectos.html`, `/projects.html`): están en
  `src/seo/pages.ts`.
- `/sitemap.xml`, `/robots.txt`, `/llms.txt`, `/llms-en.txt` y `/portfolio.json` son para
  buscadores y asistentes de IA. Salen del mismo contenido.
- `/pergamino` es la versión de lectura, sin 3D.
- `?calidad=alta`, `media` o `baja` fuerza la calidad gráfica.
- `?medir` muestra cuadros por segundo, tirones y placa de video.

Con `VITE_PREVIEW=true` se arma una vista previa sin backend: las cartas no
se mandan y la página lo avisa.

Si la API vive en otro dominio, definí `VITE_API_URL` antes de compilar.
TypeScript queda en la versión 6 porque `vue-tsc` todavía no es compatible
con la 7.

## Despliegue

**Actions → Desplegar la web** prueba, compila y sube el sitio. El servidor
guarda las últimas 5 versiones. La preparación del servidor está en `deploy/`
de [portfoliogo](https://github.com/juandillonia/portfoliogo).

## Créditos

- Homenaje de un fan, sin relación con los dueños de la saga. No usa música,
  logos ni imágenes de las películas.
- Modelos de animales de Polyfork, licencia
  [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.es),
  modificados: se comprimieron y se cambiaron sus colores.
- Voces de los hechizos, generadas con Piper. En inglés, entrenada con
  [VCTK](https://datashare.ed.ac.uk/handle/10283/3443), licencia CC BY 4.0.
  En español, la voz `es_MX-ald`, de dominio público (Unlicense).
- Letras: Cinzel, IM Fell English, EB Garamond y Pinyon Script (OFL).
