# Juegos implementados

Juegos de la tabla `games` de Supabase, ordenados por fecha de alta.

| ID | Título | Categoría | Descripción breve | Color (fondo / dibujo) |
| -- | ------ | --------- | ----------------- | ---------------------- |
| `asteroides` | ASTEROIDES | DISPAROS | Pilota tu nave y destruye asteroides en el espacio profundo. | `#6e8677` / `#000000` |
| `bloques` | BLOQUES | PUZLE | Encaja las piezas y completa líneas antes de llegar arriba. | `#6e8677` / `#000000` + `#2f3b34` |
| `ladrillos` | LADRILLOS | ARCADE | Rompe todos los ladrillos con tu pala sin dejar caer la bola. | `#6e8677` / `#000000` + `#2f3b34` |
| `culebra` | CULEBRA | ARCADE | Come, crece y esquiva tu propia cola en un tablero cerrado. | `#6e8677` / `#000000` + `#2f3b34` |

Los cuatro comparten la misma paleta: ningún juego tiene un color propio.

## Paleta

| Color | Uso |
| ----- | --- |
| `#748c7d` | Fondo de la página |
| `#8aa293` | Tarjetas, paneles y texto sobre negro |
| `#6e8677` | Pantalla de juego y campos de texto |
| `#2f3b34` | Bordes y segundo tono del dibujo |
| `#000000` | Texto y dibujo principal |

## Por qué importa el color

Las primeras máquinas recreativas no tenían pantallas planas: usaban un tubo de rayos catódicos, el mismo televisor de casa dentro de un mueble. Un haz de electrones recorría la pantalla línea a línea y hacía brillar el fósforo del cristal.

La paleta imita esa pantalla:

- El **fondo verde-gris** (`#748c7d`) recuerda al fósforo de un televisor apagado.
- Las **líneas finas** horizontales (scanlines) son el rastro de aquel barrido.
- La **franja clara que baja** por la pantalla es el refresco de la imagen.
- El **texto negro** se lee bien sobre ese tono medio (contraste 5,79:1, cumple WCAG AA). Un texto de color no llegaría a 4,5:1 sobre este fondo, por eso los colores de estado solo se usan en iconos y bordes.

## Tema elegido y por qué

**Tema: televisor antiguo** (monocromo verde-gris con scanlines).

El primer diseño era **neón sobre negro**, inspirado en los rótulos de los salones recreativos. En noviembre de 2026 se cambió por el de televisor antiguo para que el sitio se pareciera más a las pantallas de las máquinas que recuerda, y no solo a sus luces. Además, una paleta de pocos tonos da a todos los juegos la misma identidad visual y garantiza que todo el texto sea legible.
