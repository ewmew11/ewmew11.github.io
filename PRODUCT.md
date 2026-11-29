# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Primary: hiring managers and recruiters screening Mew for a full-stack role. They skim for about 30 seconds and need proof of seniority, range and a clear way to get in touch. Secondary: engineers who open the repos and run them.

## Product Purpose
A personal portfolio for Mew (GitHub: ewmew11), a full-stack engineer with 7 years of experience, mostly in TypeScript. It shows open-source projects that each run with one command, have tests and run CI on every push, alongside a summary of private professional work. It succeeds when a visitor leaves convinced Mew ships careful, verifiable work, then emails or opens a repo.

## Positioning
Every project on the page can be run, read and tested: real command output, CI badges and honest labels (mock data is called mock data). There are no screenshots-only claims and no invented metrics.

## Operating Context
Visitors arrive from a CV, LinkedIn or a GitHub profile, on desktop or on a phone. The page leads with stack and skills, at the user's request (2026-11-29): a pinned profile card per skill (backend, frontend, databases, payments, integrations, realtime, AI tooling, DevOps and CI, Python), each naming where it is used at work and which projects prove it. Work experience follows, then the projects. paystream (Rust/Kafka payments) and shipkit-mcp (MCP server) also get deep dives.

## Capabilities and Constraints
- Static HTML, CSS and a small amount of JS on GitHub Pages. No framework, cookies or tracking. Fonts are self-hosted.
- `scripts/build.sh` produces content-hashed asset URLs. `bun test` checks site integrity before deploy.
- Features to keep: the ⌘K jump palette, the paystream terminal replay, the event-flow animation, the MCP request/response exchange and the copy buttons.
- Scroll motion stays compositor-only (transforms and opacity on non-inheriting @property variables) and must hold 60 fps.

## Brand Commitments
- Name "Mew", handle ewmew11, and the cat-ear "M" logo.
- Layout and motion follow fastwork.com/selling, at the user's request (2026-11-29): a floating glass pill nav, an orbit hero, section cards that settle in and lift away on scroll, sticky notes, a dark zig-zag, pill buttons, hand-drawn underlines and gradient keywords.
- Clean shadcn-style surfaces (the user asked for that look without a framework): Geist, white cards on a warm off-white page, 1px ring borders, soft shadows. Rosewood red stays the one accent.
- Voice: plain, specific and factual. No marketing fluff and no emoji.

## Evidence on Hand
Real demo output from paystream (`scripts/demo.sh`), real MCP exchanges, CI badges and test counts from each repo. There are no testimonials, client logos or usage numbers, and none should be invented.

## Product Principles
1. Proof over claims: every statement links to something a visitor can run or read.
2. Scannable in 30 seconds for a recruiter, deep enough for an engineer.
3. Honest labels: mock data, fixtures and measurement conditions are stated.
4. Small and finished beats big and sprawling.

## Accessibility & Inclusion
Meet WCAG 2.2 AA: contrast, keyboard access including the ⌘K palette, and support for reduced motion.
