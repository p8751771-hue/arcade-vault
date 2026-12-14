## Arcade Vault

Es una plataforma para jugar online y competir por la mayor cantidad de puntos.

## Estado del proyecto

[![Quality gate](https://sonarcloud.io/api/project_badges/measure?project=p8751771-hue_arcade-vault&metric=alert_status)](https://sonarcloud.io/summary/new_code?id=p8751771-hue_arcade-vault)
[![Bugs](https://sonarcloud.io/api/project_badges/measure?project=p8751771-hue_arcade-vault&metric=bugs)](https://sonarcloud.io/summary/new_code?id=p8751771-hue_arcade-vault)
[![Vulnerabilidades](https://sonarcloud.io/api/project_badges/measure?project=p8751771-hue_arcade-vault&metric=vulnerabilities)](https://sonarcloud.io/summary/new_code?id=p8751771-hue_arcade-vault)
[![Code smells](https://sonarcloud.io/api/project_badges/measure?project=p8751771-hue_arcade-vault&metric=code_smells)](https://sonarcloud.io/summary/new_code?id=p8751771-hue_arcade-vault)
[![Duplicación](https://sonarcloud.io/api/project_badges/measure?project=p8751771-hue_arcade-vault&metric=duplicated_lines_density)](https://sonarcloud.io/summary/new_code?id=p8751771-hue_arcade-vault)

Gráficos generados cada hora y en cada merge por [`estado.yml`](https://github.com/p8751771-hue/arcade-vault/actions/workflows/estado.yml) (spec 29). Datos, límites y cómo ejecutarlo en local: [docs/panel-estado.md](docs/panel-estado.md).

![Issues abiertos: defectos, mejoras, Sonar y otros, con su evolución](https://raw.githubusercontent.com/p8751771-hue/arcade-vault/estado/issues.svg)
![SonarCloud: quality gate, hallazgos y su evolución](https://raw.githubusercontent.com/p8751771-hue/arcade-vault/estado/sonar.svg)
![Pruebas y CI: cobertura del humo, escenarios y último PR a qa y a main](https://raw.githubusercontent.com/p8751771-hue/arcade-vault/estado/pruebas.svg)
![Estado del proyecto: specs por estado](https://raw.githubusercontent.com/p8751771-hue/arcade-vault/estado/specs.svg)
![Rendimiento: FPS por juego y HTTP p95 de cada /perf](https://raw.githubusercontent.com/p8751771-hue/arcade-vault/estado/rendimiento.svg)
![Errores de rendimiento por juego: cuadros largos, LoAF, peor segundo y errores del último /perf](https://raw.githubusercontent.com/p8751771-hue/arcade-vault/estado/errores.svg)

## Usa Spec Driven Design

Basado en /spec y /spec-impl

Siguiendo las buenas practicas recomendadas aquí: https://github.com/Klerith/fernando-skills

## Skills usadas

```bash
npx skills@latest add Klerith/fernando-skills
```

## Commands

```bash
npm run dev #start dev server (port 3000)
npm run build #production build
npm run start # serve production build
npm run lint #ESLint (Next.js confing
```

## Pruebas mobile

Cómo abrir la app en emuladores Android de distintos tamaños: [docs/pruebas-mobile-android.md](docs/pruebas-mobile-android.md)

Revisión automática previa: `/mobile-port [ruta|id]` lanza el agente `mobile-porter`, que audita páginas y juegos en tamaños de móvil y tablet (y en el emulador si hay uno arrancado), deja la auditoría en `specs/mobile/auditoria.md` y propone cada arreglo como spec en `specs/mobile/<slug>/`.

**Obligatorio:** cualquier cambio o creación que afecte a la versión mobile (diseño responsive, breakpoints, controles táctiles, pantalla de juego en móvil, etc.) debe revisarse a mano en emuladores siguiendo esa guía antes de darlo por terminado. Quien haga el cambio, persona o agente, **pregunta siempre** si se quiere emular el dispositivo para revisarlo manualmente. Si la respuesta es sí, sigue la guía: varios tamaños de emulador, `adb reverse` y la lista de "Qué revisar en cada tamaño".
