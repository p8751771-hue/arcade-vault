---
name: perf
description: Un solo comando para el rendimiento de Arcade Vault (spec 26). Lanza el agente @perf-tester, que parte de un entorno limpio, levanta en orden el entorno Docker (web, e2e) y el stack de medición (InfluxDB, Grafana, k6), comprueba versiones estables y vulnerabilidades (Trivy), pasa la prueba de píxel (spec 28), mide FPS, Web Vitals y HTTP, y deja un informe HTML autocontenido en specs/perf/informes/ y las propuestas en specs/perf/<slug>/. Modos completo, versiones y medir. Nunca mergea.
disable-model-invocation: true
argument-hint: "[versiones | medir]"
allowed-tools: Agent, Read, AskUserQuestion, SendMessage, Bash(date:*), Bash(git status:*), Bash(git branch:*), Bash(ss:*), Bash(docker context show:*), Bash(ls:*)
---

# /perf: medir Arcade Vault en un entorno limpio y dejar el informe

## Contexto de la sesión

Fecha de hoy: !`date +%F`

Rama actual: !`git branch --show-current`

Cambios sin guardar: !`git status --short`

Puerto 3000: !`ss -ltnpH 'sport = :3000' 2>/dev/null || echo libre`

Contexto de Docker: !`docker context show 2>/dev/null || echo "Docker no responde"`

Informes anteriores: !`ls specs/perf/informes/ 2>/dev/null || echo ninguno`

Argumento: `$ARGUMENTS`

## Reglas

- Habla en español.
- El agente no puede preguntar a la persona: las decisiones las recoges tú con AskUserQuestion y se las pasas.
- **Nunca** mergees un PR (memoria `no-merge-pr-sin-pedirlo`): ábrelo y pregunta.
- **Nunca** cierres un `next dev` de la persona.

## Pasos

1. **Modo.** `$ARGUMENTS` vacío → `completo` (pasos 0–7 del agente); `versiones` → 0, 1, 2, 3, 5, 7; `medir` → 0, 1, 4, 5, 6, 7. Otro valor: para y explica los tres modos.

2. **Comprobaciones previas.** Para y explica si:
   - "Docker no responde": abrir Docker Desktop y volver a lanzar `/perf`. Si el contexto no es `desktop-linux`, el agente lo cambia.
   - El 3000 lo ocupa un proceso que no es Docker (`next-server`, `node`): es un `next dev`, y `web` y `next dev` son excluyentes (spec 25). La persona lo cierra y vuelve a lanzar `/perf`.

3. **Emulador** (solo en `completo` y `medir`). Pregunta con AskUserQuestion si quiere medir también en el emulador Android leyendo el overlay `?fps=1` (umbral ≥ 50 FPS). Recomendación: **no** en la primera ejecución, que ya da la línea base del navegador. Si dice que sí, pregunta las opciones de `docs/pruebas-mobile-android.md` (GPU, AVD, `adb reverse`, ajustes de fluidez), con la recomendada primero.

4. **Medición.** Lanza el agente `perf-tester` (Agent, `subagent_type: "perf-tester"`) con este encargo:
   - Modo.
   - Emulador: no, o sí con las opciones elegidas.
   - Subidas aprobadas: **ninguna todavía**; solo proponer.
   - Devolver el informe final.

5. **Subidas de versión.** Si el informe propone subidas de imagen, muéstralas en una tabla y pregunta con AskUserQuestion (`multiSelect: true`) cuáles prepara en una rama `perf-versiones-<fecha>` con PR **a `qa`** (spec 27). Si aprueba alguna, continúa **el mismo agente** con SendMessage y pásale la lista. Las subidas de npm solo se informan.

6. **Cierre.** Resume:
   - Ruta del informe HTML y de su resumen JSON (spec 29, lo dibuja el panel del README) y la tabla del resumen.
   - Propuestas creadas en `specs/perf/` y el siguiente paso: `/spec` a partir de la propuesta 2D (spec 28) o de la 3D.
   - Ramas y PR de versiones, con enlace; pregunta si quiere mergearlos y no lo hagas sin un sí explícito.
   - Que Docker quedó limpio y `scores` sin filas nuevas.
   - Que el informe y las propuestas están sin commit, para que la persona los versione por `qa`.
