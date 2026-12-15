---
# Every tool named here is in lib/actions/registry.js, and every client in lib/docs/mcp-clients.js (the setup the docs
# cover at /docs/mcp). The counts are {{tokens}}, filled from the registry: never write one by hand.
title: "Run GuestMail AI from your AI agent"
description: "GuestMail AI's MCP server gives ChatGPT, Claude, Cursor and other AI agents {{tool_count}} tools to draft, schedule and report on email for hotels and restaurants."
slug: "agents"
lang: en
date: 2026-11-22
updated: 2026-11-22
status: published
translationOf: "agents"
faq:
  - q: "Which AI agents work with GuestMail AI?"
    a: "GuestMail AI documents the setup for {{client_count}} AI clients. ChatGPT, Claude and Grok Bot connect with your GuestMail AI sign-in, with no key to copy. Claude Code, Codex and Cursor connect with a full access API key. All of them reach the same MCP server and the same {{tool_count}} tools."
  - q: "How many tools does GuestMail AI's MCP server have?"
    a: "GuestMail AI's MCP server has {{tool_count}} tools, one for each action of the dashboard, with the same inputs, checks and errors. {{read_tool_count}} of them only read. An assistant connected with a signups only key sees a single tool, the one that adds a contact."
  - q: "Can an AI agent send a GuestMail AI campaign without asking me?"
    a: "GuestMail AI marks its {{send_tool_count}} tools that send or schedule a campaign, add someone to an automation, or turn on an automation or a hotel's automatic email as actions that can't be undone, and each one's description tells the assistant to ask you first. The server's instructions also tell it to show you the subject and the number of contacts. Whether it asks is up to the AI client you use. A campaign you let it schedule goes out at its time without asking again. An automation you let it turn on keeps sending to everyone its trigger picks until you turn it off."
  - q: "Does connecting an AI agent to GuestMail AI cost extra?"
    a: "No. The MCP server and the REST API are part of every GuestMail AI plan, from {{starter_price}} a month, with no add-on for AI. They need a paid plan to work, like sending does. What your AI client costs is between you and its provider. {{sales_note}}"
  - q: "What can an AI agent not do in GuestMail AI?"
    a: "An AI agent can't go past what your GuestMail AI account can do: the same plan limits, sender rules and pre-send checks apply, and it only reaches your account. It can't recall an email once it's sent or delete a sent campaign. With a signups only key it can add contacts and nothing else, and each key gets {{requests_per_minute}} requests a minute."
  - q: "How do I disconnect an AI agent from GuestMail AI?"
    a: "Open the API keys page of your GuestMail AI dashboard. It lists your keys and the apps you connected with your sign-in, each with when it was last used. Revoke a key or disconnect an app there and it stops working at once. An account has up to {{max_api_keys}} active keys."
  - q: "Does GuestMail AI train AI models with my guests' data?"
    a: "No. GuestMail AI does not train AI models with your content or your contacts, and it does not sell them. What your own AI assistant does with the data it reads through GuestMail AI is covered by the terms of the company that provides the assistant, so pick one whose terms you accept for guest data."
---

GuestMail AI is email marketing for hotels and restaurants that an AI agent can run. Its MCP server gives ChatGPT, Claude, Grok Bot, Claude Code, Codex and Cursor {{tool_count}} tools: the same actions as the dashboard, with the same checks and the same plan limits.

You stay in charge of what goes out. The {{send_tool_count}} tools that send or schedule a campaign, add someone to an automation, or turn on an automation or a hotel's automatic email are marked as actions that can't be undone, and they tell the assistant to ask you first.

## What an AI agent can do with GuestMail AI

Each line is a job you can hand over, with the tools the agent uses for it.

