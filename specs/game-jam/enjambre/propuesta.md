# ENJAMBRE · propuesta de game jam

> **Tema:** enjambre (formación de naves que se mece en lo alto y lanza naves en picado contra el jugador) · **Ángulo:** DISPAROS · **Fecha:** 2026-12-01
> **Estado:** Propuesta (sin elegir)
> **id:** `enjambre` · **Categoría:** DISPAROS · **Coste:** A = M, B = L

## La idea

Tu nave se mueve de lado a lado abajo y dispara hacia arriba contra una formación que se mece sin parar en lo alto del campo. De vez en cuando una nave (o una escuadra de tres, en V) se descuelga de la formación, baja en zigzag hacia donde estabas y suelta bombas; si no la derribas, sale por abajo y vuelve a entrar por arriba. Puntúas más si abates a un enemigo en picado que en formación, y hay bonus por abatir a toda una escuadra. La partida acaba al perder las 3 vidas; las oleadas se encadenan y el picado se acelera hasta el nivel 9. Estilo Galaga como referencia de género.

**Por qué no es INVASORES** (filas que bajan en bloque, excluyente en el TO DO): la formación de ENJAMBRE nunca baja y sus naves en formación no disparan; todo el peligro y toda la decisión están en los picados individuales y en escuadra.

## Cómo encaja con el tema

Un enjambre es una masa que se mueve a la vez y de la que se separan individuos para atacar. La formación respira y se mece como un cuerpo (en la B, hasta su separación entre naves late), y de él salen "zánganos", "avispas" y una "reina" que pican en grupo. El nombre y los tipos de nave (zángano, avispa, reina, portador) salen de ese tema; no hay insectos literales, son naves con alas.

## Criterios

| Criterio (`game-planner`) | Valoración | Por qué |
| --- | --- | --- |
| Diversidad de categorías | ~ | DISPAROS ya tiene a ASTEROIDES, pero este es de disparo vertical contra una formación con picados, otra mecánica y otro ritmo. |
| Factibilidad en Canvas 2D con el motor actual | ✔ | Ninguna de las dos variantes necesita extender el motor: usa `g.keys` y `pauseOnScreenChange`; la B reutiliza `GAME_HELP` (spec 14). |
| Reconocimiento clásico de la mecánica | ✔ | "Los de arriba se descuelgan y te atacan" se entiende en segundos para quien conozca el género; sin explicación, se aprende con la primera oleada. |
| Estética solo con `#000` y `#2f3b34` sobre `#6e8677` | ✔ | Las naves se distinguen por silueta y relleno (macizo, rayado, con corona, hueco); la mecánica no depende del color. |
| Puntuación entera 0–99 999 999 comparable entre partidas | ✔ | Puntos enteros por nave (40–300), bonus fijos y sin multiplicador por nivel; unos 1.240–3.500 por oleada. |
| Novedad | ✔ | No repite un juego implementado ni un id usado; `enjambre` es una entrada del TO DO, distinta de INVASORES por diseño. |
| Desempate: partida de pocos minutos, coste | ✔ | 3 vidas y ~45–60 s por oleada: unos 3–6 minutos. Coste A = M, B = L. |

## Variante A vs variante B

| | **A — base** | **B — ambiciosa** |
| --- | --- | --- |
| Formación | 8 × 4 casillas, 26 naves (10 avispas y 16 zánganos) | 8 × 5 casillas, 32 naves (2 reinas, 6 avispas, 2 portadores y 22 zánganos); la separación entre columnas respira ±10 % |
| Enemigos | ZÁNGANO (40 / 80), AVISPA (60 / 120) | + REINA (2 golpes, 150 / 300) y PORTADOR (60 / 120, suelta cápsula) |
| Picados | Solos o en escuadra de 3 (avispa + 2 zánganos), bonus +300 | También escuadras de reina + 2 avispas (+800) |
| Objetos | — | CÁPSULA: +100 y doble disparo 12 s |
| Extras | — | Vida extra a 10.000 y cada 20.000 (máx. 5); oleada de reto cada 4 niveles (20 zánganos, +100 y +1.000 si caen todos) |
| Controles | `← →` / `A D` mover, `Espacio` disparar | Los mismos, más `H` / "?" para la ayuda |
| Huecos del motor | ninguno | ninguno (usa `GAME_HELP`, ya existente) |
| Coste | M | L |
| Riesgo | Equilibrar el picado (solo cifras y topes) | Más piezas (reto, cápsula, ayuda) que equilibrar y verificar; mitigado porque se puede parar tras el paso 3 con la A jugable |

## Recomendación

**Implementar la variante A primero.** Ya es un juego completo y distinto de los otros cuatro, no pide cambios en el motor y deja el equilibrio de los picados, que es lo difícil, en un sistema pequeño. La reina, la cápsula, las vidas extra y los retos de la B se pueden añadir después como un segundo spec sobre el mismo `lib/arcade/enjambre.ts`, y la ayuda "?" solo tiene sentido cuando hay tantos tipos de nave como en B.

## Imágenes de propuesta

- `assets/enjambre-propuesta-sprites.png`: fichas de cada nave, la bala y la bomba (A y, rotulado, B), la escuadra en V, una escena del campo con el HUD y el picado paso a paso con sus números.
- `assets/enjambre-propuesta-portada-hud.png`: la portada 96×56 (×4 y real), el HUD de A y de B, las animaciones en fotogramas y, en "SOLO VARIANTE B", la escuadra de reina, los 2 golpes, la cápsula con el doble disparo, el reto y los carteles.
- `assets/enjambre-propuesta-ayuda.png`: el botón "?" y el diálogo `ENJAMBRE: NAVES Y OBJETOS` (solo B).

## Riesgos

- **Equilibrio del picado:** velocidad, bombas y tamaño de escuadra interactúan; las cifras de partida son suaves y hay topes en el nivel 9, y el paso de verificación comprueba las reglas con un script de Node.
- **Distinguir los tipos de nave a 20 px** (sobre todo en móvil): silueta y relleno distintos, y la ayuda los enseña a ×3 en la B.
- **Leer el HUD sobre la formación:** contorno `#6e8677`, como en CULEBRA y PASILLOS.
- **Parecido con un juego comercial:** nombre, sprites y reglas propios; solo el género es el de referencia.
- **Elección frente a INVASORES:** son excluyentes en el TO DO; hay que decidir cuál se queda.

## Archivos

- `specs/game-jam/enjambre/propuesta.md` (este archivo)
- `specs/game-jam/enjambre/spec-a.md`
- `specs/game-jam/enjambre/spec-b.md`
- `specs/game-jam/enjambre/diseno.md`
- `specs/game-jam/enjambre/assets/propuesta.html`
- `specs/game-jam/enjambre/assets/enjambre-propuesta-sprites.png`
- `specs/game-jam/enjambre/assets/enjambre-propuesta-portada-hud.png`
- `specs/game-jam/enjambre/assets/enjambre-propuesta-ayuda.png`
