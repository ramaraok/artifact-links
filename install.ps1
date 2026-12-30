# The one command for Windows, in PowerShell:
#   irm https://raw.githubusercontent.com/ramaraok/artifact-links/main/install.ps1 | iex
#
# Needs neither Node.js nor Git. Everything goes into .\artifact-links, without administrator rights:
#   - this project, from GitHub
#   - Node.js, from nodejs.org, in artifact-links\.tools, and only if this computer has no recent one
# It changes no system settings and no PATH. Run it again from the same place to update.
# Keep this file plain ASCII: Windows PowerShell 5.1 misreads anything else.

& {
  $ErrorActionPreference = 'Stop'
  $ProgressPreference = 'SilentlyContinue' # the progress bar makes downloads many times slower
  $archive = if ($env:ARTIFACT_LINKS_ARCHIVE) { $env:ARTIFACT_LINKS_ARCHIVE } else { 'https://codeload.github.com/ramaraok/artifact-links/zip/refs/heads/main' }
  $dist = 'https://nodejs.org/dist/latest-v24.x'

  # True when the Node.js found first on PATH is 22.19 or newer and comes with npm.
  function Test-Node {
    foreach ($name in 'node', 'npm', 'npx') { if (-not (Get-Command $name -ErrorAction SilentlyContinue)) { return $false } }
    try { return [version]((& node --version) -replace '^v', '') -ge [version]'22.19.0' } catch { return $false }
  }

  # Part of Windows 10 and later. By full path, because the tar that comes with Git cannot open zip files.
  function Expand-Zip($zip, $folder) {
    New-Item -ItemType Directory -Force $folder | Out-Null
    & "$env:SystemRoot\System32\tar.exe" -xf $zip -C $folder --strip-components=1
    if ($LASTEXITCODE -ne 0) { throw "Could not unpack $zip" }
  }

  $to = Join-Path (Get-Location).ProviderPath 'artifact-links'
  $temp = Join-Path ([IO.Path]::GetTempPath()) ('artifact-links-' + [guid]::NewGuid())
  $path = $env:Path
  $systemCa = $env:NODE_USE_SYSTEM_CA
  try {
    if (Test-Path "$to\.git") { throw "$to is a Git copy. Update it with: git pull, then npm run setup in its worker folder." }
    if ((Test-Path $to) -and -not (Test-Path "$to\worker\wrangler.jsonc") -and -not (Test-Path "$to\.tools")) {
      throw "$to already exists and is not a copy of this project. Run this from another folder."
    }
    New-Item -ItemType Directory $temp | Out-Null

    Write-Host 'Downloading Artifact Links from GitHub ...'
    Invoke-WebRequest -UseBasicParsing $archive -OutFile "$temp\project.zip"
    Expand-Zip "$temp\project.zip" "$temp\project"

    if (Test-Node) {
      Write-Host "Using the Node.js already on this computer ($(& node --version))."
    } else {
      $env:Path = "$to\.tools\node;$env:Path"
      if (-not (Test-Node)) {
        $chip = if ($env:PROCESSOR_ARCHITECTURE -eq 'ARM64' -or $env:PROCESSOR_ARCHITEW6432 -eq 'ARM64') { 'arm64' } else { 'x64' }
        Invoke-WebRequest -UseBasicParsing "$dist/SHASUMS256.txt" -OutFile "$temp\sums"
        $line = Get-Content "$temp\sums" | Where-Object { $_ -match "-win-$chip\.zip$" } | Select-Object -First 1
        if (-not $line) { throw 'nodejs.org has no download for this computer.' }
        $expected, $file = $line -split '\s+'

        Write-Host "Downloading $($file -replace '\.zip$', '') from nodejs.org into $to\.tools ..."
        Invoke-WebRequest -UseBasicParsing "$dist/$file" -OutFile "$temp\$file"
        if ((Get-FileHash "$temp\$file" -Algorithm SHA256).Hash -ne $expected) { throw 'The Node.js download is damaged, so it was not used. Run this again.' }

        foreach ($old in "$to\.tools\node", "$to\.tools\node.new") { if (Test-Path $old) { Remove-Item -Recurse -Force $old } }
        Expand-Zip "$temp\$file" "$to\.tools\node.new"
        Rename-Item "$to\.tools\node.new" 'node'
        if (-not (Test-Node)) { throw 'The downloaded Node.js does not run on this computer. Install Node.js 22.19 or newer, then run this again.' }
      }
    }

    # Trust the certificates this computer trusts, as the browser does. Many company networks need it.
    $env:NODE_USE_SYSTEM_CA = '1'
    & node "$temp\project\install.mjs"
    if ($LASTEXITCODE -ne 0) { throw 'Setup did not finish. The message above says why.' }
  } catch {
    # Not "exit": that would close the window before the message can be read.
    Write-Host "`n$($_.Exception.Message)" -ForegroundColor Red
    $global:LASTEXITCODE = 1
  } finally {
    $env:Path = $path
    $env:NODE_USE_SYSTEM_CA = $systemCa
    if (Test-Path $temp) { Remove-Item -Recurse -Force $temp }
  }
}
