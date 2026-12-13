#!/usr/bin/env bash
# Deploy the TiHub MCP server to mcp.tihub.space. Safe to re-run.
#   infra/deploy.sh          test, package, upload, update the stack
# eu-west-1, AWS profile from AWS_PROFILE (default ximmit). Certificate and the Cloudflare records are made once (see README).
set -euo pipefail
cd "$(dirname "$0")/.."
ROOT="$PWD"
export AWS_PROFILE="${AWS_PROFILE:-ximmit}" AWS_REGION=eu-west-1
# The AWS account to deploy to is kept out of the repo: set TIHUB_AWS_ACCOUNT, or put it in infra/.account (git-ignored).
ACCOUNT="${TIHUB_AWS_ACCOUNT:-$(cat "$ROOT/infra/.account" 2>/dev/null || true)}"
[ -n "$ACCOUNT" ] || { echo "set TIHUB_AWS_ACCOUNT or write the account id to infra/.account" >&2; exit 1; }
[ "$(aws sts get-caller-identity --query Account --output text)" = "$ACCOUNT" ] || { echo "wrong AWS account" >&2; exit 1; }
BUCKET="tihub-mcp-artifacts-$ACCOUNT"
CERT_ARN="${CERT_ARN:-$(aws acm list-certificates --query "CertificateSummaryList[?DomainName=='mcp.tihub.space'].CertificateArn" --output text)}"
[ -n "$CERT_ARN" ] || { echo "no ACM certificate for mcp.tihub.space" >&2; exit 1; }

npm test
aws s3api head-bucket --bucket "$BUCKET" 2>/dev/null || {
  aws s3api create-bucket --bucket "$BUCKET" --create-bucket-configuration LocationConstraint=eu-west-1 >/dev/null
  aws s3api put-public-access-block --bucket "$BUCKET" --public-access-block-configuration BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true
}
BUILD="$(mktemp -d)"; trap 'rm -rf "$BUILD"' EXIT
cp -R engine server package.json package-lock.json "$BUILD/"
(cd "$BUILD" && npm ci --omit=dev --silent && rm -f server/dev.js && zip -qr code.zip engine server node_modules package.json)
SHA=$(shasum -a 256 "$BUILD/code.zip" | cut -c1-12)
KEY="code/tihub-mcp-$SHA.zip"
aws s3 cp "$BUILD/code.zip" "s3://$BUCKET/$KEY" --quiet
aws cloudformation deploy --stack-name tihub-mcp --template-file infra/stack.yml --capabilities CAPABILITY_IAM \
  --parameter-overrides CodeBucket="$BUCKET" CodeKey="$KEY" CertificateArn="$CERT_ARN" --tags project=tihub-mcp --no-fail-on-empty-changeset
aws cloudformation describe-stacks --stack-name tihub-mcp --query 'Stacks[0].Outputs' --output table
echo "code: s3://$BUCKET/$KEY"
