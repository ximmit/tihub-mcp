# Official MCP Registry entry

`server.json` describes the remote server only (no package). The namespace `space.tihub/*` is proved by a DNS TXT record on tihub.space.

To publish a new version:

1. The Ed25519 key lives outside the repo. Its public half is in the TXT record on `tihub.space`: `v=MCPv1; k=ed25519; p=<public key base64>`.
2. `mcp-publisher login dns --domain tihub.space --private-key <hex>`, then `mcp-publisher publish` from this folder.
3. Check: `curl "https://registry.modelcontextprotocol.io/v0/servers?search=space.tihub"`.

Bump `version` here and in `server/tools.js` (SERVER_INFO) together.
