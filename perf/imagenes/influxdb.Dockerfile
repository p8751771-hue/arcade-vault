# Spec 26: InfluxDB 1.x (la línea que k6 soporta sin extensiones) con los
# paquetes del sistema al día. La imagen oficial 1.13.2 es la última estable,
# pero su base Debian trae CRITICAL/HIGH ya arreglados en Debian.
FROM influxdb:1.13.2@sha256:1af977b298d63558897aeab3533e4f4e4d31dc9755da0b9b625fb3a4e56da332
USER root
RUN apt-get update \
 && apt-get -y upgrade \
 && rm -rf /var/lib/apt/lists/*
# Vuelve al usuario sin privilegios de la imagen oficial.
USER influxdb
