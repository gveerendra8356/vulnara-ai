# Vulnara backend image.
#
# The key reason this is a Docker build (instead of Render's plain Python
# runtime) is `nmap`: it gives real service/version detection (`nmap -sV`).
# Without nmap the app falls back to a pure-Python port scanner that can see
# open ports but not product/version, which makes CVE matching inaccurate.
FROM python:3.11-slim

# System deps: nmap for accurate recon. Clean apt lists to keep the image small.
RUN apt-get update \
    && apt-get install -y --no-install-recommends nmap \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Install Python deps first for better layer caching.
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# App source (build context is the backend/ dir — see render.yaml rootDir).
COPY . .

EXPOSE 8000

# Render injects $PORT; default to 8000 for local `docker run`.
CMD ["sh", "-c", "uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}"]
