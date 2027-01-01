FROM node:22-alpine
WORKDIR /app
COPY package.json server.js migration.js beispiel.json ./
COPY public ./public
ENV PORT=3470 DATA_DIR=/data NODE_ENV=production
RUN mkdir -p /data && chown node:node /data
USER node
VOLUME /data
EXPOSE 3470
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s CMD node -e "fetch('http://127.0.0.1:3470/api/version').then(r=>process.exit(r.status<500?0:1)).catch(()=>process.exit(1))"
CMD ["node","server.js"]
