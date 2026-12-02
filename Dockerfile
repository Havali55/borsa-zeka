# Borsa Zekâ MCP sunucusu (stdio). Sunucu tek dosya olarak paketlendiği için bağımlılık kurulumu gerekmez.
FROM node:22-alpine
WORKDIR /app
COPY plugin/server/server.mjs ./server.mjs
ENV BORSA_DATA_DIR=/data
VOLUME ["/data"]
ENTRYPOINT ["node", "server.mjs"]
