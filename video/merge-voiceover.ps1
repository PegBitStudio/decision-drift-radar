param(
  [string]$VideoPath = "$PSScriptRoot\decision-drift-radar-demo.mp4",
  [string]$AudioPath = "$PSScriptRoot\voiceover.mp3",
  [string]$OutputPath = "$PSScriptRoot\decision-drift-radar-youtube-final.mp4"
)

if (-not (Test-Path $VideoPath)) {
  Write-Error "Video file not found: $VideoPath"
  exit 1
}
if (-not (Test-Path $AudioPath)) {
  Write-Error "Audio file not found: $AudioPath. Place your ElevenLabs MP3 at video\voiceover.mp3 or pass -AudioPath."
  exit 1
}

ffmpeg -y -i $VideoPath -i $AudioPath -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 192k -movflags +faststart $OutputPath
if ($LASTEXITCODE -eq 0) {
  Write-Host "Merged final YouTube-ready video: $OutputPath" -ForegroundColor Green
}
