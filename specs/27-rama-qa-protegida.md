# SPEC 27 — Rama `qa` protegida: e2e en los PR y a `main` solo desde `qa`

> **Estado:** Implementado
> **Depende de:** SPEC 24, SPEC 25
> **Fecha:** 2026-12-09
> **Objetivo:** Que todo cambio pase por una rama `qa` protegida, donde cada PR ejecuta el humo e2e del spec 25 y SonarCloud, y que `main` solo acepte PR desde `qa`, sin ejecutar el e2e en los push a `main`.

---

## Por qué existe este spec

Desde el spec 24, cada PR va directo a `main` y solo SonarCloud lo frena. El spec 25 añadió un humo e2e (Playwright en Docker), pero solo se ejecuta en local. La persona quiere una rama `qa` protegida que haga de puerta: ahí corren las pruebas, y a `main` solo llega lo que pasó por `qa`.

**El código de pruebas está en las dos ramas** (decisión de la persona, opción 1). `qa → main` es un merge normal, así que lo que se probó en `qa` es exactamente lo que entra en `main`. Lo que cambia es **dónde se ejecuta**: el e2e corre en los PR hacia `qa` y en el PR `qa → main`, nunca en un push a `main`.

GitHub no tiene una regla nativa de "solo se puede mergear desde la rama X". Por eso se añade un check obligatorio, `Origen qa`, que falla si la rama de origen de un PR a `main` no es `qa`.

**Arranque.** El e2e en CI necesita el entorno Docker del spec 25, que todavía no está en `main`. Por eso:
1. El PR del spec 25 va directo a `main`, como hasta ahora.
2. El PR de este spec 27 también va directo a `main`. Es el último que lo hace.
3. Después se crea `qa` desde ese `main` y se activa la protección.
4. A partir de ahí todo entra por `qa`, empezando por el spec 26.

---

## Alcance

**Dentro:**

- **Rama `qa`**, creada desde `main` cuando ya contiene los specs 25 y 27.
- **Workflow nuevo `.github/workflows/e2e.yml`**, job `e2e`:
  - Se dispara en `pull_request` con rama base `qa` o `main`. **Nunca en `push`.**
  - Construye `web` con `docker compose build web`. Las dos `NEXT_PUBLIC_SUPABASE_*` llegan como variables de entorno desde los Actions secrets, y Compose las interpola como en local.
  - Hace `docker compose up -d web` y espera a que `http://localhost:3000` responda 200.
  - Ejecuta `docker compose --profile e2e run --rm e2e` (el humo del spec 25).
  - Sube `e2e/resultados/` como artefacto `e2e-resultados` (14 días), también cuando falla.
  - Termina con `docker compose --profile e2e down`.
  - `permissions: contents: read`, y las Actions fijadas por SHA, como en `sonarcloud.yml`.
- **Vídeo de los escenarios** (ampliación pedida por la persona durante la implementación):
  - `playwright.config.ts` lee `VIDEO` (`on`, `retain-on-failure` u `off`; por defecto `on`) y graba en `.webm` cada escenario, pase o falle.
  - `docker-compose.yml` pasa `VIDEO: ${VIDEO:-on}` al servicio `e2e`. Así `VIDEO=off docker compose --profile e2e run --rm e2e` lo apaga en local.
  - Cada vídeo se ve dentro de su escenario en el informe HTML (`http://localhost:3001` en local; el artefacto `e2e-resultados` en CI).
- **Workflow nuevo `.github/workflows/origen-qa.yml`**, job `Origen qa`:
  - Se dispara en `pull_request` con rama base `main`.
  - Falla si `github.head_ref` no es `qa`, con un mensaje que explica el flujo.
  - Sin checkout ni secretos.
