#!/bin/bash
set -e

# Persistent storage (backed by the Fly volume mounted at /opt/appwrite-executor/storage)
mkdir -p /opt/appwrite-executor/storage/builds
mkdir -p /opt/appwrite-executor/storage/functions
mkdir -p /opt/appwrite-executor/storage/sites

# Build the executor env file from Fly secrets (Fly injects secrets as env vars)
cat > /opt/appwrite-executor/.env <<ENVEOF
OPR_EXECUTOR_SECRET=${OPR_EXECUTOR_SECRET}
OPR_EXECUTOR_ENV=production
OPR_EXECUTOR_RUNTIMES=node-18.0,node-20.0,php-8.3
OPR_EXECUTOR_NETWORK=appwrite_runtimes
OPR_EXECUTOR_INACTIVE_THRESHOLD=60
OPR_EXECUTOR_MAINTENANCE_INTERVAL=3600
OPR_EXECUTOR_STORAGE_DEVICE=local
OPR_EXECUTOR_LOGGING_CONFIG=
ENVEOF

# Start a real Docker daemon inside this Fly machine
dockerd --host=unix:///var/run/docker.sock --storage-driver=overlay2 &
until docker info >/dev/null 2>&1; do sleep 1; done
echo "dockerd is up"

# Networks (the executor creates appwrite_runtimes itself too, this is harmless)
docker network create executor_control 2>/dev/null || true
docker network create appwrite_runtimes 2>/dev/null || true

docker pull openruntimes/executor:0.29.0

# --name and --hostname MUST both be exc1 (the executor looks itself up by hostname).
# exec replaces this script so the executor becomes the machine's main process:
# if it crashes, Fly restarts the whole machine automatically.
exec docker run --rm \
  --name exc1 --hostname exc1 \
  --network executor_control \
  --env-file /opt/appwrite-executor/.env \
  -v /var/run/docker.sock:/var/run/docker.sock \
  -v /opt/appwrite-executor/storage/builds:/storage/builds \
  -v /opt/appwrite-executor/storage/functions:/storage/functions \
  -v /opt/appwrite-executor/storage/sites:/storage/sites \
  -v /tmp:/tmp \
  -e PORT=8082 -p 0.0.0.0:8082:8082 \
  openruntimes/executor:0.29.0
