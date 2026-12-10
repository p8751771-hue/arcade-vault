// Spec 29: setup global. Con `E2E_COBERTURA=1` vacía la caché de cobertura de
// una ejecución anterior; sin la variable no hace nada.
import MCR from "monocart-coverage-reports";
import { COBERTURA, OPCIONES_COBERTURA } from "./cobertura-opciones";

export default function coberturaInicio() {
  if (COBERTURA) MCR(OPCIONES_COBERTURA).cleanCache();
}
