# ReadyCheck runner for your own network.
# Build from the repository root:  docker build -f runner/own/Dockerfile -t readycheck-runner .
# The Playwright image version must match the "playwright" version in package.json.
FROM mcr.microsoft.com/playwright:v1.58.2-noble
ENV NODE_ENV=production PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 READYCHECK_STATE_DIR=/state
WORKDIR /app
RUN npm install --omit=dev --no-audit --no-fund --no-save playwright@1.58.2 && npm cache clean --force
# Only the files the runner needs. No Jira app code, no hosted service code.
COPY runner/own/package.json ./package.json
COPY forge/src/execution/transport.mjs ./forge/src/execution/transport.mjs
COPY runner/agent/deterministic.mjs runner/agent/browser.mjs runner/agent/loop.mjs runner/agent/protocol.mjs runner/agent/system.mjs runner/agent/partial-evidence.mjs runner/agent/action-evidence.mjs ./runner/agent/
COPY runner/own/*.mjs ./runner/own/
RUN rm -f runner/own/*.test.mjs && mkdir -p /state && chown pwuser:pwuser /state && chmod 700 /state
# Non-root. Works with --read-only when /state and /tmp are writable mounts.
USER pwuser
VOLUME ["/state"]
ENTRYPOINT ["node","runner/own/start.mjs"]
