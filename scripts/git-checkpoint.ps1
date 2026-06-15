param(
  [Parameter(Mandatory = $true)]
  [string]$Message,

  [switch]$Push
)

$ErrorActionPreference = "Stop"

$repoRoot = git rev-parse --show-toplevel
Set-Location $repoRoot

$status = git status --porcelain
if (-not $status) {
  Write-Host "No changes to commit."
  exit 0
}

Write-Host "Staging changes..."
git add -A

git diff --cached --quiet
if ($LASTEXITCODE -eq 0) {
  Write-Host "No staged changes to commit."
  exit 0
}

Write-Host "Creating checkpoint commit..."
git commit -m $Message

if ($Push) {
  $branch = git branch --show-current
  Write-Host "Pushing $branch to origin..."
  git push -u origin $branch
}
