FROM node:22-bookworm-slim AS ui
WORKDIR /app
COPY package*.json ./
RUN npm ci --no-audit --no-fund
COPY app.jsx style.css bundle.mjs ./
RUN node bundle.mjs
FROM eclipse-temurin:21-jdk AS builder
WORKDIR /app
COPY --from=ui /app/build/index.html build/index.html
COPY Build.java Flux.java ./
RUN java Build.java
FROM eclipse-temurin:21-jre
ENV PORT=10000
COPY --from=builder /app/Flux.jar /app.jar
USER 10001
CMD ["java","-Xmx256m","-jar","/app.jar"]
