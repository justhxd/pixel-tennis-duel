$ErrorActionPreference = "Stop"

Set-Location -LiteralPath $PSScriptRoot

function Test-LocalPortFree {
  param(
    [Parameter(Mandatory = $true)]
    [int]$Port
  )

  $listener = $null
  try {
    $address = [System.Net.IPAddress]::Parse("127.0.0.1")
    $listener = [System.Net.Sockets.TcpListener]::new($address, $Port)
    $listener.Start()
    return $true
  } catch {
    return $false
  } finally {
    if ($listener) {
      $listener.Stop()
    }
  }
}

$port = @(8000..8010 | Where-Object { Test-LocalPortFree -Port $_ } | Select-Object -First 1)

if (-not $port) {
  Write-Host "No free local port found between 8000 and 8010."
  exit 1
}

$pythonCandidates = @(
  @{ Name = "py"; Arguments = "-3 -m http.server $port --bind 127.0.0.1" },
  @{ Name = "python"; Arguments = "-m http.server $port --bind 127.0.0.1" },
  @{ Name = "python3"; Arguments = "-m http.server $port --bind 127.0.0.1" }
)

$pythonCommand = $null

foreach ($candidate in $pythonCandidates) {
  $command = Get-Command $candidate.Name -ErrorAction SilentlyContinue
  if ($command) {
    $pythonCommand = '"' + $command.Source + '" ' + $candidate.Arguments
    break
  }
}

if (-not $pythonCommand) {
  Write-Host "Python was not found. Install Python, then run start-game.bat again."
  exit 1
}

$url = "http://127.0.0.1:$port/"
$serverCommand = "title Tennis local server && echo Serving $url && echo Close this window to stop the server. && $pythonCommand"

Start-Process -FilePath "cmd.exe" -ArgumentList @("/k", $serverCommand) -WorkingDirectory $PSScriptRoot
Start-Sleep -Milliseconds 800
Start-Process $url

Write-Host "Started Tennis at $url"
