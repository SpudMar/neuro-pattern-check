#!/usr/bin/env bash
set -euo pipefail

project_id="${1:?usage: scripts/enable-ai.sh PROJECT_ID SERVICE_NAME}"
service_name="${2:?usage: scripts/enable-ai.sh PROJECT_ID SERVICE_NAME}"
service_account="neuro-pattern-check-run@${project_id}.iam.gserviceaccount.com"

# This app replaces its full environment and secret binding sets intentionally.
# The only secret bindings after this update are the dedicated Bedrock credentials below.
gcloud run services update "$service_name" \
  --project="$project_id" \
  --region=australia-southeast1 \
  --max-instances=1 \
  --concurrency=1 \
  --memory=256Mi \
  --timeout=60s \
  --service-account="$service_account" \
  --set-env-vars=AI_EXPLANATION_ENABLED=true,MAX_AI_EXPLANATIONS=100 \
  --set-secrets=AWS_ACCESS_KEY_ID=neuro-pattern-check-aws-access-key-id:latest,AWS_SECRET_ACCESS_KEY=neuro-pattern-check-aws-secret-access-key:latest \
  --quiet
