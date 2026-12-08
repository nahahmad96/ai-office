# AI Office — iPhone-first prototype

This is Stage 1: a responsive virtual-office UI prototype.
It includes:
- Office floor with five tappable agents
- Agent profile and task assignment
- Dashboard with activity and task board
- Command chat in demo mode
- PWA manifest for adding to iPhone Home Screen

Important:
- This version stores tasks in browser memory only.
- It does NOT call Gemini yet.
- Do not put Gemini API keys in browser JavaScript.
- Next stage adds a Cloudflare Worker backend that keeps GEMINI_API_KEY as a secret.

## Deploy from iPhone using GitHub + Cloudflare Pages

1. Create a GitHub repository named `ai-office`.
2. Upload the contents of this folder to repository root. Use GitHub website in Safari.
3. In Cloudflare Dashboard, open Workers & Pages > Create > Pages > Connect to Git.
4. Select `ai-office` repository.
5. Framework preset: None.
6. Build command: leave blank.
7. Build output directory: `public`.
8. Deploy.
9. Open deployed URL in Safari > Share > Add to Home Screen.

If Cloudflare Pages asks for a root directory, leave it as `/`.

## Next stage
Add a Worker API endpoint `/api/chat`, store Gemini key using:
`npx wrangler secret put GEMINI_API_KEY`
Do not expose key in public files.