| Job | Tools |
| --- | --- |
| Write a campaign, preview it and send you a test | `create_campaign`, `update_campaign`, `preview_campaign`, `send_test_email` |
| Schedule it, or cancel the schedule | `schedule_campaign`, `unschedule_campaign` |
| Draft a campaign from your Google reviews | `get_reputation`, `create_review_campaign` |
| Start from a template for hotels and restaurants | `list_templates`, `create_campaign_from_template` |
| Import guests, up to 1,000 a call, with the checks of the CSV import | `import_contacts`, `get_import`, `list_left_out` |
| Build segments from stays, booking channel, opens and clicks | `count_segment`, `create_segment`, `update_segment` |
| Build automations that send on their own: a welcome series, a guide, a course | `create_automation`, `update_automation`, `turn_on_automation` |
| Set up and turn on a hotel's automatic emails | `list_hotel_automations`, `update_hotel_automation` |
| Read results | `get_overview`, `get_campaign_report`, `list_campaign_recipients`, `get_summary` |
| Look after the account: sending domains, team, plan and usage | `list_domains`, `list_team_members`, `get_billing` |

That table is a part of the list. The [MCP setup](/docs/mcp) page shows all {{tool_count}} tools, and {{read_tool_count}} of them only read.

## Which AI clients connect to GuestMail AI

| Client | How it connects |
| --- | --- |
| ChatGPT | Your GuestMail AI sign-in |
| Claude, on claude.ai, Claude Desktop and the mobile apps | Your GuestMail AI sign-in |
| Grok Bot | Your GuestMail AI sign-in |
| Claude Code | A full access API key |
| Codex | A full access API key |
| Cursor | A full access API key |

OpenAI decides which ChatGPT plans can add a custom MCP server and make changes through it. The setup page has what applies today.

## Connect an AI agent to GuestMail AI

1. Add GuestMail AI's MCP server to your assistant. Its address is `{{mcp_url}}`.
2. Sign in to GuestMail AI and click Allow, for ChatGPT, Claude and Grok Bot. For Claude Code, Codex and Cursor, paste a full access key from the API keys page of your dashboard instead.

The [MCP setup](/docs/mcp) has the exact steps and the configuration for each client. An AI agent needs a paid plan, like sending does. {{sales_note}}

## What each kind of GuestMail AI access can do

| Access | What it can do | Where it belongs |
| --- | --- | --- |
| Full access key | Every tool and every API endpoint, including creating and revoking keys | A server, or your AI assistant's settings |
| Signups only key | Only {{signup_tools}} | Your website's code, for a signup form of your own |
| Connected app | The same as a full access key, in your account only, until you disconnect it | ChatGPT, Claude and Grok Bot |

A key is shown once, and GuestMail AI only keeps its hash. An account has up to {{max_api_keys}} active keys, and each one gets {{requests_per_minute}} requests a minute across the API and the MCP server. Revoking a key or disconnecting an app stops it at once.

## What GuestMail AI asks an AI agent to confirm

Sending can't be undone, so {{send_tools}} are marked as destructive, and each one's description tells the assistant to ask you before it runs. The server's instructions also tell it to show you the subject and how many contacts it goes to. Whether the assistant asks is up to the AI client you use.

`send_test_email` goes to your saved test addresses, or to the account's owner when there are none, unless it names other addresses. GuestMail AI doesn't choose, run or supervise your assistant: what it does is done in your name, as [how GuestMail AI uses AI](/ai) explains.

## Requests an AI agent can run in GuestMail AI

1. "Draft a campaign with our three best Google reviews and send me a test." It uses `get_reputation`, `create_review_campaign` and `send_test_email`.
2. "Import the guests in this export from last month and tell me who was left out and why." It uses `import_contacts`, `get_import` and `list_left_out`, with the rows the assistant can read.
3. "How many guests stayed in the last 90 days and booked direct? Save them as a segment." It uses `count_segment` and `create_segment`.
4. "Schedule the spring offer for Sunday at 10:00, to that segment only." It uses `update_campaign` and `schedule_campaign`, and asks you to confirm.
5. "Set up the after-stay email and show it to me before you turn it on." For a hotel, it uses `update_hotel_automation` and `preview_campaign`.
6. "How did the last campaign do compared with the ones before?" It uses `list_campaigns` and `get_campaign_report`.
7. "Start a pre-arrival upgrade email from a template." It uses `list_templates` and `create_campaign_from_template`.
8. "How many emails do I have left this month?" It uses `get_billing`.
