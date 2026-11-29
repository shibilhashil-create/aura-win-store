# Aura Win — Gel Blasters & Action Toys Storefront

Mobile-first single-page e-commerce storefront with direct WhatsApp checkout (`Confirm Your Order`) and an integrated Catalog & Pricing Admin Panel (`admin.html`).

## Project Files

- `index.html` — Customer storefront
- `styles.css` — Dark slate/navy sporty styling
- `app.js` — Cart, delivery region logic, and WhatsApp Order & Shipping Label generator
- `catalog-store.js` — Catalog loader, `localStorage` fallback, and GitHub Contents API sync
- `catalog.json` — Live product catalog, pricing, delivery charges, and WhatsApp number
- `admin.html`, `admin.css`, `admin.js` — Catalog & Pricing Admin Panel (with GitHub Repo Sync)
- `assets/` — Product & combo imagery

---

## 1. Push This Storefront to GitHub

### Option A: Upload Directly on GitHub.com (No Git installation needed)
1. Go to **https://github.com/new** and create a new repository (e.g., `aura-win-store`, Public).
2. Click **uploading an existing file**.
3. Drag and drop all files and the `assets` folder from:
   `C:\Users\USER\.gemini\antigravity\scratch\aura-win-store`
4. Click **Commit changes** to `main`.

### Option B: Push Using Git CLI (After installing Git for Windows)
1. Install Git for Windows from **https://git-scm.com/download/win**.
2. Open PowerShell in `C:\Users\USER\.gemini\antigravity\scratch\aura-win-store` and run:
   ```powershell
   git init -b main
   git add .
   git commit -m "Initial Aura Win storefront and admin panel"
   git remote add origin https://github.com/<YOUR_USERNAME>/aura-win-store.git
   git push -u origin main
   ```

---

## 2. Host Live for Free with GitHub Pages

1. In your GitHub repository, open **Settings → Pages**.
2. Under **Build and deployment**, set **Source** to `Deploy from a branch`.
3. Select branch `main` and folder `/ (root)`, then click **Save**.
4. Your live storefront will be published at:
   - Storefront: `https://<YOUR_USERNAME>.github.io/aura-win-store/`
   - Admin Panel: `https://<YOUR_USERNAME>.github.io/aura-win-store/admin.html`

---

## 3. Connect `admin.html` to GitHub (Live Catalog & Pricing Sync)

Once hosted on GitHub Pages, you can edit prices, products, and images right from `admin.html`:

1. On GitHub, go to **Settings → Developer settings → Personal access tokens → Fine-grained tokens**.
2. Create a token scoped only to your `aura-win-store` repository with **Repository permissions → Contents: Read and write**.
3. Open `admin.html`, scroll to **GitHub Repo Sync**, and enter:
   - **GitHub Username / Owner**
   - **Repository Name** (`aura-win-store`)
   - **Branch** (`main`)
   - **Personal Access Token**
4. Click **Test & Connect GitHub**. Your token is stored **only in your browser's `localStorage`** and never committed to GitHub.
5. Every price or product edit you make in `admin.html` will now automatically commit to `catalog.json` in your GitHub repository!
