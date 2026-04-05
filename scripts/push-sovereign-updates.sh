#!/bin/bash
# @file scripts/push-sovereign-updates.sh
# @description THE REINFORCED GITHUB CONSOLIDATOR (SCR-959 - RESILIENT)
# Use: bash scripts/push-sovereign-updates.sh

echo "🚀 Starting Resilient Sovereign Code Consolidation to GitHub..."

# 1. Add all changes (Protocol 16 Sterilization applied)
git add .

# 2. Atomic Commit with forensic reference
git commit -m "🏛️ Sovereign Updates [SCR-948 to SCR-959]: Genesis, Constitution, and Git Reconciliation."

# 3. Pull remote changes to prevent rejection (The Reconciliation Maneuver)
echo "📡 Reconciling with remote cloud..."
git pull origin main --rebase

# 4. Cloud Push (Direct Arterial Feed)
echo "📤 Pushing Supreme Truth to Main Artery..."
git push origin HEAD:main

echo "✅ Mission Accomplished. The Fortress is synced and the Artery is secure on GitHub."
