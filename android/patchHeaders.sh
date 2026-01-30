#!/bin/bash
# Post-build script to patch React Native 0.82.1 headers for NDK 26.1 compatibility
# This script runs after gradle generates the build directories

echo "Patching React Native headers for NDK 26.1 compatibility..."

# Find the graphicsConversions.h file in the gradle cache
GRAPHICS_FILE=$(find ~/.gradle/caches -name "graphicsConversions.h" -type f 2>/dev/null | head -1)

if [ -z "$GRAPHICS_FILE" ]; then
  echo "Warning: Could not find graphicsConversions.h to patch"
  exit 0
fi

echo "Found graphicsConversions.h at: $GRAPHICS_FILE"

# Check if already patched
if grep -q "PATCHED_FOR_NDK26" "$GRAPHICS_FILE"; then
  echo "File already patched, skipping..."
  exit 0
fi

# Create a backup
cp "$GRAPHICS_FILE" "$GRAPHICS_FILE.backup"

# Patch the file: replace std::format with folly::format
sed -i 's/return std::format/return folly::to<std::string>(folly::format/g' "$GRAPHICS_FILE"

# Also add the folly include if not present
if ! grep -q "#include <folly/Format.h>" "$GRAPHICS_FILE"; then
  # Find the line with #include and add our include after it
  sed -i '/#include/a #include <folly\/Format.h>' "$GRAPHICS_FILE"
fi

# Mark as patched
sed -i '1i // PATCHED_FOR_NDK26' "$GRAPHICS_FILE"

echo "Successfully patched graphicsConversions.h"
