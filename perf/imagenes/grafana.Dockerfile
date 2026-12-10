# Spec 26: Grafana OSS (última estable; la imagen de la edición Open Source es
# `grafana/grafana`, `grafana/grafana-oss` no pasa de la 13.0.2) con los paquetes
# de Alpine al día. Lo que traen sus binarios Go solo lo arregla Grafana con una
# versión nueva. Vuelve al usuario `grafana` (472) de la imagen oficial.
FROM grafana/grafana:13.4.0@sha256:0dcf4655bb133fe9f477dadc16c89b28d3da234b4598221ea693c391ac0d68b2
USER root
# El plugin incluido Tempo trae un binario Go con CVE que solo arregla Grafana;
# el stack solo usa la fuente de datos de InfluxDB, así que se quita.
RUN apk upgrade --no-cache \
 && rm -rf /usr/share/grafana/data/plugins-bundled/tempo
USER 472
