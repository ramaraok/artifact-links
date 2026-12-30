#!/bin/sh
# The one command for macOS and Linux:
#   curl -fsSL https://raw.githubusercontent.com/ramaraok/artifact-links/main/install.sh | sh
#
# Needs neither Node.js nor Git. Everything goes into ./artifact-links, without administrator rights:
#   - this project, from GitHub
#   - Node.js, from nodejs.org, in artifact-links/.tools, and only if this computer has no recent one
# It changes no system settings and no PATH. Run it again from the same place to update.
set -eu

ARCHIVE="${ARTIFACT_LINKS_ARCHIVE:-https://codeload.github.com/ramaraok/artifact-links/tar.gz/refs/heads/main}"
NODE_DIST="https://nodejs.org/dist/latest-v24.x"

say() { printf '%s\n' "$*"; }
fail() { printf '\n%s\n' "$*" >&2; exit 1; }

# True when the Node.js found first on PATH is 22.19 or newer and comes with npm.
node_is_recent() {
  command -v npm >/dev/null 2>&1 && command -v npx >/dev/null 2>&1 &&
    node -e 'const [a, b] = process.versions.node.split("."); process.exit(a > 22 || (a == 22 && b >= 19) ? 0 : 1)' >/dev/null 2>&1
}

checksum() {
  if command -v sha256sum >/dev/null 2>&1; then sha256sum "$1"; else shasum -a 256 "$1"; fi | cut -d ' ' -f 1
}

get_node() {
  case "$(uname -s)" in
    Darwin) system=darwin ;;
    Linux) system=linux ;;
    *) fail "This script is for macOS and Linux. For Windows, see the README." ;;
  esac
  case "$(uname -m)" in
    arm64 | aarch64) chip=arm64 ;;
    x86_64 | amd64) chip=x64 ;;
    *) fail "There is no ready-made Node.js for this processor. Install Node.js 22.19 or newer, then run this again." ;;
  esac

  curl -fsSL "$NODE_DIST/SHASUMS256.txt" -o "$temp/sums" || fail "Could not reach nodejs.org. Check the connection, then run this again."
  line=$(grep -- "-$system-$chip\.tar\.gz\$" "$temp/sums") || fail "nodejs.org has no download for this computer."
  expected=${line%% *}
  file=${line##* }

  say "Downloading ${file%.tar.gz} from nodejs.org into $to/.tools ..."
  curl -fsSL "$NODE_DIST/$file" -o "$temp/$file" || fail "The Node.js download did not finish. Run this again."
  [ "$(checksum "$temp/$file")" = "$expected" ] || fail "The Node.js download is damaged, so it was not used. Run this again."

  rm -rf "$to/.tools/node" "$to/.tools/node.new"
  mkdir -p "$to/.tools/node.new"
  tar -xzf "$temp/$file" -C "$to/.tools/node.new" --strip-components=1
  mv "$to/.tools/node.new" "$to/.tools/node"
}

# In a function, so that a download cut off half way runs nothing.
main() {
  to="$(pwd)/artifact-links"
  [ ! -e "$to/.git" ] || fail "$to is a Git copy. Update it with: git pull, then npm run setup in its worker folder."
  if [ -e "$to" ] && [ ! -f "$to/worker/wrangler.jsonc" ] && [ ! -d "$to/.tools" ]; then
    fail "$to already exists and is not a copy of this project. Run this from another folder."
  fi
  for tool in curl tar; do command -v "$tool" >/dev/null 2>&1 || fail "This needs $tool. Install it, then run this again."; done

  temp=$(mktemp -d)
  trap 'rm -rf "$temp"' EXIT
  trap 'exit 130' INT TERM

  say "Downloading Artifact Links from GitHub ..."
  curl -fsSL "$ARCHIVE" -o "$temp/project.tar.gz" || fail "Could not download from GitHub. Check the connection, then run this again."
  mkdir "$temp/project"
  tar -xzf "$temp/project.tar.gz" -C "$temp/project" --strip-components=1

  if node_is_recent; then
    say "Using the Node.js already on this computer ($(node --version))."
  else
    PATH="$to/.tools/node/bin:$PATH"
    export PATH
    node_is_recent || get_node
    hash -r
    node_is_recent || fail "The downloaded Node.js does not run on this computer. Install Node.js 22.19 or newer, then run this again."
  fi

  # Trust the certificates this computer trusts, as curl and the browser do. Many company networks need it.
  export NODE_USE_SYSTEM_CA=1

  # When this script is piped in, its input is the script. Questions need the keyboard.
  if [ ! -t 0 ] && (: </dev/tty) 2>/dev/null; then
    node "$temp/project/install.mjs" </dev/tty
  else
    node "$temp/project/install.mjs"
  fi
}

main
