#!/bin/sh
# Clones the site into /app (a volume) on first start, updates it on later
# starts, then hands over to the repo's own watchChanges.sh, which runs the
# dev server and auto-commits/pushes edits.
set -e

REPO_URL="${REPO_URL:-https://github.com/heyjoeway/heyjoeway.github.io.git}"
REPO_BRANCH="${REPO_BRANCH:-master}"

cd /app

if [ ! -d .git ]; then
    echo "Cloning $REPO_URL ($REPO_BRANCH)..."
    # Full history: post dates come from git
    git clone --recurse-submodules --branch "$REPO_BRANCH" "$REPO_URL" .
else
    echo "Updating existing checkout..."
    # Don't fail startup if this can't fast-forward (e.g. uncommitted or
    # unpushed local edits); watchChanges.sh merges on its next push
    git pull --ff-only || echo "Could not fast-forward; leaving the checkout as is."
    git submodule update --init --recursive || true
fi

npm ci

exec sh ./watchChanges.sh
