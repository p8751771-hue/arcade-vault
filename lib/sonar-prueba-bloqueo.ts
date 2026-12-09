// Prueba del spec 24: fallo deliberado para comprobar que la quality gate
// bloquea el merge. Este archivo nunca se mergea; el PR se cierra y la rama se borra.
export function pruebaBloqueo(a: number, b: number): number {
  if (a > b) {
    return a;
  } else if (a > b) {
    return b;
  }
  return a === a ? 1 : 1;
}
