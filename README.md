<img src="assets/banner.svg" alt="Jeremy Whiteford. I lead engineering teams, and I build the systems that let AI do the routine work." width="100%" />

I build stuff as my occupation and for fun, mostly in private repositories. Most recently I was VP of Digital Experience. I directed teams, and my days went to reviewing and merging their work more than writing it. Part time, I run Flagstaff Websites, a tech business for people in my county. I meet each client in person, and many are my friends and neighbors. The platform below hosts their websites and applications.

## Flagstaff Websites platform

<img src="assets/platform.svg" alt="Jeremy and coding agents open pull requests in one monorepo. CI gates check every pull request. Each of the 8 client sites deploys to its own Cloudflare Worker, D1 database and R2 bucket, each with its own MCP server." width="100%" />

- **5,081 commits since December 30, 2025.** About 3,300 are mine. Agents build to my instructions and wrote most of the rest, through the same pull requests and CI gates.
- **I stay in the loop where it matters.** I review big changes, and every accessibility, design or UX change, on my own machine. I test each release on staging and cut every production release by hand.
- **8 client sites on one stack.** Next.js, Payload CMS 3 and Cloudflare Workers. Each client has its own Worker, D1 database and R2 bucket, and takes all three with them if they leave.
- **AI for the clients too.** Each site has an MCP server with 17 tools, so a client can draft, publish and check stats from Claude, ChatGPT or Grok. A monthly spend cap limits each site's AI cost.

The repo is private because it holds client work.

## A harness for AI work, with checks

Code decides what a model may do, and the model does the judgment work. My private workbench runs overnight and stages its work as cards I clear in the morning.

- **Reviews.** It drafts a review of each pull request waiting on me, in a throwaway worktree, against that repo's review rules. I keep, reword or drop each finding, and nothing posts until I click Post. It records every call I make, so I can see whether the reviews get better.
- **Fixes.** It triages alerts, lets a model write a fix, then runs the repo's own checks as the gate. Passing work becomes a draft pull request. Failing work opens nothing.
- **Trust levels.** Each repo and task has a level: observe, draft or post for comments, and observe, prepare or merge for code. The harness checks the level in two places, so one missed check can't let a model write where it shouldn't.
- **Size.** 751 commits since July 10, 2026: about 45,000 lines of TypeScript and 220 test files.

## Activity, last 12 months

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/jeremywhiteford/jeremywhiteford/output/contributions-dark.svg" />
  <img src="https://raw.githubusercontent.com/jeremywhiteford/jeremywhiteford/output/contributions-light.svg" alt="Combined contribution graph for the last 12 months, across all my accounts" />
</picture>

## Open source

- [herdr-remote](https://github.com/dcolinmorgan/herdr-remote/pulls?q=is%3Apr+author%3Ajeremywhiteford+is%3Amerged): 20 merged pull requests to the Mac app, web app, installer and CI.
- [webstudio-community](https://github.com/webstudio-is/webstudio-community/pulls?q=is%3Apr+author%3AFlagstaff-Builds+is%3Amerged): 11 merged documentation pull requests.
- [DecapCMS-Webstudio](https://github.com/jeremywhiteford/DecapCMS-Webstudio): connects Decap CMS to Webstudio sites.

<img src="https://skillicons.dev/icons?i=ts,nextjs,react,tailwind,nodejs,python,docker,cloudflare,bash,neovim&perline=10" alt="TypeScript, Next.js, React, Tailwind CSS, Node.js, Python, Docker, Cloudflare, Bash, Neovim" />
