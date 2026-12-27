import { products, searouteDownloadsK } from '../data/projects';

export function GET() {
  return new Response(`# SNX Studio

> SNX Studio is a small, senior-led technology studio designing and building web apps, AI systems, IoT, cloud infrastructure, and strategic advisory. It is led by Mayur Rawte. The studio's portfolio is the software it has built and maintains in the open — every claim on the site links to a public repository, licence, or download count.

## Site
- Home: https://wearesnx.studio/
- About: https://wearesnx.studio/about
- Services: https://wearesnx.studio/services
- Work: https://wearesnx.studio/work
- Open source: https://wearesnx.studio/opensource
- Case studies and field notes: https://wearesnx.studio/blog
- Products: https://wearesnx.studio/products
- Contact: https://wearesnx.studio/contact

## Products
${products.map((p) => `- ${p.name} — ${p.summary} ${p.kind}; ${p.status}. ${p.link.startsWith('/') ? 'https://wearesnx.studio' + p.link : p.link}`).join('\n')}

## Open-source projects
- mcp-elements/ui — multi-framework UI component library for AI apps; 38 copy-paste components for React, Vue & Angular, including MCP-native primitives (tool-call cards, schema-driven forms, OAuth consent). MIT. https://github.com/mcp-elements/ui
- Teamsly — keyboard-first Microsoft Teams client with AI thread summaries, command palette, voice rooms, and an MCP server that lets Claude read and send messages. Self-hostable, AGPL-3.0. https://teamsly.app/
- Lit Pigeon — open-source, framework-agnostic drag & drop email editor built with web components; design responsive emails visually and export clean MJML / HTML. Live demo: https://lit-pigeon.wearesnx.studio/ · Details for LLMs: https://lit-pigeon.wearesnx.studio/llms.txt · Source: https://github.com/snxstudio/lit-pigeon
- capacitor-scanner — barcode and QR scanner plugin for Capacitor and Ionic (Android and iOS), tuned for long, dense warehouse and shipping labels: aiming box, multi-frame confirmation, expected-code checks, continuous scanning. MIT; npm @snxstudio/capacitor-scanner. Page: https://wearesnx.studio/opensource/capacitor-scanner · Details for LLMs: https://wearesnx.studio/opensource/capacitor-scanner/llms.txt · Source: https://github.com/snxstudio/capacitor-scanner
- fitdash — calm, animated Health Connect dashboard for Android; no account, no cloud, no internet permission. GPL-3.0. Published on Google Play by SNX Studio: https://play.google.com/store/apps/details?id=app.fitdash · Site: https://mayurrawte.is-a.dev/fitdash/ · Source: https://github.com/mayurrawte/fitdash
- promptbucket — CLI that gives AI coding agents persistent project memory (personas, instructions, team-shared memory) for Claude Code, Cursor, Cline and any MCP client. https://github.com/promptbucket/cli
- searoute-ts — computes the shortest realistic sea-route between any two coordinates on Earth, using the 2025 Eurostat maritime network with canal/strait restrictions and vessel-draft gating. MIT; ~${searouteDownloadsK},000 npm downloads per month. https://github.com/mayurrawte/searoute-ts
- github-angular-actions — GitHub Action that pre-installs Angular CLI and dependencies with configurable versions. https://github.com/mayurrawte/github-angular-actions
- SherlockQA — AI-powered GitHub Action that reviews pull requests with inline comments, bug and security checks, and QA test scenarios. MIT. https://github.com/mayurrawte/SherlockQA
`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