- **`.github/workflows/sonarcloud.yml`:** `pull_request` también con rama base `qa`. El `push` a `main` se mantiene: es la línea base de Sonar, no una prueba.
- **Actions secrets** `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, cargados con `gh secret set` leyendo `.env` en el propio comando, sin imprimirlos (como `SONAR_TOKEN` en el spec 24).
- **Protección de `qa`** (la clásica, como `main`):
  - PR obligatorio, con 0 aprobaciones.
  - Checks obligatorios `SonarCloud` y `e2e`.
  - `strict: true` y `enforce_admins: true`.
  - Sin force-push ni borrado.
- **Ruleset `qa`**, como el de `main`:
  - Sin borrado ni non-fast-forward.
  - PR obligatorio.
  - `allowed_merge_methods: ["merge"]`.
- **Protección de `main`:**
  - Checks obligatorios `SonarCloud`, `e2e` y `Origen qa`.
  - `strict: false`. Explicación: `main` solo recibe `qa`, ya probada; cada merge `qa → main` crea un commit que `qa` no tiene, y con `strict` el siguiente PR exigiría actualizar `qa`, que no acepta pushes directos.
  - `enforce_admins` sigue activo.
- **Ruleset `main`:** `allowed_merge_methods: ["merge"]`. Un squash o rebase de `qa → main` haría divergir las ramas para siempre.
- **`main` sigue siendo la rama por defecto.** Los PR de specs y fixes se abren con `--base qa`.
- **Documentación:**
  - `CLAUDE.md`: paso 3 del flujo (`spec-NN-*` → PR a `qa` → PR `qa → main`; los checks y que el e2e no corre en `main`).
  - `.claude/skills/spec-impl-game/SKILL.md` ("Qué hacer ahora").
  - `.claude/agents/scan-sonarqube.md`: las ramas `fix-sonar-*` salen de `qa` y su PR va con `--base qa`.
  - `docs/sonarqube-criterios.md`: Sonar en los PR a `qa` y obligatorio en las dos ramas.
  - `docs/entorno-docker.md`: el humo también corre en CI, cómo descargar el artefacto y el parámetro `VIDEO`.

**Fuera de alcance (para specs futuros):**

- La medición de rendimiento del spec 26 en CI. Sigue siendo local con `/perf`, porque los runners compartidos dan FPS que no se pueden comparar.
- Cambiar la rama por defecto a `qa`.
- Un despliegue propio de `qa` (preview o staging).
- Lint, `tsc` o build como checks obligatorios aparte (el build ya lo hace el e2e).
- Cobertura en Sonar.
- PR desde forks: no reciben secretos y no se contemplan en un repo de una sola persona.
- Sincronizar `qa` con `main` automáticamente (no hace falta sin `strict` en `main`).
- Tocar `.agents/skills/spec-impl/SKILL.md`, que es externo y está fijado en `skills-lock.json`.

---

## Modelo de datos

Este spec no introduce datos de la app. Solo configuración de GitHub.

```yaml
# .github/workflows/origen-qa.yml — forma
on: { pull_request: { branches: [main] } }
jobs:
  origen:
    name: Origen qa
    if: github.head_ref != 'qa'   # el job solo falla; con head qa pasa
    steps: [{ run: "echo 'A main solo se llega desde qa' && exit 1" }]
```

```text
Checks obligatorios
  qa:   SonarCloud, e2e               strict: true
  main: SonarCloud, e2e, Origen qa    strict: false
