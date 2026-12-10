// Spec 26: carga HTTP suave sobre Arcade Vault. Sustituye entero el ejemplo de
// otro producto: aquí no hay login ni admin, ni escenarios de pico o estrés, ni
// navegador (los FPS los mide Playwright, proyecto `rendimiento`). Solo lee.
//
//   docker compose -f perf/docker-compose.yml run --rm k6 run /perf/k6/arcade.js
//
// `BASE_URL` (por defecto http://web:3000, red `arcade-vault-red`) cambia el
// destino. La salida a InfluxDB la pone `K6_OUT` en perf/docker-compose.yml.
import http from "k6/http";
import { check } from "k6";

const BASE_URL = __ENV.BASE_URL || "http://web:3000";

const PAGINAS = ["/", "/biblioteca", "/juegos/cruce", "/salon-de-la-fama"];

export const options = {
  scenarios: {
    paginas: {
      executor: "constant-arrival-rate",
      // Como mucho 5 peticiones por segundo durante 1 minuto.
      rate: 5,
      timeUnit: "1s",
      duration: "1m",
      preAllocatedVUs: 5,
      maxVUs: 10,
    },
  },
  // Se informan en el resumen y en el informe; no cortan la ejecución.
  thresholds: {
    http_req_duration: ["p(95)<800"],
    http_req_failed: ["rate<0.01"],
  },
};

let siguiente = 0;

export default function () {
  // Reparto por turnos: cada página recibe la misma carga.
  const pagina = PAGINAS[siguiente++ % PAGINAS.length];
  const res = http.get(`${BASE_URL}${pagina}`, {
    tags: { pagina, name: pagina },
  });
  check(res, {
    "responde 200": (r) => r.status === 200,
    "sin NO SE PUDO CARGAR": (r) =>
      typeof r.body === "string" && !r.body.includes("NO SE PUDO CARGAR"),
  });
}
