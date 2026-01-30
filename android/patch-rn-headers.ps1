# Patch React Native graphicsConversions.h to fix std::format issue
# This script patches the problematic header in the Gradle cache

$ErrorActionPreference = "Stop"

Write-Host "Searching for graphicsConversions.h in Gradle cache..." -ForegroundColor Cyan

$gradleCachePath = "$env:USERPROFILE\.gradle\caches"
$targetFile = "graphicsConversions.h"
$searchPath = Join-Path $gradleCachePath "8.13\transforms"

$files = Get-ChildItem -Path $searchPath -Recurse -Filter $targetFile -ErrorAction SilentlyContinue | 
    Where-Object { $_.FullName -like "*react-android-*-*prefab*reactnative*include*" }

if ($files.Count -eq 0) {
    Write-Host "ERROR: Could not find graphicsConversions.h in Gradle cache" -ForegroundColor Red
    exit 1
}

Write-Host "Found $($files.Count) file(s) to patch" -ForegroundColor Green

foreach ($file in $files) {
    Write-Host "`nPatching: $($file.FullName)" -ForegroundColor Yellow
    
    $content = Get-Content $file.FullName -Raw
    
    # Check if already patched
    if ($content -match "PATCHED_BY_SCRIPT") {
        Write-Host "  Already patched, skipping..." -ForegroundColor Gray
        continue
    }
    
    # Create backup
    $backupPath = "$($file.FullName).backup"
    if (-not (Test-Path $backupPath)) {
        Copy-Item $file.FullName $backupPath -Force
        Write-Host "  Created backup: $backupPath" -ForegroundColor Gray
    }
    
    # Replace the problematic std::format line with std::ostringstream alternative
    $oldPattern = 'return std::format\("\{\}%", dimension\.value\);'
    $newCode = 'std::ostringstream oss; oss << dimension.value << "%"; return oss.str();'
    
    if ($content -match $oldPattern) {
        $content = $content -replace $oldPattern, $newCode
        
        # Add include if missing
        if ($content -notmatch "#include <sstream>") {
            $content = "#include <sstream>`n" + $content
        }
        
        Set-Content $file.FullName $content
        Write-Host "  ✓ Successfully patched" -ForegroundColor Green
    } else {
        Write-Host "  Pattern not found or already patched" -ForegroundColor Gray
    }
}
        
        # Add <sstream> include if not present
        if ($content -notmatch '#include <sstream>') {
            $content = $content -replace '(#include <string>)', "`$1`n#include <sstream>"
        }
        
        Set-Content -Path $file.FullName -Value $content -NoNewline
        Write-Host "  Successfully patched!" -ForegroundColor Green
    }
    else {
        Write-Host "  Pattern not found, file may have different format" -ForegroundColor Magenta
    }
}

Write-Host "`nPatch complete! Now clean and rebuild:" -ForegroundColor Cyan
Write-Host "  cd android" -ForegroundColor White
Write-Host "  .\gradlew clean" -ForegroundColor White
Write-Host "  cd .." -ForegroundColor White
Write-Host "  npx react-native run-android" -ForegroundColor White
