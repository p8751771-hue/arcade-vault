# Crear agentes
* @game-planner: Agente que planifica, piensa, y decide qué juego encaja con la plataforma.
* @game-expander: Agente que piensa en ideas para expandir los juegos existentes.
* @mobile-porter: Revisa el mobile para que se vea bien en la web y en la aplicación móvil.
* @skin-designer: Revisa que todo juego tenga al menos 3 skins, neon, retro y clásico (default)
* @game-jam: Le das un tema ("juego sobre café") y 3 agentes en paralelo proponen 3 juegos distintos con spec completo y tu eliges uno. **Creado:** agente `.claude/agents/game-jam.md` + skill `/game-jam <tema>` (`.claude/skills/game-jam/`), que lanza los 3 en paralelo; cada juego queda en `specs/game-jam/<id>/` (propuesta, `spec-a.md`, `spec-b.md`, `diseno.md` e imágenes de propuesta) y el elegido se promueve solo a `specs/NN-juego-<id>.md`.

# Este agente lo crearemos cuando tengamos autenticación
* @supabase-guardian: Revisa indices, RLS, tipos, migraciones, etc. 