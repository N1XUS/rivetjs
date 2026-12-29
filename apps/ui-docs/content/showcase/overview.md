---
title: Showcase
description: "Whole screens built from @rivetjs/ui: a shop, dashboards, mail, chat, a voice assistant, a trip and a home on a phone, a board, settings and a music player."
template: guide
status: experimental
related: [components/overview, start/introduction]
---

Each showcase is a complete, interactive screen made only from `@rivetjs/ui` components, `@rivetjs/kit` icons and a few Tailwind classes (layout, spacing, headings); colours come from the theme tokens. Every one renders on the server, resumes without re-rendering, works at phone width and follows the light and dark theme. Open the code tab to copy a screen into your app.

:::note
Rivet-authored screens with invented content (shops, people, numbers). Product photos in the storefront are AI-generated sample images.
:::

## Commerce

- [Storefront](/showcase/storefront/): product grid with filters and sorting, a product page with gallery, sizes and reviews, a cart drawer, a bag pill that morphs into the order summary, and checkout (in the browser, and on the server with the live forms API).
- [Shop](/showcase/shop/): one order from the first look to the door. A price range over the products, a bag with a delivery day and a promo code, and a parcel to follow.
- [Pricing](/showcase/pricing/): monthly / yearly billing, a seat stepper that updates every plan's total, a comparison table and an FAQ accordion.

## Analytics

- [Dashboard](/showcase/dashboard/): KPIs with sparklines and trend chips, a revenue area chart against the previous period, a channel donut, and an orders grid with status filter, search and sorting.
- [Finance](/showcase/finance/): a bank on a phone. Send, exchange and split money, plan the month, fill pots of savings and buy from a live market, all from one balance.

## Communication

- [Mail](/showcase/mail/): a sidebar of folders that collapses to an icon rail, a searchable message list with selection and an unread filter, a reading pane with a toolbar (star / archive / trash), toasts, and a compose dialog with validation.
- [AI chat](/showcase/chat/): an assistant thread with history, copy and feedback actions, suggestions, a pending state and a composer that sends on Enter.
- [Voice assistant](/showcase/voice/): a composer that waves over into a call with an orb, a plan that waits for approval, and a recording with its transcript.

## On a phone

- [Home](/showcase/home/): a plan of a flat lit by its own lamps. Walk into a room, dim, warm, pull the blind, or press one scene for all of it.
- [Trip on a phone](/showcase/mobile/): a plan that slides over a photo, photos chosen with one stroke, a chat with answers and reactions, and one live pill for all of them.

## Productivity

- [Kanban](/showcase/kanban/): task cards dragged (mouse or touch) or moved with the keyboard between columns, per-column composers and a done progress bar.

## Media

- [Music](/showcase/music/): a library sidebar, a scrolling album row, an interactive track list with likes and a player bar with play / pause, skip, shuffle, repeat, seek and volume.

## Account

- [Settings](/showcase/settings/): profile form with validation, notification switches, theme cards, two-step sign-in and a destructive confirmation, in tabs.
- [Sign in](/showcase/auth/): sign in and sign up with a password strength meter, a reset-link flow and a one-time code step.
