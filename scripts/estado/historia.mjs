// Spec 29: un punto por día (UTC) en `historia.json`, los últimos 180 días.
// Cada ejecución sobrescribe el punto de su día con los bloques que leyó bien;
// un bloque que falló conserva el valor que el día ya tuviera.

export const DIAS_HISTORIA = 180;

export function historiaVacia() {
  return { version: 1, dias: [] };
}

/** Añade o actualiza el punto de `dia` con los bloques leídos sin error. */
export function anotarDia(historia, dia, datos) {
  const punto = historia.dias.find((d) => d.dia === dia) ?? { dia };
  if (!datos.issues.error) {
    const { defectos, mejoras, sonar, otros } = datos.issues;
    punto.issues = { defectos, mejoras, sonar, otros };
  }
  if (!datos.sonar.error) {
    const { bugs, vulnerabilidades, codeSmells, hotspots } = datos.sonar;
    punto.sonar = { bugs, vulnerabilidades, codeSmells, hotspots };
  }
  if (!datos.pruebas.error) {
    const { main, qa } = datos.pruebas.cobertura;
    const linea = (c) =>
      c ? { lineas: c.lineas, funciones: c.funciones, ramas: c.ramas } : null;
    punto.cobertura = { main: linea(main), qa: linea(qa) };
  }
  const dias = historia.dias.filter((d) => d.dia !== dia);
  dias.push(punto);
  dias.sort((a, b) => a.dia.localeCompare(b.dia));
  return { version: 1, dias: dias.slice(-DIAS_HISTORIA) };
}
