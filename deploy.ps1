[CmdletBinding()]
param(
  [string]$ProjectId = "gen-lang-client-0973854052",
  [string]$Region = "us-central1",
  [string]$Repository = "zerolabz",
  [string]$ImageName = "quantum-nexus",
  [string]$ServiceName = "zerolabz-quantum-nexus",
  [string]$Tag = "latest",
  [int]$Port = 8080,
  [switch]$SkipFrontendBuild
)

$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

$RegistryHost = "$Region-docker.pkg.dev"
$ImageUri = "$RegistryHost/$ProjectId/$Repository/${ImageName}:$Tag"
$LatestUri = "$RegistryHost/$ProjectId/$Repository/${ImageName}:latest"

function Assert-LastExitCode {
  param([string]$StepName)
  if ($LASTEXITCODE -ne 0) {
    throw "$StepName failed with exit code $LASTEXITCODE."
  }
}

Write-Host "`n=== [1/5] Frontend Build (npm run build) ===" -ForegroundColor Cyan
if (-not $SkipFrontendBuild) {
  npm run build
  Assert-LastExitCode "npm run build"
} else {
  Write-Host "Skipping local frontend build (-SkipFrontendBuild)." -ForegroundColor Yellow
}

Write-Host "`n=== [2/5] Container Build (podman build) ===" -ForegroundColor Cyan
podman build -t $ImageUri -t $LatestUri -f Containerfile .
Assert-LastExitCode "podman build"

Write-Host "`n=== [3/5] Artifact Registry Auth (podman login) ===" -ForegroundColor Cyan
$AccessToken = "$(gcloud auth print-access-token --project=$ProjectId)".Trim()
Assert-LastExitCode "gcloud auth print-access-token"
$AccessToken | podman login -u oauth2accesstoken --password-stdin "https://$RegistryHost"
Assert-LastExitCode "podman login"

Write-Host "`n=== [4/5] Push Image (podman push) ===" -ForegroundColor Cyan
podman push $ImageUri
Assert-LastExitCode "podman push ($ImageUri)"
if ($Tag -ne "latest") {
  podman push $LatestUri
  Assert-LastExitCode "podman push ($LatestUri)"
}

Write-Host "`n=== [5/5] Deploy to Cloud Run ($ServiceName) ===" -ForegroundColor Cyan
gcloud run deploy $ServiceName `
  --image $ImageUri `
  --project $ProjectId `
  --region $Region `
  --platform managed `
  --port $Port `
  --allow-unauthenticated `
  --set-secrets="GEMINI_API_KEY=gemini-api-key:latest,NEXUS_GATEWAY_TOKEN=nexus-gateway-token:latest"
Assert-LastExitCode "gcloud run deploy"

$ServiceUrl = "$(gcloud run services describe $ServiceName --project=$ProjectId --region=$Region --format='value(status.url)')".Trim()
Write-Host "`n=== Health Check ($ServiceUrl/api/health) ===" -ForegroundColor Cyan
$Health = Invoke-RestMethod -Uri "$ServiceUrl/api/health" -Method Get
Write-Host "Status: $($Health.status) | Sentinel Active: $($Health.sentinelActive) | URL: $ServiceUrl" -ForegroundColor Green