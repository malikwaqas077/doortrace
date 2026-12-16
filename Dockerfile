FROM python:3.11-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY app.py engine.py ./
COPY docs docs
COPY .streamlit .streamlit
USER 65534
CMD ["streamlit","run","app.py","--server.address=0.0.0.0","--server.headless=true"]
