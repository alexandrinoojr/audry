# Phase 2: Importação do relatório - Discussion Log

> Human reference only. Downstream agents read `02-CONTEXT.md`.

**Date:** 2026-12-14
**Mode:** discuss (--text), single batch of 5 areas, owner asked for a more detailed second pass.

| # | Area | Options presented | Owner answer |
|---|---|---|---|
| 1 | Real report sample | (a) owner exports a real month to a private folder, anonymized fixture; (b) build from documented columns | Asked whether the official iFood docs would suffice → build from official docs now; real month required before phase close (D-01..D-03). Docs site is behind an anti-bot check; owner passes it in the built-in browser. |
| 2 | Processing tier | (a) Workers Paid now; (b) parse in the browser | Workers Free in dev, Paid in production; owner accepts that the full real month is proven locally only (D-04, D-05). |
| 3 | Same month, different file | (a) merge, newest wins; (b) replace month | Recommended (a) (D-06). |
| 4 | Screens | (a) dedicated "Enviar relatório" screen + history; (b) only an Início button | Dedicated screen, plus a button on Início leading to it (D-07, D-08). |
| 5 | "Meu plano" print reader | (a) in-app internal page for the team; (b) team reads in Supabase dashboard | (b), with a runbook (D-11). |

**Correction made during discussion:** Cloudflare Queues are available on Workers Free (daily limit); the real reason for Paid is the 10 ms CPU limit.

**Deferred:** in-app admin screen for prints (with MFA); Workers Paid + hosted real-import proof before production.
