# Courses

Self-paced interactive courses, served with GitHub Pages at
<https://course.isaacbfsanders.com>.

| Path | Course |
| --- | --- |
| `kappa/` | Measuring Agreement — Cohen (1960) and the kappa coefficient |
| `hnsw/` | HNSW: a hands-on course — Malkov & Yashunin |
| `fixed-income/` | Fixed Income Analytics Refresher |

Each course is plain HTML, CSS and JavaScript with no build step. The only
external requests are Google Fonts. Open any `index.html` locally or serve the
repo root with `python3 -m http.server`.

## Adding a course

1. Put the course in its own folder with an `index.html` (relative asset paths).
2. Add a card for it to the root `index.html`.
3. Commit and push to `main`; Pages redeploys automatically.

## Hosting

- Pages source: **Deploy from a branch**, `main`, `/ (root)`.
- `CNAME` holds the custom domain. DNS needs a CNAME record:
  `course` → `isaacbfsanders.github.io`.
- `.nojekyll` turns off Jekyll processing so files are served as-is.
