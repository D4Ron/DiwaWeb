# Diwa Industries — website rework

A rebuild of [diwaindustries.tg](https://diwaindustries.tg), replacing the
WordPress + Divi 4.27 site with Next.js. The logo and the Urbanist typeface are
unchanged. The design is the one the client approved in December 2026: electric
blue, sky and lilac, with 3D cylinders and line drawings.

Rework plan and design rationale:
<https://claude.ai/code/artifact/7ceef4ed-68d9-4181-924a-c9f2319d5eca>

## Stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 16.3 (App Router), React 19, TypeScript |
| Styling | Tailwind CSS v4, tokens in `web/src/app/globals.css`, the look in `web/src/app/site.css` |
| Motion | CSS transitions, `src/components/Motion.tsx` |
| 3D | three.js, loaded only when a scene is near the screen |
| Languages | `next-intl` — **French default at `/`**, English at `/en`|
| Runtime | Node 24 Alpine, `output: "standalone"` |

## Running it

### Docker (production build)

```bash
docker compose up web --build
```

Serves on <http://localhost:3000>. If that port is taken — on Windows,
Hyper-V reserves blocks of ports and 3000 often falls inside one — override it:

```bash
WEB_PORT=8099 docker compose up web --build
```

### Docker (hot reload)

```bash
docker compose --profile dev up
```

Serves on <http://localhost:3001> with the source bind-mounted.

### Without Docker

```bash
cd web && npm install && npm run dev
```

## Locales

French is the default and is served unprefixed at `/`; English lives at `/en`.

This mirrors the live site, which serves `fr-FR` at the root and publishes
`<link rel="alternate" hreflang="x-default" href="https://diwaindustries.tg/">`.
Keeping the arrangement preserves the existing search rankings for both
locales.

`next-intl` also negotiates from the browser's `Accept-Language` header, so a
visitor with an English browser hitting `/` is redirected to `/en`. The old
WordPress site did not do this. To turn it off, set `localeDetection: false`
in `web/src/i18n/routing.ts`.

Copy lives in `web/messages/{fr,en}.json`, lifted verbatim from the live site.

## Layout

```
assets/original/     35 media files pulled from the live WordPress library,
                     kept as an unmodified provenance archive
web/                 the Next.js application
  messages/          FR and EN copy
  public/images/     working images, renamed and grouped by role
  src/i18n/          locale routing, navigation helpers, request config
  src/components/    Header, Footer, LocaleSwitch, Motion primitives
  src/app/[locale]/  layout and pages
  src/components/three/  3D cylinder model and scenes
docker-compose.yml   production and dev services
```

## Design

| Token | Value | Role |
| --- | --- | --- |
| `indigo` | `#1D3DF5` | Electric blue: buttons, links, wave bands |
| `indigo-light` | `#7CC7FF` | Sky: accents on dark ground |
| `works-green` | `#4A3FC4` | Violet: ticks, sustainability |
| `navy` | `#0A1240` | Process band, footer |
| `mint` | `#EFF6FF` | Alternating ground |

Token names predate the palette and were kept so components did not change.

### 3D and drawings

- `src/components/three/cylinder.ts` builds the cylinder in code from five
  sizes; there are no model files. Scenes: `hero`, `anatomy` (exploded view,
  driven by the scroll) and `range`.
- `Scene3D` downloads three.js only when the scene is near the screen, pauses
  off-screen, and draws one still frame under reduced motion. Its children (a
  line drawing) show until the first frame, and stay if WebGL is missing.
- Line drawings are SVG, in `src/components/Drawings.tsx`.
- Part names follow the ISO 14245 / 15995 vocabulary (*robinet de bouteille de
  GPL*, *LPG cylinder valve*). They live in `home.anatomy` in the message files.

## Motion

Three tempos, and every animated element belongs to exactly one:

| Tempo | Timing | Used for |
| --- | --- | --- |
| Entrance | 1250ms, 18px travel, expo-out, staggered 140ms | Hero cascade, section reveals, card grids. Runs once. |
| Response | 250–450ms | Hover lifts, focus rings, buttons |
| Ambient | 11s / 14s waves, 18s requalification loop | Separators, loop drawing |

The entrance curve is `cubic-bezier(0.16, 1, 0.3, 1)`. An earlier pass ran at
700ms over 32px, which read as a snap; expo-out over a longer distance in time
lands softly instead of arriving.

### Separators

`src/components/Wave.tsx`. Two stacked paths per edge — a translucent back
layer on a 14s period and a solid front layer on 11s — so the two never
resynchronise and the shape never visibly repeats.

### Two rules the system enforces

- **Nothing ships hidden.** Scroll reveals are CSS transitions gated on
  `html.js`, a class an inline script sets before first paint. Without
  JavaScript the rules never apply and every section renders at full opacity.
  A JS library setting `opacity: 0` inline was tried first and rejected for
  exactly this reason. Verify with:
  `curl -s localhost:3000/ | grep -c 'style="opacity:0'`, which should print 0.
- **`prefers-reduced-motion` is honoured** in `globals.css` at the rule level,
  including an override that forces revealed content visible, so no component
  can opt out by accident.

## Bons Plans

`/bons-plans` reads its posters, text cards and layout from the group's
**Bon Plan API**. One setting, `BONPLAN_URL`: the connection link from the Bon
Plan admin (Sites → Diwa → Connexion du site). Unset, or with the API down, the
page shows its local posters.

It is read on the server and refreshed every 60 s, so the variable can be set on
a running container without a rebuild. For immediate updates, set the site's
webhook in the admin to `https://<site>/api/bonplan/revalidate` and put its
secret in `BONPLAN_WEBHOOK_SECRET`.

## Email delivery

Both forms post to route handlers under `web/src/app/api/`. Delivery goes
through `web/src/lib/mailer.ts`, which picks a provider from whichever
credentials the deployment has:

| Provider | Selected when | Notes |
| --- | --- | --- |
| **Microsoft Graph** | `AZURE_TENANT_ID` + `AZURE_CLIENT_ID` | Preferred — the org runs Entra ID |
| Resend | `RESEND_API_KEY` | For deployments outside the tenant |
| Console | neither | Logs, returns `delivered: false` |

No secret is read from the repo, and none should be handed to anyone who
is not operating the deployment. Values live only in the hosting platform.

### Microsoft Graph (recommended)

Because the deploying organisation already runs **Microsoft Entra ID**, mail
should leave from a mailbox in its own tenant. That removes the third party,
removes the domain-verification step, and — with a federated credential —
removes the stored secret entirely.

1. **Register an application** in Entra ID.
2. Grant the **`Mail.Send` *application* permission** for Microsoft Graph and
   give it admin consent.
3. **Scope it to one mailbox.** See the warning below — do not skip this.
4. Prefer a **federated credential** over a client secret:
   - On Vercel, enable OIDC for the project and add a federated credential in
     Entra trusting Vercel's issuer. `VERCEL_OIDC_TOKEN` is then supplied at
     runtime and exchanged for a Graph token — nothing secret is stored.
   - On Azure compute (Container Apps, App Service), use a **managed
     identity** instead.
   - `AZURE_CLIENT_SECRET` remains supported as a fallback where neither is
     available. It is the weakest of the three.
5. Set `GRAPH_SENDER` to the sending mailbox and `CONTACT_TO` / `CAREERS_TO`
   to the recipients.

> **`Mail.Send` as an application permission is tenant-wide by default.**
> Granted and left unscoped, the app can send email *as any mailbox in the
> organisation* — not just the one you intended. Restrict it to the single
> sending mailbox with an **Application Access Policy** in Exchange Online
> (`New-ApplicationAccessPolicy`), or with RBAC for Applications, which is
> replacing it. Note that an unscoped Entra permission can still allow sends
> outside an Exchange RBAC scope, so the Entra grant and the Exchange scoping
> need to agree.

### Attachment size

Graph's `sendMail` carries attachments inline and caps the whole request at
4 MB, and base64 inflates bytes by about a third. `MAX_ATTACHMENT_BYTES` in
`mailer.ts` is therefore **3 MB**, and the application form advertises the
same figure. Raising it means switching to an upload session.

### Resend (fallback)

Only if deploying outside the tenant. Resend sends only from a domain
verified in the Resend account — until `diwaindustries.tg` is verified there
and `CONTACT_FROM` points at it, the built-in `onboarding@resend.dev` sender
delivers only to the Resend account owner's own address. The API returns
success either way, so this fails quietly.

## Known gaps

- **No real photo of the CO₂ line.** Its card shows the outside of the plant.
  The AI-generated cylinder pictures were removed in December 2026.
- No job listings on Careers — the page invites speculative applications
  instead, matching the live site, which lists no openings either.
- The contact form logs submissions unless `RESEND_API_KEY` is set; see
  `src/app/api/contact/route.ts`.
