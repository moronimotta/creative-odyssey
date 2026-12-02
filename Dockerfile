# A Creative Odyssey: one image with the React app and the Go server.
#   docker build -t creative-odyssey .
#   docker run -p 8080:8080 --env-file backend/.env -e COOKIE_SECURE=false creative-odyssey
# Settings (DATABASE_URL, STRIPE_SECRET_KEY, RESEND_API_KEY, …) come from the host's environment, never the image.

# 1. Front end → static files
FROM node:24-alpine AS web
WORKDIR /src/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
# The type check also reads the generated dictionary (used by a test).
COPY content/build /src/content/build
RUN npm run build

# 2. Go server → one static binary (pure-Go SQLite driver, so no cgo)
FROM golang:1.26-alpine AS api
WORKDIR /src/backend
COPY backend/go.mod backend/go.sum ./
RUN go mod download
COPY backend/ ./
RUN CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o /out/server .

# 3. Small runtime image
FROM alpine:3.22
RUN apk add --no-cache ca-certificates tzdata && adduser -D -H -u 10001 odyssey
WORKDIR /app
COPY --from=api /out/server /app/server
COPY --from=web /src/frontend/dist /app/frontend/dist
COPY content/build /app/content/build
# Everything readable by the non-root user, whatever permissions files had on the build machine.
RUN chmod -R a+rX /app
ENV PORT=8080 \
    GIN_MODE=release \
    COOKIE_SECURE=true \
    FRONTEND_DIR=/app/frontend/dist \
    CONTENT_DIR=/app/content/build
USER odyssey
EXPOSE 8080
# The same binary runs admin commands: docker exec … /app/server admin grant you@example.com
ENTRYPOINT ["/app/server"]
