# Spec 26: k6 (última estable) con los paquetes de Alpine al día. Vuelve al
# usuario sin privilegios de la imagen oficial.
FROM grafana/k6:2.4.0@sha256:d41bb79cd8de5a7ad619b53570e3712633e8bff0937010a5c6c57a4747e7a276
USER root
RUN apk upgrade --no-cache
USER 12345
