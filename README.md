# Mistral 5 Nano Demo Cases

NemoChonk Nano 95B A7B **Compact** × [OpenChamber](https://data.openchamber.dev/opus-5-5-videos/) — 10 interactive web builds with a switchable preview.

NemoChonk Nano 95B A7B **Compact** (Mistral 5 Nano shape) generating interactive browser projects through the **Pi** coding-agent harness on prompts from [OpenChamber — Opus 5.5 videos](https://data.openchamber.dev/opus-5-5-videos/).

**Open the preview:** [`index.html`](index.html) — switch between all 10 builds in the sidebar or with ←/→ keys, open any build standalone, inspect its screenshot.

## Results

Model: `nemochonk-compact` · runtime `strata-nemochonk 0.1.99` (CUDA, RTX 3060 12 GB, 200k context, vision CPU, DMTP-5 speculative decode)  
Harness: Pi coding agent 1.12.0, `thinking=high`, MCP: Playwright + Context7. Each run got the verbatim prompt + a transport-only harness note asking for one self-contained `index.html`, verified in headless Chrome with `errors` checked.

- **10/10** generated a working `index.html` and rendered with **0 runtime errors**.
- **9/10** finished inside the 3600 s per-case timeout; `promo_square_loop` hit the 3600 s cap while polishing (`index.html` exists, renders with `errors: []` — marked as partial).
- Total wall time: **3:55:59**; output tokens: **392,552**; tool calls: **234**.

| Category | Case | Prompt author | Wall time | Output tok | Tool calls | Result |
|---|---|---|---:|---:|---:|---|
| 3D scenes | [Interactive voxel ship in a bottle with ocean, dolphins, lighthouse, and physics](runs/3d_voxel_ship/index.html) | [@vib3coded](https://data.openchamber.dev/opus-5-5-videos/v/vib3coded-2110136719827747181) | 18:22 | 39,349 | 12 | ✅ OK |
| 3D scenes | [Real-time Three.js castle floating above the clouds](runs/3d_cloud_castle/index.html) | [@sakatayasha](https://data.openchamber.dev/opus-5-5-videos/v/sakatayasha-2113581118339662139) | 23:48 | 31,623 | 28 | ✅ OK |
| Games | [Playable Minecraft-style browser game with advanced shaders](runs/game_minecraft/index.html) | [@noahwachnik](https://data.openchamber.dev/opus-5-5-videos/v/noahwachnik-2102470200415166699) | 20:07 | 39,230 | 32 | ✅ OK |
| Games | [Tiny pixel-art basketball diorama with live gameplay](runs/game_corner_court/index.html) | [@vib3coded](https://data.openchamber.dev/opus-5-5-videos/v/vib3coded-2112989996366102944) | 9:22 | 22,686 | 6 | ✅ OK |
| Motion graphics | [15-second motion graphics showreel for a motion designer résumé](runs/mg_showreel/index.html) | [@stephanlivera](https://data.openchamber.dev/opus-5-5-videos/v/stephanlivera-2103315922098470926) | 17:19 | 31,702 | 18 | ✅ OK |
| Motion graphics | [20-second HTML Trojan Horse animation around a Greek vase](runs/mg_trojan_vase/index.html) | [@arena](https://data.openchamber.dev/opus-5-5-videos/v/arena-2102854430454669767) | 14:24 | 24,700 | 16 | ✅ OK |
| Apps & UI | [Interactive translucent gummy-bear physics demo](runs/app_gummy_bears/index.html) | [@semichenkko](https://data.openchamber.dev/opus-5-5-videos/v/semichenkko-2110131790136401989) | 28:32 | 54,734 | 25 | ✅ OK |
| Apps & UI | [Interactive 3D jelly koi pond with draggable wobbling deformation](runs/app_jelly_koi/index.html) | [@vib3coded](https://data.openchamber.dev/opus-5-5-videos/v/vib3coded-2108256366879981677) | 35:07 | 57,752 | 44 | ✅ OK |
| Product promos | [Modern slick startup launch video for an inference product](runs/promo_inference/index.html) | [@deedydas](https://data.openchamber.dev/opus-5-5-videos/v/deedydas-2102787937482252537) | 9:00 | 22,482 | 6 | ✅ OK |
| Product promos | [22-second square motion design loop with product promo UI transitions](runs/promo_square_loop/index.html) | [@twoclipping](https://data.openchamber.dev/opus-5-5-videos/v/twoclipping-2104674464868762046) | 1:00:00 | 68,294 | 47 | ⏱️ timeout* |

\* `promo_square_loop` timed out at 60:00 but produced a renderable page; see its `result.json`.

## Gallery / preview

The root `index.html` is a static single-page preview built with [Basecoat UI](https://basecoatui.com/) 1.5.2 (vendored under `vendor/`, MIT) in a minimal shadcn-style shell:
- sidebar with search, category filters, thumbnails and run stats;
- each generated page runs in an iframe (they are arbitrary standalone HTML/Canvas/WebGL apps);
- `vendor/` — Basecoat 1.5.2 CSS/JS (minimal shadcn-style UI components)
- `wasm/gallery_core.wasm` implements filter-aware next/previous navigation (`step_matching`, `clamp_index`, `visible_count`), with a pure-JS fallback;
- deep links: `#3d_voxel_ship`, etc.

### View locally

```bash
cd nemo-openchamber-bench
python -m http.server 8000
# open http://127.0.0.1:8000/
```

Opening `index.html` directly with `file://` works for the gallery, but the WASM navigation core needs HTTP (`fetch`), so use the local server for the full experience.

### Deploy to GitHub Pages

1. Create a repository and push this directory to `main`.
2. Settings → Pages → Source: **GitHub Actions** (the included workflow `.github/workflows/pages.yml` publishes the repo root).
3. The gallery is then served at `https://<user>.github.io/<repo>/`.

All assets are static; no build step is needed for deployment (WASM is checked in; rebuild with `bash wasm/build.sh` if you edit `gallery_core.c`).

## What is in the repo

```
index.html, gallery.js, gallery.css, gallery-data.js   # preview shell
wasm/gallery_core.c, gallery_core.wasm, build.sh       # WASM navigation core
prompts/<case>.md                                       # original prompt text
cases.json                                              # metadata + source links
results.json                                            # metrics + per-case result summaries
runs/<case>/index.html, screenshot.png, result.json     # generated deliverables
ATTRIBUTION.md                                          # prompt authors & source links
.github/workflows/pages.yml                             # GitHub Pages deploy
```

## Notes & limitations

- Prompts are quoted verbatim from their authors via OpenChamber; attribution and source URLs are in [ATTRIBUTION.md](ATTRIBUTION.md).
- Generated apps are self-contained HTML files; some embed large runtimes (e.g. `game_minecraft` 714 KB, `app_jelly_koi` 648 KB). External CDN access, where used, is the same as the generated page requested.
- `promo_square_loop` is intentionally marked `timeout_rendered` rather than retried silently.
- Harness transport note appended to every prompt requested a single `index.html`, English UI, and Playwright verification; the original task text is preserved in `prompts/`.
