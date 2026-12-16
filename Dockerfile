FROM node:22-slim AS ui
WORKDIR /build
COPY package*.json ./
RUN npm ci
COPY logic.js desk.js ./
COPY web web
RUN npm run build
FROM python:3.11-slim
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends libgl1 libglib2.0-0 && rm -rf /var/lib/apt/lists/*
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY intake.py server.py ./
COPY --from=ui /build/web ./web
USER 65534
EXPOSE 8000
CMD ["uvicorn","server:app","--host","0.0.0.0","--port","8000"]
