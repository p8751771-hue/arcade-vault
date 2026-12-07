---
name: scan-sonarqube
description: Un solo comando para la calidad de código según SonarCloud. Lanza el agente Scan-SonarQube (scan-sonarqube), que lee los issues del proyecto p8751771-hue_arcade-vault con la API REST, los valida contra el código, crea un issue de GitHub por hallazgo (etiqueta sonarqube, sin duplicados, los ya arreglados enlazados a su PR y cerrados) y, con lo que la persona apruebe, prepara fixes en ramas fix-sonar-<clave>, abre PR y cambia el estado en Sonar. Nunca hace merge.
disable-model-invocation: true
argument-hint: "[clave de Sonar | archivo]"
allowed-tools: Agent, Read, AskUserQuestion, SendMessage, Bash(date:*), Bash(git status:*), Bash(git branch:*), Bash(gh issue list:*), Bash(gh pr list:*)
---

# /scan-sonarqube: de SonarCloud a GitHub Issues, con veredicto y trazabilidad

## Contexto de la sesión

Fecha de hoy: !`date +%F`

Rama actual: !`git branch --show-current`

Cambios sin guardar: !`git status --short`

Token de Sonar configurado: !`[ -n "$SONAR_TOKEN" ] || grep -qE '^SONAR_TOKEN=.+' .env 2>/dev/null && echo sí || echo no`

Issues de Sonar ya rastreados: !`gh issue list --label sonarqube --state all --limit 100 2>/dev/null || echo "ninguno (o la etiqueta aún no existe)"`

PR de fixes de Sonar: !`gh pr list --state all --search "sonar" --limit 20 2>/dev/null || echo "ninguno"`

Argumento: `$ARGUMENTS`

## Reglas

- Habla en español.
- **Nunca** muestres el token, ni lo pidas en el chat.
- **Nunca** mergees un PR (memoria `no-merge-pr-sin-pedirlo`): ábrelo y pregunta.
- El agente no puede preguntar a la persona: las aprobaciones las recoges tú con AskUserQuestion y se las pasas al agente.

## Pasos

1. **Token.** Si "Token de Sonar configurado" es `no`, para y explica:
   - Crear un token en SonarCloud (My Account → Security → Generate Token).
   - Añadir la línea `SONAR_TOKEN=<token>` al `.env` de la raíz (ignorado por git).
   - Volver a lanzar `/scan-sonarqube`. No hace falta reiniciar: el agente lee `.env` en cada comando.

2. **Revisión y trazabilidad.** Lanza el agente `scan-sonarqube` (Agent, `subagent_type: "scan-sonarqube"`) con este encargo:
   - Fases 1, 2 y 3. Filtro: `$ARGUMENTS` (vacío = todo el proyecto).
   - Fases 4 y 5: **ninguna clave aprobada todavía**; solo proponer.
   - Devolver el informe final con las tres listas de acciones propuestas.

3. **Aprobaciones.** Con el informe, muestra a la persona la tabla y pregunta con AskUserQuestion (`multiSelect: true`, una pregunta por lista no vacía, máximo 4 opciones por pregunta; si hay más, agrupa o pregunta en varias rondas):
   - "¿Qué fixes preparo en ramas `fix-sonar-<clave>`?"
   - "¿Qué transiciones aplico en SonarCloud?" (cada opción: clave → `falsepositive` / `accept` y el motivo).
   - Si no aprueba nada, termina con el resumen.

4. **Ejecución.** Continúa **el mismo agente** con SendMessage (así conserva el contexto) y pásale las claves aprobadas para la fase 4 (sin push) y la fase 5.

5. **Push y PR.** Si el agente preparó ramas, pregunta con AskUserQuestion qué ramas subir y abrir como PR. Pasa la respuesta al agente con SendMessage como "push aprobado" para esas claves.

6. **Cierre.** Resume:
   - Los issues creados o cerrados, con enlace.
   - Las ramas y los PR, con enlace.
   - Las transiciones hechas en Sonar.
   - Lo que quedó pendiente.

   Si algún fix afecta al móvil, pregunta si quiere revisarlo en el emulador (`docs/pruebas-mobile-android.md`). Para terminar, pregunta si quiere mergear los PR abiertos; no lo hagas sin un sí explícito.
