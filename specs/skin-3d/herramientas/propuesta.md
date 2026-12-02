# HERRAMIENTAS 3D · propuesta de mejora común

> **Estado:** Promovida (spec único) → specs/17-skin-3d-herramientas.md
> **Afecta a:** todos los juegos con vista 3D · **Fecha:** 2026-12-01 · **Coste:** M

## La idea

Un **menú radial transparente** (8 sectores en circunferencia) que se abre manteniendo una tecla configurable (Q por defecto) mientras se juega en 3D. Desde él se cambia al instante entre **modo juego** y **modo libre**, se elige cámara (tercera, primera, general), se activa el **imán** solo si se quiere, se vuelve a 2D o se cambia la tecla.

En **modo libre** la partida queda en pausa y se vuela por el espacio 3D: **W A S D** para moverse, **Shift** para ir más rápido, **Espacio** para subir y **C** para bajar, mirando con el ratón.

## Por qué

- Validación con Playwright (2026-12-01): en las cámaras GENERAL, TERCERA y PRIMERA un clic sobre la escena abre el imán. En 3D el ratón debe ser para mirar.
- La persona quiere un kit de herramientas rápido y una sensación de espacio libre real.

## Imágenes de propuesta

Sin imágenes todavía: se generan al aprobar el enfoque (el diseño del menú se hace con `/frontend-design`).

## Riesgos

- Mareo en el vuelo libre (velocidad moderada, salida a una tecla).
- Teclas que choquen con juegos futuros (lista de teclas reservadas).

## Cómo aprobar

Abre `spec.md`, revisa las preguntas abiertas, cambia `**Estado:** Borrador` por `**Estado:** Aprobado` y vuelve a ejecutar `/skin-3d`: lo promueve a `specs/NN-skin-3d-herramientas.md` y lo implementa.

## Archivos

- `propuesta.md`
- `spec.md`
