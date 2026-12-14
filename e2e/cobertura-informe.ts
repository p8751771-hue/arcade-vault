// Spec 29: teardown global. Con `E2E_COBERTURA=1` une la cobertura de todas las
// pruebas y escribe `e2e/resultados/cobertura/` (resumen.json, lcov.info y el
// informe V8); sin la variable no hace nada.
import MCR from "monocart-coverage-reports";
import { COBERTURA, OPCIONES_COBERTURA } from "./cobertura-opciones";

export default async function coberturaInforme() {
  if (COBERTURA) await MCR(OPCIONES_COBERTURA).generate();
}
