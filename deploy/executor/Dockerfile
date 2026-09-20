# Adesua — OpenRuntimes Executor running on Fly.io (Docker-in-Docker)
# This image starts a real Docker daemon inside the Fly machine,
# then launches the OpenRuntimes executor connected to that daemon.
FROM docker:27-dind

RUN apk add --no-cache bash curl

COPY start.sh /start.sh
RUN chmod +x /start.sh

CMD ["/start.sh"]
