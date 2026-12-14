# Propuesta perf: renders de la cabina en Culebra por encima de 0,2 por segundo

> **Autor:** `@perf-tester` · **Fecha:** 2026-12-14 · **Informe:** [`specs/perf/informes/2026-12-14.html`](../informes/2026-12-14.html)
> **Estado:** propuesta. La persona decide; si sigue adelante, va por `/spec` → `/spec-impl`.

## Problema

El spec 28 dejó la cabina sin renders durante la partida, con el umbral de **≤ 0,2 commits de React por segundo** en la variante `normal`. Culebra lo supera por poco y va subiendo, mientras que los otros cuatro juegos se quedan muy por debajo.

## Evidencia

| Juego (2D `normal`) | 2026-12-10 | 2026-12-14 |
| ------------------- | ---------- | ---------- |
| asteroides          | 0,03       | 0,03       |
| bloques             | 0,03       | 0,04       |
| ladrillos           | 0,05       | 0,06       |
| culebra             | 0,15       | **0,22**   |
| cruce               | 0,04       | 0,04       |

El 2026-12-14 (commit `4fe2aaa`, 1920 × 1080, DPR 2, CPU ×4, 30 s por partida, sin contar los fines de partida), 0,22 por segundo equivale a unos 6–7 commits de la cabina en la partida, frente a ~1 en los demás. Ese commit único de los demás encaja con el fin de la gracia de modalidad (`setGraceOver`, `MODE_GRACE_MS`).

## Causa sospechosa

Algo que solo le pasa a Culebra hace que `PlayScreen` (`components/play-screen.tsx`, `<Profiler id="cabina">`) haga commits durante la partida. Culebra es el único juego con entrada en `ARCADE_SKINS_3D`. Candidatos, por confirmar con el Profiler de React DevTools sobre `/juegos/culebra/jugar?fps=1`:

1. El estado de la vista 3D disponible (la carga con `import()` de `lib/arcade/3d/culebra` y lo que la cabina pinta a partir de ella: botón «VISTA 3D», menú radial).
2. Un callback del motor que llame a `setState` con un objeto nuevo aunque el valor no cambie (por ejemplo, `field: (w, h) => setField({ w, h })`, que no comprueba si el tamaño es el mismo).
3. Las actualizaciones del imán (`setMagnet(...)`) o de la ayuda (`setHelpOpen`) que se disparen sin interacción.

## Arreglo propuesto (idéntico al píxel)

Cuando se identifique el estado culpable, saltarse la actualización si el valor no cambia (`setX((prev) => (igual(prev, nuevo) ? prev : nuevo))`) o pasarlo a una `ref` si la cabina no lo pinta. No cambia nada de lo que se dibuja, ni el canvas ni el DOM. No se toca `MAX_DT` ni los efectos CRT.

## Cómo se verificaría con `/perf`

- `rendimiento`: Culebra `normal` debe quedar en ≤ 0,05 renders por segundo, como los otros cuatro, en dos ejecuciones seguidas.
- `pixel`: las huellas siguen coincidiendo en los cinco juegos.
- **Qué vigilar:** con un solo commit de más o de menos por partida, la cifra se mueve ±0,03, así que 0,22 frente a 0,2 todavía puede ser ruido. Que haya pasado de 0,15 a 0,22 entre dos ejecuciones sin cambiar la cabina apunta a algo que depende del tiempo de la partida (o de lo lejos que llega la serpiente), no a un render fijo.