Ambas: PR obligatorio, enforce_admins, sin force-push ni borrado, solo merge commit
```

---

## Plan de implementación

La rama `spec-27-rama-qa-protegida` sale de `main` **después** de mergear el PR del spec 25.

1. **Secrets.** `gh secret set` de las dos `NEXT_PUBLIC_SUPABASE_*` leyendo `.env`, sin imprimirlas. Prueba: `gh secret list` las muestra.
2. **Workflow `e2e`.** `.github/workflows/e2e.yml`. Prueba: al abrir el PR de este spec a `main`, el job `e2e` pasa y deja el artefacto `e2e-resultados`.
3. **Vídeo de los escenarios.** Parámetro `VIDEO` en `playwright.config.ts` y en el servicio `e2e` de `docker-compose.yml`. Prueba: con el valor por defecto, cada escenario del humo, pase o falle, deja su `.webm` y el informe HTML lo muestra; con `VIDEO=off` no hay vídeos.
4. **Workflow `Origen qa`.** `.github/workflows/origen-qa.yml`. Prueba: en el PR de este spec, que sale de `spec-27-…` y no de `qa`, el job falla con su mensaje. Es lo esperado: todavía no es obligatorio.
5. **Sonar en `qa`.** `sonarcloud.yml` con `pull_request` a `qa`. Prueba: `SonarCloud` sigue pasando en el PR.
6. **Documentación.** `CLAUDE.md`, `spec-impl-game/SKILL.md`, `scan-sonarqube.md`, `docs/sonarqube-criterios.md` y `docs/entorno-docker.md`.
7. **Tras mergear este PR en `main`** (lo hace la persona): crear `qa` desde `main` (`gh api … git/refs`), aplicar su protección y su ruleset, y cambiar la protección y el ruleset de `main`. Prueba: `gh api …/branches/qa/protection` y `…/branches/main/protection` devuelven lo de "Alcance".
8. **Primer paso por el flujo.** El commit `docs: spec 27 implementado` va en una rama a `qa` y luego `qa → main`. Prueba: los checks corren en los dos PR y se pueden mergear.

---

## Criterios de aceptación

- [x] Existe la rama `qa` y nace del `main` que contiene los specs 25 y 27. _(2026-12-09: creada en `b3be640`, el merge del PR #135.)_
- [x] `e2e.yml` solo tiene el disparador `pull_request` (bases `qa` y `main`), sin `push`.
- [x] Con el valor por defecto de `VIDEO` (`on`), cada escenario del humo tiene su vídeo `.webm`, tanto si pasa como si falla, y se ve en el informe HTML, en local y en el artefacto de CI. Con `VIDEO=off` no se graba. _(22 vídeos en local y en el artefacto del PR #135; el escenario que solo cuenta juegos no abre página. Un fallo forzado también deja vídeo; `off` deja 0.)_
- [x] `origen-qa.yml` se dispara solo en PR a `main`, y su job se llama `Origen qa`.
- [x] `sonarcloud.yml` analiza los PR a `qa` y a `main`, y los push a `main`.
- [x] En un PR a `qa`, los checks `SonarCloud` y `e2e` son obligatorios, y el artefacto `e2e-resultados` contiene el informe HTML. _(PR #136: los dos «Required» y el artefacto subido.)_
- [x] Un PR a `main` desde una rama que no es `qa` queda bloqueado por `Origen qa`, también para administradores. _(`Origen qa` falló en el PR #135, y la protección de `main` lo exige con `enforce_admins`.)_
- [x] Un PR `qa → main` con los tres checks en verde se puede mergear solo con merge commit (squash y rebase no aparecen). _(PR #137: los tres «Required» en verde y mergeado como merge commit `0e37119`; el ruleset de `main` solo admite `merge`.)_
- [x] Un push directo a `qa` o a `main` es rechazado. _(GH013 en las dos ramas.)_
- [x] En un push a `main` solo corre `SonarCloud`; `e2e` no aparece. _(Push de `b3be640`.)_
- [x] Los logs del job `e2e` no muestran la URL ni la clave de Supabase (enmascaradas).
- [x] `main` sigue siendo la rama por defecto del repo.
- [x] `CLAUDE.md`, `spec-impl-game/SKILL.md`, `scan-sonarqube.md`, `docs/sonarqube-criterios.md` y `docs/entorno-docker.md` (también `VIDEO`) describen el flujo `spec-NN-*` → `qa` → `main`.
- [x] El PR `docs: spec 27 implementado` llega a `main` pasando por `qa`. _(`ff6de83`: #136 a `qa` y #137 `qa → main`.)_

---

## Decisiones

- **Sí:** el código de pruebas en `qa` y en `main`, y la ejecución solo en los PR (opción 1 de la persona). **No:** archivos de pruebas solo en `qa` (opción 2). Rompería la garantía, porque lo que entra en `main` sería distinto de lo probado, y obligaría a filtrar archivos en cada subida.
- **Sí:** check obligatorio `Origen qa` para que a `main` solo se llegue desde `qa`. **No:** solo convención, porque un PR `spec-NN-*` → `main` por error se podría mergear.
- **Sí:** `main` con `strict: false` y `qa` con `strict: true`. **No:** un workflow que avance `qa` tras cada merge, porque necesitaría saltarse la protección de `qa` y ser un job en push a `main`. **No:** un PR de sincronización `main → qa` en cada subida.
- **Sí:** `main` sigue siendo la rama por defecto (decisión de la persona). Los PR se abren con `--base qa`, y `Origen qa` frena un olvido.
- **Sí:** Sonar en los PR a `qa` y a `main`, y en push a `main`. El push a `main` es la línea base del "código nuevo", no una prueba. **No:** quitarlo, porque la gate compararía contra un `main` viejo.
- **Sí:** las claves en Actions secrets, para que se enmascaren en los logs aunque sean públicas por diseño. **No:** Actions variables.
- **Sí:** solo merge commit en `qa` y en `main`, con los rulesets. **No:** squash o rebase, que harían divergir `qa` y `main`.
- **Sí:** en CI solo el humo, con artefacto de 14 días. **No:** la medición del spec 26, cuyos FPS en runners compartidos no se pueden comparar.
- **Sí:** grabar en vídeo todos los escenarios, también los que pasan, con el parámetro `VIDEO` (por defecto `on`). Lo pidió la persona durante la implementación y se añadió a este spec en vez de abrir otro, porque va ligado al artefacto del paso 2. **No:** solo `retain-on-failure`, que no deja ver los que pasan. **No:** apagado por defecto.
- **Sí:** el arranque con 25 y 27 directo a `main`, y después crear `qa`. **No:** crear `qa` antes, porque el e2e fallaría en todos los PR mientras `main` no tenga el entorno Docker.

---

## Riesgos

| Riesgo | Mitigación |
| ------ | ---------- |
| El e2e de CI depende del Supabase real: si se cae, todos los PR fallan | Es lo esperado: el humo dice "NO SE PUDO CARGAR". Se vuelve a lanzar el job cuando vuelva. No hay datos de respaldo (regla del proyecto). |
| El job `Origen qa` sale en rojo en el propio PR de este spec | Esperado y documentado en el paso 4: aún no es obligatorio. |
| Un check obligatorio con un nombre mal escrito bloquea todo | El paso 7 se comprueba con `gh api …/protection`, y los nombres salen de los jobs que ya corrieron en el PR del paso 2. |
| El build del e2e tarda y alarga cada PR | Solo el humo (unos 2–3 minutos). La medición sigue en local. |
| Los specs 25 y 27 entran en `main` sin pasar por `qa` | Es el arranque decidido. Son los dos últimos que lo hacen. |

---

## Lo que **no** está en este spec

- Medición de rendimiento en CI, despliegue de `qa` y cobertura en Sonar.
- Cambiar la rama por defecto, sincronizar `qa` automáticamente y PR desde forks.
- Lint, `tsc` o build como checks aparte.

Cada uno, si llega, va en su propio spec.
