# The one command for Windows, in PowerShell:
#   irm https://raw.githubusercontent.com/ramaraok/artifact-links/main/install.ps1 | iex
#
# Needs neither Node.js nor Git. Everything goes into .\artifact-links, without administrator rights:
#   - this project, from GitHub
#   - Node.js, from nodejs.org, in artifact-links\.tools, and only if this computer has no recent one
# It changes no system settings and no PATH. Run it again from the same place to update.
# Keep this file plain ASCII: Windows PowerShell 5.1 misreads anything else.

& {
  if ($ExecutionContext.SessionState.LanguageMode -ne 'FullLanguage') {
    Write-Host "`nThis computer's security policy does not let PowerShell run this. Ask your IT team, or use another computer." -ForegroundColor Red
    return
  }
  $ErrorActionPreference = 'Stop'
  $ProgressPreference = 'SilentlyContinue' # the progress bar makes downloads many times slower
  $archive = if ($env:ARTIFACT_LINKS_ARCHIVE) { $env:ARTIFACT_LINKS_ARCHIVE } else { 'https://codeload.github.com/ramaraok/artifact-links/zip/refs/heads/main' }
  $dist = 'https://nodejs.org/dist/latest-v24.x'

  # True when the Node.js found first on PATH is 22.19 or newer and comes with npm.
  function Test-Node {
    foreach ($name in 'node', 'npm', 'npx') { if (-not (Get-Command $name -ErrorAction SilentlyContinue)) { return $false } }
    try { return [version]((& node --version) -replace '^v', '') -ge [version]'22.19.0' } catch { return $false }
  }

  function Get-Download($address, $file, $site) {
    try { Invoke-WebRequest -UseBasicParsing $address -OutFile $file -TimeoutSec 900 } catch {
      $why = $_.Exception
      if ($why.Response) { throw "$site refused the download. On a company network it may be blocked: ask your IT team to allow $site. Otherwise try again in a few minutes." }
      if ("$($why.Status)" -in 'TrustFailure', 'SecureChannelFailure') {
        throw "Could not make a secure connection to $site. Check that this computer's date and time are right. On a company network, ask your IT team about its security certificate."
      }
      if ($why -is [IO.IOException]) { throw "Could not save the download. Check that the disk is not full, then run this again. Details: $($why.Message)" }
      throw "Could not download from $site. Check your internet connection, VPN or proxy, then run this again. Details: $($why.Message)"
    }
  }

  # Part of Windows 10 and later. By full path, because the tar that comes with Git cannot open zip files.
  function Expand-Zip($zip, $folder, $site) {
    $stream = [IO.File]::OpenRead($zip)
    try { $isZip = $stream.ReadByte() -eq 0x50 -and $stream.ReadByte() -eq 0x4B } finally { $stream.Dispose() }
    if (-not $isZip) { throw "$site sent something other than the expected file. A company network or a Wi-Fi sign-in page may be blocking it. Open a web page to check, then run this again." }
    New-Item -ItemType Directory -Force $folder | Out-Null
    & "$env:SystemRoot\System32\tar.exe" -xf $zip -C $folder --strip-components=1
    if ($LASTEXITCODE -ne 0) { throw 'Could not unpack the download. Check that the disk is not full, then run this again.' }
  }

  $here = (Get-Location).ProviderPath
  $to = Join-Path $here 'artifact-links'
  $temp = Join-Path ([IO.Path]::GetTempPath()) ('artifact-links-' + [guid]::NewGuid())
  $path = $env:Path
  $systemCa = $env:NODE_USE_SYSTEM_CA
  try {
    if ((Get-Location).Provider.Name -ne 'FileSystem' -or $here.StartsWith('\\')) { throw 'Run this from a folder on this computer, not a network folder. Run: cd $HOME  then run this again.' }
    # An administrator window opens in System32.
    if ($here -like "$env:SystemRoot*") { throw "This would install into the Windows folder. Open PowerShell normally, not as administrator. Or run: cd `$HOME  then run this again." }
    if (-not (Test-Path "$env:SystemRoot\System32\tar.exe")) { throw 'This needs Windows 10 (version 1803) or newer. Update Windows, or use another computer.' }
    if (Test-Path "$to\.git") { throw "$to is a Git copy. Update it with: git pull, then npm run setup in its worker folder." }
    if ((Test-Path $to) -and -not (Test-Path "$to\worker\wrangler.jsonc") -and -not (Test-Path "$to\.tools")) {
      throw "$to already exists and is not a copy of this project. Run this from another folder."
    }
    try {
      $probe = Join-Path $here ('.artifact-links-' + [guid]::NewGuid())
      New-Item -ItemType File $probe | Out-Null
      Remove-Item -Force $probe
    } catch { throw "You cannot create files in $here, or security software blocks it. Run: cd `$HOME  then run this again." }
    # Node.js and the Cloudflare tools take about 450 MB. An update needs almost nothing.
    $free = [math]::Floor((New-Object IO.DriveInfo ([IO.Path]::GetPathRoot($here))).AvailableFreeSpace / 1MB)
    if ($free -lt 600 -and -not (Test-Path "$to\worker\node_modules")) { throw "This needs about 600 MB of free disk space, and only $free MB is free. Make some room, then run this again." }
    New-Item -ItemType Directory $temp | Out-Null

    Write-Host 'Downloading Artifact Links from GitHub ...'
    Get-Download $archive "$temp\project.zip" 'github.com'
    Expand-Zip "$temp\project.zip" "$temp\project" 'github.com'

    if (Test-Node) {
      Write-Host "Using the Node.js already on this computer ($(& node --version))."
    } else {
      $env:Path = "$to\.tools\node;$env:Path"
      if (-not (Test-Node)) {
        $chip = if ($env:PROCESSOR_ARCHITECTURE -eq 'ARM64' -or $env:PROCESSOR_ARCHITEW6432 -eq 'ARM64') { 'arm64' } else { 'x64' }
        Get-Download "$dist/SHASUMS256.txt" "$temp\sums" 'nodejs.org'
        $line = Get-Content "$temp\sums" | Where-Object { $_ -match "-win-$chip\.zip$" } | Select-Object -First 1
        if (-not $line) { throw 'nodejs.org sent no Node.js for this computer. A company network may be blocking it. Otherwise install Node.js 22.19 or newer, then run this again.' }
        $expected, $file = $line -split '\s+'

        Write-Host "Downloading $($file -replace '\.zip$', '') from nodejs.org into $to\.tools ..."
        Get-Download "$dist/$file" "$temp\$file" 'nodejs.org'
        if ((Get-FileHash "$temp\$file" -Algorithm SHA256).Hash -ne $expected) { throw 'The Node.js download is damaged, so it was not used. Run this again.' }

        foreach ($old in "$to\.tools\node", "$to\.tools\node.new") { if (Test-Path $old) { Remove-Item -Recurse -Force $old } }
        Expand-Zip "$temp\$file" "$to\.tools\node.new" 'nodejs.org'
        Rename-Item "$to\.tools\node.new" 'node'
        if (-not (Test-Node)) { throw 'The downloaded Node.js does not run on this computer. Security software may be blocking it: ask your IT team. Otherwise install Node.js 22.19 or newer, then run this again.' }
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
