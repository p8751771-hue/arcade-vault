// Spec 28: la puntuación del HUD de cada juego se formatea con
// `toLocaleString("de-DE")` (puntos de miles). Hacerlo en cada cuadro crea una
// cadena y pasa por ICU sesenta veces por segundo aunque la puntuación no
// cambie: cada juego guarda su propio formateador, que solo vuelve a formatear
// cuando el número cambia. El texto es idéntico al de siempre.

/** Formateador de puntos con memoria del último valor. Uno por partida. */
export function crearPuntosTexto(): (puntos: number) => string {
  let ultimo = Number.NaN;
  let texto = "";
  return (puntos) => {
    if (puntos !== ultimo) {
      ultimo = puntos;
      texto = puntos.toLocaleString("de-DE");
    }
    return texto;
  };
}
