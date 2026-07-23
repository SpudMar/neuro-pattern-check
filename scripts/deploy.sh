#!/usr/bin/env bash
set -euo pipefail

project_id="${1:?usage: scripts/deploy.sh PROJECT_ID SERVICE_NAME}"
service_name="${2:?usage: scripts/deploy.sh PROJECT_ID SERVICE_NAME}"
repository_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd -P)"
service_account="neuro-pattern-check-run@${project_id}.iam.gserviceaccount.com"

# Replace prior environment and secret bindings so a re-deploy is a deterministic AI-off reset.
gcloud run deploy "$service_name" \
  --project="$project_id" \
  --region=australia-southeast1 \
  --source="$repository_root" \
  --ignore-file="$repository_root/.gcloudignore" \
  --allow-unauthenticated \
  --min-instances=0 \
  --max-instances=1 \
  --concurrency=1 \
  --memory=256Mi \
  --timeout=60s \
  --service-account="$service_account" \
  --set-env-vars=AI_EXPLANATION_ENABLED=false,MAX_AI_EXPLANATIONS=100 \
  --clear-secrets \
  --quiet
