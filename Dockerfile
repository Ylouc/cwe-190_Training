FROM node:20-alpine
WORKDIR /app
ENV PORT=8080
COPY server.js defaults.json ./
COPY public ./public
RUN mkdir -p /app/data
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://localhost:8080/api/state || exit 1
CMD ["node", "server.js"]
