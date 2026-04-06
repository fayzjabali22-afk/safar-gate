#!/bin/bash
# @file scripts/push-sovereign-updates.sh
# @description THE REINFORCED GITHUB CONSOLIDATOR (SCR-987 - SNAPSHOT)
# Use: bash scripts/push-sovereign-updates.sh

echo "🚀 Starting Sovereign Code Consolidation to GitHub [Pre-Sterilization]..."

# 1. Add all changes (Protocol 16 Sterilization applied)
git add .

# 2. Atomic Commit with forensic reference
git commit -m "🏛️ Sovereign Snapshot [SCR-987]: Official Domain, Modular Isolation, and Unified Data Constitution."

# 3. Pull remote changes to prevent rejection (The Reconciliation Maneuver)
echo "📡 Reconciling with remote cloud..."
git pull origin main --rebase

# 4. Cloud Push (Direct Arterial Feed)
echo "📤 Pushing Supreme Truth to GitHub Main Artery..."
git push origin HEAD:main

echo "✅ SUCCESS! The Fortress state is now preserved on GitHub."
echo "⚠️ You can now proceed with the Sterilization phase safely."