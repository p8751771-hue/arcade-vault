# Crear agentes
* @game-planner: Agente que planifica, piensa, y decide qué juego encaja con la plataforma.
* @game-expander: Agente que piensa en ideas para expandir los juegos existentes.
* @mobile-porter: Revisa el mobile para que se vea bien en la web y en la aplicación móvil.
* @skin-designer: Revisa que todo juego tenga al menos 3 skins, neon, retro y clásico (default)
* @skin-designer-3d: Revisa que todo juego tenga la opción de cambiar a una versión 3D inmersiva (WebGL con three.js) que cumpla la identidad de marca CRT del spec 04. **Creado:** agente `.claude/agents/skin-designer-3d.md` + un solo comando `/skin-3d [id]` (`.claude/skills/skin-3d/`) que hace todo el ciclo: audita (estado por juego en `specs/skin-3d/auditoria.md`), promueve a `specs/NN-skin-3d-<base|id>.md` lo que apruebes, lo implementa (rama `spec-NN-…`, sin push) y crea o completa las propuestas. Como game-jam, cada propuesta vive en su carpeta `specs/skin-3d/<base|id>/` (`propuesta.md`, `spec.md` o `spec-a.md` / `spec-b.md`, `diseno.md`, `assets/propuesta.html` y PNG).
* @game-jam: Le das un tema ("juego sobre café") y 3 agentes en paralelo proponen 3 juegos distintos con spec completo y tu eliges uno. **Creado:** agente `.claude/agents/game-jam.md` + skill `/game-jam <tema>` (`.claude/skills/game-jam/`), que lanza los 3 en paralelo; cada juego queda en `specs/game-jam/<id>/` (propuesta, `spec-a.md`, `spec-b.md`, `diseno.md` e imágenes de propuesta) y el elegido se promueve solo a `specs/NN-juego-<id>.md`.

# Este agente lo crearemos cuando tengamos autenticación
* @supabase-guardian: Revisa indices, RLS, tipos, migraciones, etc. 