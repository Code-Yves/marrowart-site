# MARROW — Static Site (`https://marrowart.com`)

Pure static HTML/CSS/JS site for **MARROW — Drop 01 (*Reflection*)**, ready to host directly on **GitHub Pages** with the custom domain **`https://marrowart.com`**.

## Included Files
- `index.html` — Main Drop 01 storefront (all 20 plates: 12 Jet Black + 4 Vintage White + 4 Washed Grey, garment filters, `CA/US/EU/WORLD` currency switcher, Shirt/Raw Plate modal toggle, 4-photo lookbook, `$2,000 CAD` charity meter, and live authenticity verifier).
- `verify/index.html` — Standalone authenticity lookup at `https://marrowart.com/verify/` (wired to all 400 Drop 01 inside-neck codes).
- `404.html` — Custom archival 404 page.
- `CNAME` — Contains only `marrowart.com`.
- `robots.txt` & `sitemap.xml` — Configured for `https://marrowart.com`.
- `favicon.ico`, `favicon.png`, `apple-touch-icon.png` & `assets/images/og-image.jpg` — Favicons and `1200×630` social share card.
- `.nojekyll` & `.github/workflows/pages.yml` — Zero-build GitHub Pages deployment support.

## Deploy to GitHub Pages (5 Minutes)
1. Create a new GitHub repository (e.g. `marrowart-site`) and push the contents of this folder to the `main` branch root.
2. In GitHub → **Settings → Pages**:
   - Set **Source** to **GitHub Actions** *(or **Deploy from a branch** → `main` / `/ (root)`)*.
   - Confirm **Custom domain** shows `marrowart.com` (read automatically from `CNAME`) and check **Enforce HTTPS** once DNS propagates.
3. In **Squarespace Domains → `marrowart.com` → DNS Settings**, add GitHub Pages DNS records:
   - **4 `A` records** for `@` (root):
     - `185.199.108.153`
     - `185.199.109.153`
     - `185.199.110.153`
     - `185.199.111.153`
   - **1 `CNAME` record** for `www` → `<your-github-username>.github.io`
