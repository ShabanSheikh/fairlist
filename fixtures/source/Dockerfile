FROM python:3.12-slim
WORKDIR /app
COPY server.py /app/server.py
COPY jobs /app/jobs
COPY static /app/static
EXPOSE 8099
CMD ["python", "/app/server.py"]
