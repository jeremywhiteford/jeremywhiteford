Hi, I'm Jeremy. I build stuff as my occupation and for fun, mostly in private repositories. I've built a small platform that hosts websites and applications for clients that are my friends and neighbors.

## "The Platform" is Flagstaff-

One monorepo runs every client site: Next.js (App Router) and Payload CMS 3 on Cloudflare Workers. Each client gets its own Worker, D1 database and R2 bucket. No two clients share a database, and a client who leaves takes their Worker, database and media with them.

- 8 client sites, plus an admin dashboard and a starter template.
- 5,079 commits since the first one on December 30, 2025. About 3,300 are mine. Coding agents and dependency bots wrote most of the rest, through the same pull requests and checks.
- Issue and pull request numbers past 2,745.

The repo is private because it holds client work.

## AI in the client sites

- Each site has its own MCP server. A client connects Claude, ChatGPT or Grok through OAuth 2.1, then drafts, edits and publishes pages, uploads media and reads site stats from the chat. The server has 17 tools.
- Each site has a monthly AI spend cap. I can change one site's cap from the admin dashboard without a deploy.

## How I work with agents

One `AGENTS.md` file gives the same rules to Claude Code, Codex, Cursor and CodeRabbit. Agents open pull requests, and CI gates each one: build and tests, repo invariant checks, a migration smoke test, a secret scan and a dependency audit. An AI review runs on each pull request. A Sentry alert becomes a GitHub issue, and an agent takes the issue and opens a fix.

## Contributions, last 12 months

- Flagstaff-Builds (my business account): 5,236
- null1979 (this account): 1,602

## Public code

- [DecapCMS-Webstudio](https://github.com/null1979/DecapCMS-Webstudio): Decap CMS output, with instructions to link it into Webstudio.

## Minor Opensource contributions
- *list them here

<p>
  <img src="https://skillicons.dev/icons?i=ts,nextjs,react,tailwind,nodejs,python,docker,cloudflare,bash,neovim&perline=10" alt="TypeScript, Next.js, React, Tailwind CSS, Node.js, Python, Docker, Cloudflare, Bash, Neovim" />
</p>
