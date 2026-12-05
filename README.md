## Arcade Vault

Es una plataforma para jugar online y competir por la mayor cantidad de puntos.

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

**Obligatorio:** cualquier cambio o creación que afecte a la versión mobile (diseño responsive, breakpoints, controles táctiles, pantalla de juego en móvil, etc.) debe revisarse a mano en emuladores siguiendo esa guía antes de darlo por terminado. Quien haga el cambio, persona o agente, **pregunta siempre** si se quiere emular el dispositivo para revisarlo manualmente. Si la respuesta es sí, sigue la guía: varios tamaños de emulador, `adb reverse` y la lista de "Qué revisar en cada tamaño".
