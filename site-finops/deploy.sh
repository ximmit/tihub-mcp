#!/usr/bin/env bash
# Build and publish https://finops.tihub.space (S3 website bucket named like the host, behind Cloudflare, like security./ai.tihub.space).
set -euo pipefail
cd "$(dirname "$0")"
ROOT="$(cd .. && pwd)"
export AWS_PROFILE="${AWS_PROFILE:-ximmit}" AWS_REGION=eu-west-1
B=finops.tihub.space
# The AWS account to deploy to is kept out of the repo: set TIHUB_AWS_ACCOUNT, or put it in infra/.account (git-ignored).
ACCOUNT="${TIHUB_AWS_ACCOUNT:-$(cat "$ROOT/infra/.account" 2>/dev/null || true)}"
[ -n "$ACCOUNT" ] || { echo "set TIHUB_AWS_ACCOUNT or write the account id to infra/.account" >&2; exit 1; }
[ "$(aws sts get-caller-identity --query Account --output text)" = "$ACCOUNT" ] || { echo "wrong AWS account" >&2; exit 1; }
python3 build.py
if ! aws s3api head-bucket --bucket "$B" 2>/dev/null; then
  aws s3api create-bucket --bucket "$B" --create-bucket-configuration LocationConstraint=eu-west-1 >/dev/null
  aws s3api put-public-access-block --bucket "$B" --public-access-block-configuration BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=false,RestrictPublicBuckets=false
  aws s3api put-bucket-website --bucket "$B" --website-configuration '{"IndexDocument":{"Suffix":"index.html"},"ErrorDocument":{"Key":"404.html"}}'
  aws s3api put-bucket-policy --bucket "$B" --policy "{\"Version\":\"2012-10-17\",\"Statement\":[{\"Sid\":\"PublicRead\",\"Effect\":\"Allow\",\"Principal\":\"*\",\"Action\":\"s3:GetObject\",\"Resource\":\"arn:aws:s3:::$B/*\"}]}"
  aws s3api put-bucket-tagging --bucket "$B" --tagging 'TagSet=[{Key=project,Value=tihub-finops}]'
fi
sync() { aws s3 sync dist "s3://$B" --no-progress --delete --exclude '*' --include "$1" --cache-control "$2" --content-type "$3"; }
sync '*.html' 'public, max-age=300' 'text/html; charset=utf-8'
sync '*.css'  'public, max-age=300' 'text/css; charset=utf-8'
sync '*.js'   'public, max-age=300' 'text/javascript; charset=utf-8'
sync '*.svg'  'public, max-age=86400' 'image/svg+xml'
sync '*.txt'  'public, max-age=3600' 'text/plain; charset=utf-8'
sync '*.xml'  'public, max-age=3600' 'application/xml; charset=utf-8'
echo "s3 objects: $(aws s3 ls "s3://$B" --recursive | wc -l | tr -d ' ') · dist files: $(find dist -type f | wc -l | tr -d ' ')"
