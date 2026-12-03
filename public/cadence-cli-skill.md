# Cadence CLI & Agent Skill File

Use this guide when operating a Cadence workspace from an AI coding assistant, desktop agent, or CI runner.

## Quick Setup

1. Install the Cadence CLI:
   ```bash
   npm install -g @cadence-ai/cli
   ```
2. Authenticate using a scoped API token generated on `/agents`:
   ```bash
   cadence auth login --profile agent --token "$CADENCE_API_TOKEN"
   ```
3. Always pass `--json` for deterministic machine-readable output.

## Recommended Agent Workflows

- **Inspect chatbots**: `cadence chatbots list --json`
- **Check knowledge sync**: `cadence knowledge list --chatbot <id> --json`
- **Trigger auto-sync**: `cadence knowledge sync --chatbot <id> --wait --json`
- **Export leads**: `cadence leads list --chatbot <id> --json`

## Safety Rules

- Prefer `Standard` or `Read only` token profiles for exploratory agents.
- Scope tokens to specific chatbots when automating single-site workflows.
- Never log or commit `cdnc_live_*` tokens into source control.
