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

# download <address> <file> <site name>
download() {
  code=0
  curl -fsSL --retry 2 --connect-timeout 20 --speed-limit 100 --speed-time 60 "$1" -o "$2" 2>"$temp/why" || code=$?
  case $code in
    0) return ;;
    5 | 6 | 7) fail "Could not reach $3. Check your internet connection, VPN or proxy, then run this again." ;;
    22) fail "$3 refused the download. On a company network it may be blocked: ask your IT team to allow $3. Otherwise try again in a few minutes." ;;
    23) fail "Could not save the download. Check that the disk is not full, then run this again." ;;
    28) fail "$3 answered too slowly. Check your internet connection, then run this again." ;;
    35 | 51 | 58 | 60 | 77) fail "Could not make a secure connection to $3. Check that this computer's date and time are right. On a company network, ask your IT team about its security certificate." ;;
    *) fail "The download from $3 did not finish. Run this again. Details: $(cat "$temp/why")" ;;
  esac
}

# unpack <file> <folder> <site name>
unpack() {
  gzip -t "$1" 2>/dev/null || fail "$3 sent something other than the expected file. A company network or a Wi-Fi sign-in page may be blocking it. Open a web page to check, then run this again."
  tar -xzf "$1" -C "$2" --strip-components=1 2>"$temp/why" || fail "Could not unpack the download. Check that the disk is not full, then run this again. Details: $(tail -n 1 "$temp/why")"
}

# True when the Node.js found first on PATH is 22.19 or newer and comes with npm.
node_is_recent() {
  command -v npm >/dev/null 2>&1 && command -v npx >/dev/null 2>&1 &&
    node -e 'const [a, b] = process.versions.node.split("."); process.exit(a > 22 || (a == 22 && b >= 19) ? 0 : 1)' >/dev/null 2>&1
}

checksum() {
  if command -v sha256sum >/dev/null 2>&1; then sha256sum "$1"; else shasum -a 256 "$1"; fi | cut -d ' ' -f 1
}

# Only matters when Node.js has to be downloaded.
check_system() {
  case "$(uname -s)" in
    Darwin)
      version=$(sw_vers -productVersion 2>/dev/null || echo 99)
      major=${version%%.*}
      minor=${version#*.}
      minor=${minor%%.*}
      if [ "$major" -lt 13 ] || { [ "$major" -eq 13 ] && [ "$minor" -lt 5 ]; }; then
        fail "This needs macOS 13.5 or newer. This Mac has $version. Update macOS, or use another computer."
      fi ;;
    Linux)
      if (ldd --version 2>&1 || true) | grep -qi musl; then
        fail "nodejs.org has no ready-made Node.js for this kind of Linux. Install Node.js 22.19 or newer with your package manager, then run this again."
      fi ;;
    *) fail "This script is for macOS and Linux." ;;
  esac
}

get_node() {
  check_system
  case "$(uname -s)" in
    Darwin) system=darwin ;;
    *) system=linux ;;
  esac
  case "$(uname -m)" in
    arm64 | aarch64) chip=arm64 ;;
    x86_64 | amd64) chip=x64 ;;
    *) fail "There is no ready-made Node.js for this processor. Install Node.js 22.19 or newer, then run this again." ;;
  esac

  command -v sha256sum >/dev/null 2>&1 || command -v shasum >/dev/null 2>&1 || fail "This needs sha256sum to check downloads. Install it, then run this again."
  download "$NODE_DIST/SHASUMS256.txt" "$temp/sums" nodejs.org
  line=$(grep -- "-$system-$chip\.tar\.gz\$" "$temp/sums") || fail "nodejs.org sent no Node.js for this computer. A company network may be blocking it. Otherwise install Node.js 22.19 or newer, then run this again."
  expected=${line%% *}
  file=${line##* }

  say "Downloading ${file%.tar.gz} from nodejs.org into $to/.tools ..."
  download "$NODE_DIST/$file" "$temp/$file" nodejs.org
  [ "$(checksum "$temp/$file")" = "$expected" ] || fail "The Node.js download is damaged, so it was not used. Run this again."

  rm -rf "$to/.tools/node" "$to/.tools/node.new"
  mkdir -p "$to/.tools/node.new"
  unpack "$temp/$file" "$to/.tools/node.new" nodejs.org
  mv "$to/.tools/node.new" "$to/.tools/node"
}

# In a function, so that a download cut off half way runs nothing.
main() {
  [ -z "${SUDO_USER:-}" ] || fail "Run this without sudo. It needs no administrator rights."
  here=$(pwd 2>/dev/null) && [ -d "$here" ] || fail "This folder no longer exists. Run: cd ~  then run this again."
  to="${here%/}/artifact-links"
  case "$(uname -s)" in
    MINGW* | MSYS* | CYGWIN*) fail "On Windows, open PowerShell and use the Windows command from the README." ;;
  esac
  [ ! -e "$to/.git" ] || fail "$to is a Git copy. Update it with: git pull, then npm run setup in its worker folder."
  [ -w "$here" ] || fail "You cannot create files in $here. Run: cd ~  then run this again."
  if [ -e "$to" ] && [ ! -f "$to/worker/wrangler.jsonc" ] && [ ! -d "$to/.tools" ]; then
    fail "$to already exists and is not a copy of this project. Run this from another folder."
  fi
  for tool in curl tar gzip; do command -v "$tool" >/dev/null 2>&1 || fail "This needs $tool. Install it, then run this again."; done

  # Node.js and the Cloudflare tools take about 450 MB. An update needs almost nothing.
  free=$(df -Pk "$here" 2>/dev/null | awk 'NR == 2 { print $4 }') || free=
  case $free in '' | *[!0-9]*) free=9999999 ;; esac
  [ -d "$to/worker/node_modules" ] || [ "$free" -ge 614400 ] || fail "This needs about 600 MB of free disk space, and only $((free / 1024)) MB is free. Make some room, then run this again."

  temp=$(mktemp -d) || fail "Could not create a temporary folder. Check that the disk is not full, then run this again."
  trap 'rm -rf "$temp"' EXIT
  trap 'printf "\nStopped. Run the same command again to continue.\n" >&2; exit 130' INT TERM

  say "Downloading Artifact Links from GitHub ..."
  download "$ARCHIVE" "$temp/project.tar.gz" github.com
  mkdir "$temp/project"
  unpack "$temp/project.tar.gz" "$temp/project" github.com

  if node_is_recent; then
    say "Using the Node.js already on this computer ($(node --version))."
  else
    PATH="$to/.tools/node/bin:$PATH"
    export PATH
    node_is_recent || get_node
    hash -r
    node_is_recent || fail "The downloaded Node.js does not run on this computer. Security software may be blocking it: ask your IT team. Otherwise install Node.js 22.19 or newer, then run this again."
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
