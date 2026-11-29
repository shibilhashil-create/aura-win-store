/* =========================================================
   Aura Win Shared Catalog Store & Persistence Layer
   Supports:
   1. Local preview server API (/api/catalog -> catalog.json)
   2. GitHub Contents API sync (for live GitHub Pages editing)
   3. Static catalog.json + browser localStorage fallback
   ========================================================= */

(function (global) {
  const STORAGE_KEY = "aura_win_catalog_v1";
  const OVERRIDE_KEY = "aura_win_catalog_override_v1";
  const GITHUB_CFG_KEY = "aura_win_github_cfg_v1";

  const DEFAULT_CATALOG = {
    whatsappNumber: "917012881961",
    deliveryRates: {
      inside_kerala: { label: "Inside Kerala", fee: 50 },
      outside_kerala: { label: "Outside Kerala", fee: 70 },
    },
    products: [
      {
        id: "mp7-blaster",
        name: "MP7 Gel Blaster Gun",
        category: "Gel Blasters",
        price: 499,
        originalPrice: null,
        freeDelivery: false,
        active: true,
        badge: "POPULAR",
        badgeStyle: "default",
        image: "assets/mp7-blaster.jpg",
        description:
          "Compact, lightweight electric gel blaster built for agile indoor & backyard battles. Easy hopper load for ages 6+.",
      },
      {
        id: "mp5-blaster",
        name: "MP5 Gel Blaster Gun",
        category: "Gel Blasters",
        price: 699,
        originalPrice: null,
        freeDelivery: false,
        active: true,
        badge: "FAN FAVORITE",
        badgeStyle: "default",
        image: "assets/mp5-blaster.jpg",
        description:
          "Tactical MP5-style blaster with ergonomic foregrip, smooth automatic firing, and rapid-feed gel magazine.",
      },
      {
        id: "m416-blaster",
        name: "M416 Gel Blaster Gun",
        category: "Gel Blasters",
        price: 999,
        originalPrice: null,
        freeDelivery: false,
        active: true,
        badge: "PRO PICK",
        badgeStyle: "hot",
        image: "assets/m416-blaster.jpg",
        description:
          "Long-range M416 rifle blaster with sporty optic sight, high-capacity feed, and serious outdoor battle presence.",
      },
      {
        id: "gel-ammo-pack",
        name: "Gel Balls Ammo Pack",
        category: "Accessories & Toys",
        price: 49,
        originalPrice: null,
        freeDelivery: false,
        active: true,
        badge: "ESSENTIAL",
        badgeStyle: "default",
        image: "assets/gel-ammo.jpg",
        description:
          "Eco-safe, biodegradable 7–8mm water gel beads. Just soak in water for 3–4 hours—bursts cleanly with zero stains.",
      },
      {
        id: "water-shooter-camera",
        name: "Water Shooter Camera",
        category: "Accessories & Toys",
        price: 199,
        originalPrice: null,
        freeDelivery: false,
        active: true,
        badge: "PARTY HIT",
        badgeStyle: "default",
        image: "assets/water-camera.jpg",
        description:
          "Hilarious novelty prank camera! Ask friends to smile and tap the shutter for a surprise burst of clean water.",
      },
      {
        id: "koya-koya-toy",
        name: "Konja Konja Toy",
        category: "Accessories & Toys",
        price: 149,
        originalPrice: null,
        freeDelivery: false,
        active: true,
        badge: "KIDS LOVE IT",
        badgeStyle: "default",
        image: "assets/konja-konja-toy.jpg",
        description:
          "Cool matte-black novelty silicone squeeze & keychain toy with beaded wrist strap—fun pocket & backpack buddy for kids and teens.",
      },
      {
        id: "solar-helicopter",
        name: "Dashboard Solar Helicopter",
        category: "Accessories & Toys",
        price: 49,
        originalPrice: null,
        freeDelivery: false,
        active: true,
        badge: "STEAL DEAL",
        badgeStyle: "hot",
        image: "assets/solar-helicopter.jpg",
        description:
          "Sleek mini helicopter powered purely by sunlight—no batteries needed! Spins smoothly on any sunny car dashboard or desk.",
      },
      {
        id: "starter-combo",
        name: "Starter Action Combo",
        category: "Combos",
        price: 799,
        originalPrice: null,
        freeDelivery: true,
        active: true,
        badge: "FREE DELIVERY",
        badgeStyle: "free",
        image: "assets/combo-starter.jpg",
        description:
          "Complete starter kit: MP7 Gel Blaster + Water Shooter Camera + Konja Konja Toy + 1 Gel Balls Ammo Pack.",
      },
      {
        id: "pro-combo",
        name: "Pro Blaster Combo",
        category: "Combos",
        price: 999,
        originalPrice: 1199,
        freeDelivery: false,
        active: true,
        badge: "SAVE ₹200",
        badgeStyle: "hot",
        image: "assets/combo-pro.jpg",
        description:
          "Ultimate bundle: MP5 Gel Blaster + Water Shooter Camera + Konja Konja Toy + Gel Ammo Pack + Mystery Surprise Gift!",
      },
    ],
  };

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function slugify(value) {
    return (
      String(value || "")
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "") || `item-${Date.now()}`
    );
  }

  function normalizeProduct(item, index) {
    const price = Math.max(0, Number(item.price) || 0);
    const rawOrig =
      item.originalPrice !== null && item.originalPrice !== "" ? Number(item.originalPrice) : null;
    const originalPrice = rawOrig && rawOrig > 0 ? rawOrig : null;

    return {
      id: item.id ? String(item.id) : slugify(item.name || `product-${index + 1}`),
      name: String(item.name || "Untitled Product").trim(),
      category: ["Gel Blasters", "Combos", "Accessories & Toys"].includes(item.category)
        ? item.category
        : "Accessories & Toys",
      price,
      originalPrice,
      freeDelivery: Boolean(item.freeDelivery),
      active: item.active !== false,
      badge: item.badge ? String(item.badge).trim() : "",
      badgeStyle: ["default", "hot", "free"].includes(item.badgeStyle) ? item.badgeStyle : "default",
      image: String(item.image || "assets/hero-blaster.jpg").trim(),
      imageFit: item.imageFit === "contain" ? "contain" : "cover",
      description: String(item.description || "").trim(),
    };
  }

  function normalizeCatalog(raw) {
    const base = raw && typeof raw === "object" ? raw : {};
    const rates = base.deliveryRates || {};
    const insideFee = Number(rates.inside_kerala?.fee);
    const outsideFee = Number(rates.outside_kerala?.fee);

    return {
      whatsappNumber:
        String(base.whatsappNumber || DEFAULT_CATALOG.whatsappNumber).replace(/\D/g, "") ||
        DEFAULT_CATALOG.whatsappNumber,
      deliveryRates: {
        inside_kerala: {
          label: String(rates.inside_kerala?.label || "Inside Kerala"),
          fee: Number.isFinite(insideFee) && insideFee >= 0 ? insideFee : 50,
        },
        outside_kerala: {
          label: String(rates.outside_kerala?.label || "Outside Kerala"),
          fee: Number.isFinite(outsideFee) && outsideFee >= 0 ? outsideFee : 70,
        },
      },
      products: Array.isArray(base.products)
        ? base.products.map((p, idx) => normalizeProduct(p, idx))
        : clone(DEFAULT_CATALOG.products),
    };
  }

  function utf8ToBase64(text) {
    const bytes = new TextEncoder().encode(text);
    let binary = "";
    for (let i = 0; i < bytes.length; i += 0x8000) {
      binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    }
    return btoa(binary);
  }

  function loadGitHubConfig() {
    try {
      const raw = localStorage.getItem(GITHUB_CFG_KEY);
      if (!raw) return { owner: "", repo: "", branch: "main", token: "" };
      const parsed = JSON.parse(raw);
      return {
        owner: String(parsed.owner || "").trim(),
        repo: String(parsed.repo || "").trim(),
        branch: String(parsed.branch || "main").trim() || "main",
        token: String(parsed.token || "").trim(),
      };
    } catch {
      return { owner: "", repo: "", branch: "main", token: "" };
    }
  }

  function saveGitHubConfig(cfg) {
    const clean = {
      owner: String(cfg?.owner || "").trim(),
      repo: String(cfg?.repo || "").trim(),
      branch: String(cfg?.branch || "main").trim() || "main",
      token: String(cfg?.token || "").trim(),
    };
    try {
      localStorage.setItem(GITHUB_CFG_KEY, JSON.stringify(clean));
    } catch {
      // Ignore storage errors
    }
    return clean;
  }

  function clearGitHubConfig() {
    try {
      localStorage.removeItem(GITHUB_CFG_KEY);
    } catch {
      // Ignore storage errors
    }
  }

  function hasGitHubConfig(cfg) {
    const c = cfg || loadGitHubConfig();
    return Boolean(c.owner && c.repo && c.token);
  }

  async function githubPutFile(repoPath, base64Content, commitMessage, cfg) {
    const c = cfg || loadGitHubConfig();
    if (!hasGitHubConfig(c)) {
      throw new Error("GitHub Owner, Repository, and Token are required.");
    }

    const encodedPath = repoPath
      .split("/")
      .map((seg) => encodeURIComponent(seg))
      .join("/");
    const baseUrl = `https://api.github.com/repos/${encodeURIComponent(c.owner)}/${encodeURIComponent(
      c.repo
    )}/contents/${encodedPath}`;
    const headers = {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${c.token}`,
      "Content-Type": "application/json",
    };

    let existingSha = null;
    const getRes = await fetch(`${baseUrl}?ref=${encodeURIComponent(c.branch)}`, {
      headers,
      cache: "no-store",
    });
    if (getRes.ok) {
      const existingJson = await getRes.json();
      existingSha = existingJson.sha || null;
    } else if (getRes.status !== 404) {
      const errData = await getRes.json().catch(() => ({}));
      throw new Error(errData.message || `GitHub read failed (${getRes.status})`);
    }

    const body = {
      message: commitMessage,
      content: base64Content,
      branch: c.branch,
    };
    if (existingSha) body.sha = existingSha;

    const putRes = await fetch(baseUrl, {
      method: "PUT",
      headers,
      body: JSON.stringify(body),
    });

    if (!putRes.ok) {
      const errData = await putRes.json().catch(() => ({}));
      throw new Error(errData.message || `GitHub commit failed (${putRes.status})`);
    }

    return putRes.json();
  }

  async function pushCatalogToGitHub(catalog, cfg, commitMessage = "Update Aura Win catalog & pricing") {
    const jsonText = JSON.stringify(normalizeCatalog(catalog), null, 2) + "\n";
    return githubPutFile("catalog.json", utf8ToBase64(jsonText), commitMessage, cfg);
  }

  async function uploadAssetToGitHub(filename, dataUrl, cfg) {
    const match = String(dataUrl || "").match(/^data:image\/[a-zA-Z0-9+.-]+;base64,(.+)$/);
    if (!match) {
      throw new Error("Invalid image data for GitHub upload.");
    }
    const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, "-");
    const repoPath = `assets/${safeName}`;
    await githubPutFile(repoPath, match[1], `Upload product image ${safeName}`, cfg);
    return repoPath;
  }

  async function testGitHubConnection(cfg) {
    const c = cfg || loadGitHubConfig();
    if (!hasGitHubConfig(c)) {
      throw new Error("Enter GitHub Owner, Repository Name, and Token first.");
    }
    const res = await fetch(
      `https://api.github.com/repos/${encodeURIComponent(c.owner)}/${encodeURIComponent(c.repo)}`,
      {
        headers: {
          Accept: "application/vnd.github+json",
          Authorization: `Bearer ${c.token}`,
        },
        cache: "no-store",
      }
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.message || `GitHub connection failed (${res.status})`);
    }
    return {
      fullName: data.full_name,
      defaultBranch: data.default_branch,
      canPush: Boolean(data.permissions?.push),
    };
  }

  function readLocal() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      return normalizeCatalog(JSON.parse(raw));
    } catch {
      return null;
    }
  }

  function writeLocal(catalog) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(catalog));
    } catch {
      // Ignore storage quota errors
    }
  }

  function setOverrideMode(mode, ttlMs = 0) {
    try {
      if (!mode) {
        localStorage.removeItem(OVERRIDE_KEY);
        return;
      }
      localStorage.setItem(
        OVERRIDE_KEY,
        JSON.stringify({
          mode,
          expiresAt: ttlMs > 0 ? Date.now() + ttlMs : 0,
        })
      );
    } catch {
      // Ignore
    }
  }

  function hasActiveOverride() {
    try {
      const raw = localStorage.getItem(OVERRIDE_KEY);
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      if (!parsed.expiresAt || parsed.expiresAt > Date.now()) return true;
      localStorage.removeItem(OVERRIDE_KEY);
      return false;
    } catch {
      return false;
    }
  }

  async function loadCatalog() {
    // 1. Live local preview/admin API server
    try {
      const res = await fetch("/api/catalog", { cache: "no-store" });
      if (res.ok) {
        const parsed = normalizeCatalog(await res.json());
        writeLocal(parsed);
        setOverrideMode(null);
        return { data: parsed, source: "server" };
      }
    } catch {
      // Not running local API server
    }

    // 2. If admin recently saved locally (or within GitHub Pages 2-min rebuild window), prefer local cache
    if (hasActiveOverride()) {
      const localData = readLocal();
      if (localData) {
        return { data: localData, source: hasGitHubConfig() ? "github" : "local" };
      }
    }

    // 3. Static catalog.json on host (GitHub Pages / Netlify / Vercel)
    try {
      const res = await fetch("catalog.json", { cache: "no-store" });
      if (res.ok) {
        const parsed = normalizeCatalog(await res.json());
        writeLocal(parsed);
        return { data: parsed, source: "static" };
      }
    } catch {
      // file:// or unavailable
    }

    // 4. Local cache fallback (e.g. file://)
    const localData = readLocal();
    if (localData) {
      return { data: localData, source: "local" };
    }

    // 5. Built-in defaults
    return { data: clone(DEFAULT_CATALOG), source: "default" };
  }

  async function saveCatalog(rawCatalog) {
    const normalized = normalizeCatalog(rawCatalog);
    writeLocal(normalized);

    let savedToServer = false;
    let savedToGitHub = false;
    let githubError = null;

    try {
      const res = await fetch("/api/catalog", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(normalized, null, 2),
      });
      if (res.ok) {
        savedToServer = true;
      }
    } catch {
      // No local API server
    }

    if (hasGitHubConfig()) {
      try {
        await pushCatalogToGitHub(normalized);
        savedToGitHub = true;
      } catch (err) {
        githubError = err?.message || "GitHub sync failed";
      }
    }

    if (savedToGitHub && !savedToServer) {
      // Keep local cache prioritized for 2 minutes while GitHub Pages rebuilds
      setOverrideMode("github", 120000);
    } else if (!savedToServer && !savedToGitHub) {
      setOverrideMode("local", 0);
    } else {
      setOverrideMode(null);
    }

    return { data: normalized, savedToServer, savedToGitHub, githubError };
  }

  async function resetCatalog() {
    return saveCatalog(clone(DEFAULT_CATALOG));
  }

  global.AuraCatalog = {
    DEFAULT_CATALOG: clone(DEFAULT_CATALOG),
    slugify,
    normalizeCatalog,
    normalizeProduct,
    loadCatalog,
    saveCatalog,
    resetCatalog,
    loadGitHubConfig,
    saveGitHubConfig,
    clearGitHubConfig,
    hasGitHubConfig,
    testGitHubConnection,
    pushCatalogToGitHub,
    uploadAssetToGitHub,
  };
})(window);
