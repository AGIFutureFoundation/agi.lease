# agi.lease — SmartCiti.X WorldForge VR Entry (STAGING, not live)

Local staging build for Track 3 of the VR-spaces program (Mike, 2026-11-07).
**Do not push, share, send, or post without Mike's approval of this exact version.**

## What serves www.agi.lease today (established 2026-11-07)

- **Repo: `AGIFutureFoundation/agi.lease`** — CNAME file contains `www.agi.lease`;
  its `index.html` is byte-identical to the live page (title "SmartCiti.X WorldForge",
  same inline CSS, same 12 links). **Host: GitHub Pages**
  (live response headers: `Server: GitHub.com`, `X-GitHub-Request-Id`, `Via: varnish`).
- **`AGIFutureFoundation/agi-lease` is NOT the live site.** It has no CNAME file and
  its `index.html` is the old AGI Accelerator residency page ("60-day live-in residency…
  $5,000 all-inclusive"). That residency copy is passed/unverified — do not present it
  as current, and do not deploy from that repo.
- DNS lookups in this sandbox return `198.18.100.128` / `198.18.100.129` — sandbox
  egress proxy addresses, inconclusive, not treated as the real host.
- Firecrawl scrape of `https://www.agi.lease/` (2026-11-07, 1 credit, scrapeId
  `01a1b7aa-4eb4-76da-abf4-a1045b376532`): 200, same 12 links as the curl fetch.
- Live page last modified `Wed, 28 Oct 2026 23:14:22 GMT` (response header).

**Deploy target if approved:** replace `index.html` in `AGIFutureFoundation/agi.lease`
(main branch) with this staging `index.html` + `styles.css` + `app.js` + `vendor/`,
keeping the repo's existing `worldforge/`, `earth/`, `consoles/`, `links.html` etc.
untouched. The staging page links onward to those existing paths, so nothing breaks.

## What was built (exact paths)

- `~/workspace/your_files/agi-lease-vr/index.html` — VR entry page
- `~/workspace/your_files/agi-lease-vr/styles.css` — mobile-first dark styles
- `~/workspace/your_files/agi-lease-vr/app.js` — Three.js magic-window scene (node --check clean)
- `~/workspace/your_files/agi-lease-vr/vendor/three.min.js` — vendored three.js r160 UMD (669,884 bytes; deprecated UMD build, works as global `THREE` — a future pass can move to ES modules)

## The page

- **Hero magic-window:** vendored-Three.js city (1 instanced building mesh, 48 buildings;
  instanced amber path markers; glowing Holodeck gate; bobbing guide orb). Drag to orbit,
  scroll/pinch to zoom, tap/click a building to identify its district (labels taken from
  the live page itself: Industry Hubs, NOLA, SF Bay, DAO Worlds).
- **Guided path, 3 steps:** 1 See the world (camera flyover) → 2 Meet the guide
  (orb + path to the gate) → 3 Enter the Holodeck (link to
  `https://agifuturefoundation.github.io/worlds-3d/`).
- **Three modes:** VR headset (real WebXR `immersive-vr` session request with honest
  capability detection), desktop WebGL (magic window + fallback message when WebGL is
  unavailable), mobile touch (pointer-events drag/pinch/tap, responsive layout, pixel
  ratio capped 1.5 on coarse pointers, low draw-call scene).
- **Label:** "IWSDK-patterned" on-page. This page follows IWSDK interaction patterns
  only — it does **not** import `@iwsdk/core` and is **not** "built with IWSDK".
- **Explore section** preserves all 12 links from the live agi.lease home page.
- **Destinations section (added 2026-11-07, Phase 2):** the Holodeck's 8 districts
  / 111 halls (verbatim from `my-fabric/holodeck.json`, collection §4.9) as
  collapsible per-district lists, plus the 11 simulator names, with the
  cyan/amber course-state note and a link into the worlds-3d Holodeck player.
  The deck itself lives in worlds-3d, not on this page.
- **Honest-status section:** SmartCiti.X is proposed, not incorporated/funded/offered;
  no residency, venue, price, date, or partner is stated or implied.

## Preview locally

```sh
cd ~/workspace/your_files/agi-lease-vr
python3 -m http.server 8123
# open http://localhost:8123/
```

## What was verified vs what still needs a real device

Verified in this environment (2026-11-07):
- `node --check app.js` clean; `index.html`/`styles.css`/`app.js` served over local
  dev server with HTTP 200; page fetches with all local assets resolving.
- Live-site investigation above (DNS, headers, Firecrawl, GitHub repo + CNAME + index.html).
- Worlds-3d Holodeck link target returns HTTP 200 (checked via curl headers).

NOT verified — needs Mike's devices, do not claim otherwise:
- **Real WebGL render:** this cloud environment has no WebGL, so the 3-D scene has
  not been seen rendering. Needs a real desktop browser.
- **Real mobile rendering/touch:** needs a real phone/tablet (touch, pinch, performance).
- **Real VR headset:** no Quest test was done. The WebXR code path is written and
  capability-checked, but unproven on hardware.

## UI controls — close / minimise / size / hide-all (2026-11-07, local only)

Every panel (WorldForge intro overlay, scene status pill, district card,
Guided path, Three ways to enter) now has × close, – minimise (collapsed
header bar), and ⤢ size cycle (S/M/L) — except the one-line status pill,
which has minimise + close only (size is not sensible there). A global
"👁 Hide UI (H)" floating button (bottom-right, thumb-reachable) and H key
hide all panels at once for a clear view, leaving a restore bar with "Show
all panels" and one button per hidden panel. Tapping a building/sim/district/
advisor re-opens the district card; mode pills re-open the modes section
before scrolling to it. Status text now updates inside the pill's body so it
never wipes its controls. Verified: `node --check app.js` clean, stub-DOM
smoke test 13/13 PASS (close/minimise/size/hide-all/H, incl. H ignored
inside inputs), HTML tag balance clean, page + assets serve 200 locally.
Real rendering / touch / Quest still needs Mike's devices — nothing about
the 3D scene, steps, flyover, or XR entry changed.

## Blocked / open

- **Deploy is blocked on Mike's approval** of this exact staging version (no push yet,
  per the program rules). Deploy route is known: `AGIFutureFoundation/agi.lease` repo.
- **Kylon page scrape (completed):** Firecrawl scrape of `https://agi-lease.kylon.app/`
  (2026-11-07, 1 credit, success true) confirms it is the old residency site: $5,000
  60-day live-in residency, Cohort 1 starts Sep 1 2026 (apply by Aug 1, 2026),
  Cohort 2 starts Nov 1 2026 — both dates passed. It is not the live www.agi.lease
  and none of its offer copy is used in this build.
- **No residency/venue/price/date claims** are in this build by design; if Mike wants
  a current program offer on agi.lease, he must supply verified current details first.
