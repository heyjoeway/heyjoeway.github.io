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
    git clone --branch "$REPO_BRANCH" "$REPO_URL" .
else
    echo "Updating existing checkout..."
    git fetch origin "$REPO_BRANCH" || echo "Could not fetch; using what was fetched before."
    # joeysvelte used to be a submodule. Its checkout would block the update
    # that replaces it with regular files, so remove it first (the update
    # brings the same code back). Only when that update will go through,
    # so a failed one doesn't leave the site without it.
    if [ -f src/lib/joeysvelte/.git ] \
        && ! git cat-file -e FETCH_HEAD:.gitmodules 2>/dev/null \
        && git merge-base --is-ancestor HEAD FETCH_HEAD; then
        echo "Removing old joeysvelte submodule checkout..."
        git submodule deinit -f src/lib/joeysvelte || true
        rm -rf src/lib/joeysvelte .git/modules/src/lib/joeysvelte
    fi
    # Don't fail startup if this can't fast-forward (e.g. uncommitted or
    # unpushed local edits); watchChanges.sh merges on its next push
    git merge --ff-only FETCH_HEAD || echo "Could not fast-forward; leaving the checkout as is."
fi

npm ci

exec sh ./watchChanges.sh
