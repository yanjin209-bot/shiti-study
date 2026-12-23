#!/bin/bash
set -eu
cd "$(dirname "$0")"
rm -rf build/mobile
ditto build/site build/mobile
cat shared/mobile.css >>build/mobile/main.css
bash android/package.sh
python3 ios/package.py
