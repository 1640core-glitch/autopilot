#!/bin/bash
set -e
cd "$(dirname "$0")"
echo "Removing previous build artifacts..."
rm -rf build/ dist/
echo "Running PyInstaller..."
pyinstaller ai_rgb_to_cmyk.spec
echo ""
echo "Build complete: dist/AI RGB to CMYK Converter.app"
