FROM node:22-alpine AS build
WORKDIR /repo
ARG VITE_API_BASE_URL=http://localhost:5000
ARG VITE_AI_GATEWAY_URL=http://localhost:8000
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL
ENV VITE_AI_GATEWAY_URL=$VITE_AI_GATEWAY_URL
COPY . .
RUN npm install && npm run build

FROM node:22-alpine AS core-api
WORKDIR /repo
ENV NODE_ENV=production
ENV ENABLE_NODE_AI_GATEWAY=false
ENV PORT=5000
COPY --from=build /repo /repo
EXPOSE 5000
CMD ["npx", "tsx", "apps/web/server/run.ts"]

FROM nginx:1.27-alpine AS web
COPY --from=build /repo/apps/web/dist /usr/share/nginx/html
EXPOSE 80
