#!/bin/bash
# @file scripts/push-sovereign-updates.sh
# @description THE SOVEREIGN GITHUB CONSOLIDATOR (SCR-958)
# Use: bash scripts/push-sovereign-updates.sh

echo "🚀 Starting Sovereign Code Consolidation to GitHub..."

# 1. Add all changes (Protocol 16 Sterilization applied)
git add .

# 2. Atomic Commit with forensic reference
git commit -m "🏛️ Sovereign Updates [SCR-948 to SCR-957]: Genesis, Constitution, and Visual Pulse."

# 3. Cloud Push
git push origin main

echo "✅ Mission Accomplished. The Fortress is synced and the Artery is secure."
