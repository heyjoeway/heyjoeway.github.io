FROM node:22-alpine

# Git is needed at runtime: the repo is cloned into a volume on first start,
# post timestamps come from its history, and changes get auto-committed
RUN apk --no-cache add git git-lfs openssh-client && \
    git lfs install --system

COPY entrypoint.sh /usr/local/bin/entrypoint.sh
RUN chmod +x /usr/local/bin/entrypoint.sh

WORKDIR /app
EXPOSE 5173

ENTRYPOINT ["/usr/local/bin/entrypoint.sh"]
