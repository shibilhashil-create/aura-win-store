/* =========================================================
   Aura Win Admin Panel Logic
   ========================================================= */

// Fixed Admin Passcode
const ADMIN_PASSCODE = "8075";
const SESSION_UNLOCK_KEY = "aura_win_admin_unlocked_v1";

let catalog = null;
let activeAdminCategory = "All";
let searchQuery = "";
let availableAssets = [];
let adminInitialized = false;

const dom = {
  adminLockScreen: document.getElementById("adminLockScreen"),
  adminLockForm: document.getElementById("adminLockForm"),
  adminPassInput: document.getElementById("adminPassInput"),
  adminPassError: document.getElementById("adminPassError"),
  adminHeader: document.getElementById("adminHeader"),
  adminMain: document.getElementById("adminMain"),
  lockAdminBtn: document.getElementById("lockAdminBtn"),
  syncStatusPill: document.getElementById("syncStatusPill"),
  kpiTotal: document.getElementById("kpiTotal"),
  kpiActive: document.getElementById("kpiActive"),
  kpiCombos: document.getElementById("kpiCombos"),
  kpiFreeDelivery: document.getElementById("kpiFreeDelivery"),
  settingsForm: document.getElementById("settingsForm"),
  settingWhatsapp: document.getElementById("settingWhatsapp"),
  settingInsideFee: document.getElementById("settingInsideFee"),
  settingOutsideFee: document.getElementById("settingOutsideFee"),
  settingUpiId: document.getElementById("settingUpiId"),
  settingUpiName: document.getElementById("settingUpiName"),
  themePills: document.querySelectorAll("[data-theme-choice]"),
  githubSyncForm: document.getElementById("githubSyncForm"),
  ghOwner: document.getElementById("ghOwner"),
  ghRepo: document.getElementById("ghRepo"),
  ghBranch: document.getElementById("ghBranch"),
  ghToken: document.getElementById("ghToken"),
  ghStatusText: document.getElementById("ghStatusText"),
  ghConnectBtn: document.getElementById("ghConnectBtn"),
  ghPushNowBtn: document.getElementById("ghPushNowBtn"),
  ghSyncAllBtn: document.getElementById("ghSyncAllBtn"),
  ghDisconnectBtn: document.getElementById("ghDisconnectBtn"),
  ghFeedbackBox: document.getElementById("ghFeedbackBox"),
  adminSearchInput: document.getElementById("adminSearchInput"),
  filterChips: document.querySelectorAll("[data-admin-cat]"),
  adminProductRows: document.getElementById("adminProductRows"),
  adminEmptyState: document.getElementById("adminEmptyState"),
  saveAllPricesBtn: document.getElementById("saveAllPricesBtn"),
  addProductBtn: document.getElementById("addProductBtn"),
  exportCatalogBtn: document.getElementById("exportCatalogBtn"),
  importCatalogInput: document.getElementById("importCatalogInput"),
  resetCatalogBtn: document.getElementById("resetCatalogBtn"),
  productModalBackdrop: document.getElementById("productModalBackdrop"),
  productModalTitle: document.getElementById("productModalTitle"),
  productModalForm: document.getElementById("productModalForm"),
  closeModalBtn: document.getElementById("closeModalBtn"),
  cancelModalBtn: document.getElementById("cancelModalBtn"),
  editOriginalId: document.getElementById("editOriginalId"),
  fieldName: document.getElementById("fieldName"),
  fieldCategory: document.getElementById("fieldCategory"),
  fieldPrice: document.getElementById("fieldPrice"),
  fieldOriginalPrice: document.getElementById("fieldOriginalPrice"),
  fieldBadge: document.getElementById("fieldBadge"),
  fieldBadgeStyle: document.getElementById("fieldBadgeStyle"),
  fieldAssetSelect: document.getElementById("fieldAssetSelect"),
  fieldImage: document.getElementById("fieldImage"),
  fieldImageUpload: document.getElementById("fieldImageUpload"),
  fieldImagePreview: document.getElementById("fieldImagePreview"),
  fieldDescription: document.getElementById("fieldDescription"),
  fieldFreeDelivery: document.getElementById("fieldFreeDelivery"),
  fieldActive: document.getElementById("fieldActive"),
  adminToast: document.getElementById("adminToast"),
};

let toastTimer = null;
function showToast(msg) {
  dom.adminToast.textContent = msg;
  dom.adminToast.classList.add("is-visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => dom.adminToast.classList.remove("is-visible"), 2400);
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function setSyncBadge(isSynced, label) {
  dom.syncStatusPill.textContent = label;
  dom.syncStatusPill.classList.toggle("is-saved", isSynced);
}

function renderGitHubStatus(messageOverride) {
  const cfg = window.AuraCatalog.loadGitHubConfig();
  const connected = window.AuraCatalog.hasGitHubConfig(cfg);
  dom.ghStatusText.classList.toggle("is-connected", connected);
  if (messageOverride) {
    dom.ghStatusText.textContent = messageOverride;
    return;
  }
  dom.ghStatusText.textContent = connected
    ? `Configured: ${cfg.owner}/${cfg.repo} (${cfg.branch})`
    : "Not connected";
}

function showGitHubFeedback(type, message) {
  if (!dom.ghFeedbackBox) return;
  if (!message) {
    dom.ghFeedbackBox.hidden = true;
    dom.ghFeedbackBox.textContent = "";
    dom.ghFeedbackBox.className = "gh-feedback";
    return;
  }
  dom.ghFeedbackBox.hidden = false;
  dom.ghFeedbackBox.textContent = message;
  dom.ghFeedbackBox.className =
    type === "error"
      ? "gh-feedback is-error"
      : type === "success"
      ? "gh-feedback is-success"
      : "gh-feedback";
}

function populateGitHubForm() {
  const cfg = window.AuraCatalog.loadGitHubConfig();
  dom.ghOwner.value = cfg.owner;
  dom.ghRepo.value = cfg.repo;
  dom.ghBranch.value = cfg.branch || "main";
  dom.ghToken.value = cfg.token;
  renderGitHubStatus();
}

function updateSaveStatusPill(result) {
  if (result.savedToServer && result.savedToGitHub) {
    setSyncBadge(true, "Synced to catalog.json + GitHub ✓");
  } else if (result.savedToGitHub) {
    setSyncBadge(true, "Synced to GitHub ✓");
  } else if (result.savedToServer) {
    setSyncBadge(true, "Synced to catalog.json ✓");
  } else {
    setSyncBadge(false, "Saved in browser (Export JSON to deploy)");
  }
}

async function persistCatalog(message) {
  const result = await window.AuraCatalog.saveCatalog(catalog);
  catalog = result.data;
  updateSaveStatusPill(result);
  renderKpis();
  renderRows();
  if (result.githubError) {
    renderGitHubStatus(`Sync error: ${result.githubError}`);
    showGitHubFeedback("error", `GitHub Push Failed: ${result.githubError}`);
    showToast(`Saved locally — GitHub error: ${result.githubError}`);
  } else {
    if (result.savedToGitHub) {
      renderGitHubStatus();
      showGitHubFeedback("success", "Committed updated catalog.json to GitHub ✓");
    }
    if (message) showToast(message);
  }
}

function renderKpis() {
  const products = catalog.products;
  dom.kpiTotal.textContent = String(products.length);
  dom.kpiActive.textContent = String(products.filter((p) => p.active !== false).length);
  dom.kpiCombos.textContent = String(products.filter((p) => p.category === "Combos").length);
  dom.kpiFreeDelivery.textContent = String(products.filter((p) => p.freeDelivery).length);
}

function renderSettings() {
  dom.settingWhatsapp.value = catalog.whatsappNumber;
  dom.settingInsideFee.value = String(catalog.deliveryRates.inside_kerala.fee);
  dom.settingOutsideFee.value = String(catalog.deliveryRates.outside_kerala.fee);
  if (dom.settingUpiId) dom.settingUpiId.value = catalog.upiId || "AURAMART.10030029@csbpay";
  if (dom.settingUpiName) dom.settingUpiName.value = catalog.upiName || "AURA MART";
  const activeTheme = window.AuraCatalog.applyTheme(catalog.theme);
  dom.themePills.forEach((pill) => {
    pill.classList.toggle("is-active", pill.dataset.themeChoice === activeTheme);
  });
}

function getFilteredProducts() {
  const q = searchQuery.trim().toLowerCase();
  return catalog.products.filter((p) => {
    const matchesCat = activeAdminCategory === "All" || p.category === activeAdminCategory;
    const matchesQuery =
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.id.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q);
    return matchesCat && matchesQuery;
  });
}

function renderRows() {
  const list = getFilteredProducts();
  dom.adminEmptyState.hidden = list.length > 0;

  dom.adminProductRows.innerHTML = list
    .map((p) => {
      const idx = catalog.products.findIndex((item) => item.id === p.id);
      return `
        <tr data-id="${escapeHtml(p.id)}" class="${p.active === false ? "is-hidden-item" : ""}">
          <td data-col="product">
            <div class="table-product">
              <img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}" />
              <div>
                <div class="table-product__name">${escapeHtml(p.name)}</div>
                <div class="table-product__meta">
                  ID: <code>${escapeHtml(p.id)}</code>${p.badge ? ` • ${escapeHtml(p.badge)}` : ""}
                </div>
              </div>
            </div>
          </td>
          <td data-col="category" data-label="Category">${escapeHtml(p.category)}</td>
          <td data-col="price" data-label="Price (₹)">
            <input
              type="number"
              class="inline-price-input"
              data-field="price"
              data-id="${escapeHtml(p.id)}"
              min="0"
              step="1"
              value="${p.price}"
              aria-label="Selling price for ${escapeHtml(p.name)}"
            />
          </td>
          <td data-col="mrp" data-label="Original MRP (₹)">
            <input
              type="number"
              class="inline-price-input"
              data-field="originalPrice"
              data-id="${escapeHtml(p.id)}"
              min="0"
              step="1"
              placeholder="—"
              value="${p.originalPrice ?? ""}"
              aria-label="Original MRP for ${escapeHtml(p.name)}"
            />
          </td>
          <td data-col="free" data-label="Free Delivery">
            <label class="switch-toggle" aria-label="Toggle free delivery for ${escapeHtml(p.name)}">
              <input type="checkbox" data-toggle="freeDelivery" data-id="${escapeHtml(p.id)}" ${p.freeDelivery ? "checked" : ""} />
              <span class="switch-slider"></span>
            </label>
          </td>
          <td data-col="active" data-label="Visible">
            <label class="switch-toggle" aria-label="Toggle visibility for ${escapeHtml(p.name)}">
              <input type="checkbox" data-toggle="active" data-id="${escapeHtml(p.id)}" ${p.active !== false ? "checked" : ""} />
              <span class="switch-slider"></span>
            </label>
          </td>
          <td data-col="actions">
            <div class="row-actions">
              <button type="button" class="mini-btn" data-row-action="up" data-id="${escapeHtml(p.id)}" ${idx === 0 ? "disabled" : ""} title="Move up">↑</button>
              <button type="button" class="mini-btn" data-row-action="down" data-id="${escapeHtml(p.id)}" ${idx === catalog.products.length - 1 ? "disabled" : ""} title="Move down">↓</button>
              <button type="button" class="mini-btn" data-row-action="edit" data-id="${escapeHtml(p.id)}">Edit</button>
              <button type="button" class="mini-btn" data-row-action="duplicate" data-id="${escapeHtml(p.id)}">Copy</button>
              <button type="button" class="mini-btn mini-btn--danger" data-row-action="delete" data-id="${escapeHtml(p.id)}">Delete</button>
            </div>
          </td>
        </tr>
      `;
    })
    .join("");
}

async function loadAssetList() {
  try {
    const res = await fetch("/api/assets", { cache: "no-store" });
    if (res.ok) {
      availableAssets = await res.json();
    }
  } catch {
    availableAssets = Array.from(
      new Set(window.AuraCatalog.DEFAULT_CATALOG.products.map((p) => p.image))
    );
  }

  dom.fieldAssetSelect.innerHTML = [
    '<option value="">-- Choose existing asset or enter custom below --</option>',
    ...availableAssets.map((path) => `<option value="${escapeHtml(path)}">${escapeHtml(path)}</option>`),
  ].join("");
}

function openProductModal(product = null) {
  dom.editOriginalId.value = product ? product.id : "";
  dom.productModalTitle.textContent = product ? `Edit: ${product.name}` : "Add New Product";

  dom.fieldName.value = product ? product.name : "";
  dom.fieldCategory.value = product ? product.category : "Gel Blasters";
  dom.fieldPrice.value = product ? String(product.price) : "";
  dom.fieldOriginalPrice.value = product && product.originalPrice ? String(product.originalPrice) : "";
  dom.fieldBadge.value = product ? product.badge || "" : "";
  dom.fieldBadgeStyle.value = product ? product.badgeStyle || "default" : "default";
  dom.fieldImage.value = product ? product.image : "assets/hero-blaster.jpg";
  dom.fieldAssetSelect.value = availableAssets.includes(dom.fieldImage.value) ? dom.fieldImage.value : "";
  dom.fieldImagePreview.src = dom.fieldImage.value;
  dom.fieldImageUpload.value = "";
  dom.fieldDescription.value = product ? product.description : "";
  dom.fieldFreeDelivery.checked = product ? Boolean(product.freeDelivery) : false;
  dom.fieldActive.checked = product ? product.active !== false : true;

  dom.productModalBackdrop.hidden = false;
  dom.fieldName.focus();
}

function closeProductModal() {
  dom.productModalBackdrop.hidden = true;
}

function collectInlinePriceEdits() {
  let changed = false;
  dom.adminProductRows.querySelectorAll("input[data-field]").forEach((input) => {
    const product = catalog.products.find((p) => p.id === input.dataset.id);
    if (!product) return;

    if (input.dataset.field === "price") {
      const next = Math.max(0, Number(input.value) || 0);
      if (product.price !== next) {
        product.price = next;
        changed = true;
      }
    } else if (input.dataset.field === "originalPrice") {
      const raw = input.value.trim();
      const next = raw === "" ? null : Math.max(0, Number(raw) || 0) || null;
      if (product.originalPrice !== next) {
        product.originalPrice = next;
        changed = true;
      }
    }
  });
  return changed;
}

function bindEvents() {
  // Settings save
  dom.settingsForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const phone = dom.settingWhatsapp.value.replace(/\D/g, "");
    if (phone.length < 10) {
      showToast("Please enter a valid WhatsApp number with country code.");
      dom.settingWhatsapp.focus();
      return;
    }
    catalog.whatsappNumber = phone;
    catalog.deliveryRates.inside_kerala.fee = Math.max(0, Number(dom.settingInsideFee.value) || 0);
    catalog.deliveryRates.outside_kerala.fee = Math.max(0, Number(dom.settingOutsideFee.value) || 0);
    if (dom.settingUpiId) catalog.upiId = dom.settingUpiId.value.trim() || catalog.upiId;
    if (dom.settingUpiName) catalog.upiName = dom.settingUpiName.value.trim() || catalog.upiName;
    await persistCatalog("Store & delivery settings saved!");
  });

  // Storefront theme pills
  dom.themePills.forEach((pill) => {
    pill.addEventListener("click", async () => {
      const nextTheme = window.AuraCatalog.applyTheme(pill.dataset.themeChoice);
      catalog.theme = nextTheme;
      renderSettings();
      await persistCatalog(`Theme switched to "${pill.textContent.trim()}"`);
    });
  });

  // Search & category filter
  dom.adminSearchInput.addEventListener("input", (e) => {
    searchQuery = e.target.value;
    renderRows();
  });

  dom.filterChips.forEach((chip) => {
    chip.addEventListener("click", () => {
      activeAdminCategory = chip.dataset.adminCat;
      dom.filterChips.forEach((c) => c.classList.toggle("is-active", c === chip));
      renderRows();
    });
  });

  // Inline price edits: mark dirty while typing, save on change or Save All
  dom.adminProductRows.addEventListener("input", (e) => {
    if (e.target.matches("input[data-field]")) {
      e.target.classList.add("is-dirty");
    }
  });

  dom.adminProductRows.addEventListener("change", async (e) => {
    const target = e.target;
    if (target.matches("input[data-field]")) {
      collectInlinePriceEdits();
      await persistCatalog("Price updated!");
      return;
    }
    if (target.matches("input[data-toggle]")) {
      const product = catalog.products.find((p) => p.id === target.dataset.id);
      if (!product) return;
      product[target.dataset.toggle] = target.checked;
      await persistCatalog(`Updated "${product.name}"`);
    }
  });

  dom.saveAllPricesBtn.addEventListener("click", async () => {
    collectInlinePriceEdits();
    await persistCatalog("All catalog & pricing changes saved!");
  });

  // Row buttons
  dom.adminProductRows.addEventListener("click", async (e) => {
    const btn = e.target.closest("button[data-row-action]");
    if (!btn) return;
    const { rowAction, id } = btn.dataset;
    const idx = catalog.products.findIndex((p) => p.id === id);
    if (idx === -1) return;

    if (rowAction === "edit") {
      openProductModal(catalog.products[idx]);
    } else if (rowAction === "up" && idx > 0) {
      const [item] = catalog.products.splice(idx, 1);
      catalog.products.splice(idx - 1, 0, item);
      await persistCatalog("Product moved up");
    } else if (rowAction === "down" && idx < catalog.products.length - 1) {
      const [item] = catalog.products.splice(idx, 1);
      catalog.products.splice(idx + 1, 0, item);
      await persistCatalog("Product moved down");
    } else if (rowAction === "duplicate") {
      const source = catalog.products[idx];
      const copy = {
        ...source,
        id: `${source.id}-copy-${Date.now().toString().slice(-4)}`,
        name: `${source.name} (Copy)`,
      };
      catalog.products.splice(idx + 1, 0, copy);
      await persistCatalog(`Duplicated "${source.name}"`);
    } else if (rowAction === "delete") {
      const target = catalog.products[idx];
      if (!confirm(`Delete "${target.name}" from the catalog?`)) return;
      catalog.products.splice(idx, 1);
      await persistCatalog(`Deleted "${target.name}"`);
    }
  });

  // Add / Edit modal
  dom.addProductBtn.addEventListener("click", () => openProductModal(null));
  dom.closeModalBtn.addEventListener("click", closeProductModal);
  dom.cancelModalBtn.addEventListener("click", closeProductModal);
  dom.productModalBackdrop.addEventListener("click", (e) => {
    if (e.target === dom.productModalBackdrop) closeProductModal();
  });

  dom.fieldAssetSelect.addEventListener("change", () => {
    if (dom.fieldAssetSelect.value) {
      dom.fieldImage.value = dom.fieldAssetSelect.value;
      dom.fieldImagePreview.src = dom.fieldAssetSelect.value;
    }
  });

  dom.fieldImage.addEventListener("input", () => {
    dom.fieldImagePreview.src = dom.fieldImage.value.trim() || "assets/hero-blaster.jpg";
  });

  dom.fieldImageUpload.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result || "");
      try {
        const res = await fetch("/api/upload", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ filename: file.name, dataUrl }),
        });
        if (res.ok) {
          const uploaded = await res.json();
          dom.fieldImage.value = uploaded.path;
          dom.fieldImagePreview.src = uploaded.path;
          await loadAssetList();
          showToast(`Uploaded ${uploaded.path}`);
          return;
        }
      } catch {
        // Local server unavailable; try GitHub upload next
      }

      if (window.AuraCatalog.hasGitHubConfig()) {
        try {
          const repoPath = await window.AuraCatalog.uploadAssetToGitHub(file.name, dataUrl);
          dom.fieldImage.value = repoPath;
          dom.fieldImagePreview.src = dataUrl;
          showToast(`Uploaded ${repoPath} to GitHub!`);
          return;
        } catch (err) {
          showToast(`GitHub upload failed: ${err.message}`);
        }
      }

      dom.fieldImage.value = dataUrl;
      dom.fieldImagePreview.src = dataUrl;
      showToast("Loaded image locally");
    };
    reader.readAsDataURL(file);
  });

  dom.productModalForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const existingId = dom.editOriginalId.value.trim();
    const name = dom.fieldName.value.trim();

    let nextId = existingId || window.AuraCatalog.slugify(name);
    if (!existingId && catalog.products.some((p) => p.id === nextId)) {
      nextId = `${nextId}-${Date.now().toString().slice(-4)}`;
    }

    const existingProduct = existingId ? catalog.products.find((p) => p.id === existingId) : null;
    const updatedProduct = window.AuraCatalog.normalizeProduct({
      id: nextId,
      name,
      category: dom.fieldCategory.value,
      price: Number(dom.fieldPrice.value),
      originalPrice: dom.fieldOriginalPrice.value.trim() ? Number(dom.fieldOriginalPrice.value) : null,
      badge: dom.fieldBadge.value.trim(),
      badgeStyle: dom.fieldBadgeStyle.value,
      image: dom.fieldImage.value.trim(),
      imageFit: existingProduct?.imageFit || "cover",
      description: dom.fieldDescription.value.trim(),
      freeDelivery: dom.fieldFreeDelivery.checked,
      active: dom.fieldActive.checked,
    });

    if (existingId) {
      const idx = catalog.products.findIndex((p) => p.id === existingId);
      if (idx !== -1) catalog.products[idx] = updatedProduct;
    } else {
      catalog.products.push(updatedProduct);
    }

    closeProductModal();
    await persistCatalog(existingId ? `Saved "${updatedProduct.name}"` : `Added "${updatedProduct.name}"`);
  });

  // Export / Import / Reset
  dom.exportCatalogBtn.addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(catalog, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "catalog.json";
    a.click();
    URL.revokeObjectURL(url);
    showToast("Downloaded catalog.json");
  });

  dom.importCatalogInput.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      catalog = window.AuraCatalog.normalizeCatalog(parsed);
      renderSettings();
      await persistCatalog("Imported catalog.json!");
    } catch {
      showToast("Invalid JSON file");
    } finally {
      e.target.value = "";
    }
  });

  dom.resetCatalogBtn.addEventListener("click", async () => {
    if (!confirm("Reset all products, prices, and settings back to Aura Win defaults?")) return;
    const result = await window.AuraCatalog.resetCatalog();
    catalog = result.data;
    renderSettings();
    updateSaveStatusPill(result);
    renderKpis();
    renderRows();
    showToast("Catalog reset to defaults");
  });

  // GitHub Repo Sync handlers
  dom.githubSyncForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    let cfg = window.AuraCatalog.saveGitHubConfig({
      owner: dom.ghOwner.value,
      repo: dom.ghRepo.value,
      branch: dom.ghBranch.value,
      token: dom.ghToken.value,
    });
    if (!window.AuraCatalog.hasGitHubConfig(cfg)) {
      renderGitHubStatus("Enter Owner, Repo & Token");
      showGitHubFeedback("error", "Please fill in GitHub Username / Owner, Repository Name, and Personal Access Token.");
      showToast("Please fill in GitHub Owner, Repository, and Token.");
      return;
    }
    dom.ghConnectBtn.disabled = true;
    renderGitHubStatus("Testing connection…");
    showGitHubFeedback("info", "Checking repository access on GitHub…");
    try {
      const info = await window.AuraCatalog.testGitHubConnection(cfg);
      if (info.defaultBranch && info.defaultBranch !== cfg.branch) {
        dom.ghBranch.value = info.defaultBranch;
        cfg = window.AuraCatalog.saveGitHubConfig({ ...cfg, branch: info.defaultBranch });
      }
      renderGitHubStatus(`Connected: ${info.fullName} (${cfg.branch}) ✓`);
      if (!info.canPush) {
        showGitHubFeedback(
          "error",
          `Connected to ${info.fullName}, but this token only has read access. Update the token's Repository permission "Contents" to "Read and write".`
        );
      } else {
        showGitHubFeedback("success", `Connected to ${info.fullName} on branch "${cfg.branch}" ✓`);
      }
      showToast(`Connected to ${info.fullName}!`);
    } catch (err) {
      renderGitHubStatus("Connection failed");
      showGitHubFeedback("error", err.message);
      showToast(err.message);
    } finally {
      dom.ghConnectBtn.disabled = false;
    }
  });

  dom.ghPushNowBtn.addEventListener("click", async () => {
    const cfg = window.AuraCatalog.saveGitHubConfig({
      owner: dom.ghOwner.value,
      repo: dom.ghRepo.value,
      branch: dom.ghBranch.value,
      token: dom.ghToken.value,
    });
    if (!window.AuraCatalog.hasGitHubConfig(cfg)) {
      showGitHubFeedback("error", "Connect your GitHub repository and token first.");
      showToast("Connect your GitHub repository and token first.");
      return;
    }
    dom.ghPushNowBtn.disabled = true;
    renderGitHubStatus("Pushing catalog.json…");
    showGitHubFeedback("info", `Pushing catalog.json to ${cfg.owner}/${cfg.repo} (${cfg.branch})…`);
    try {
      await window.AuraCatalog.pushCatalogToGitHub(catalog, cfg);
      renderGitHubStatus(`Pushed to ${cfg.owner}/${cfg.repo} ✓`);
      setSyncBadge(true, "Synced to GitHub ✓");
      showGitHubFeedback("success", `Successfully committed catalog.json to ${cfg.owner}/${cfg.repo} (${cfg.branch}) ✓`);
      showToast("catalog.json pushed to GitHub!");
    } catch (err) {
      renderGitHubStatus("Push failed");
      showGitHubFeedback("error", `Push failed: ${err.message}`);
      showToast(err.message);
    } finally {
      dom.ghPushNowBtn.disabled = false;
    }
  });

  dom.ghSyncAllBtn.addEventListener("click", async () => {
    const cfg = window.AuraCatalog.saveGitHubConfig({
      owner: dom.ghOwner.value,
      repo: dom.ghRepo.value,
      branch: dom.ghBranch.value,
      token: dom.ghToken.value,
    });
    if (!window.AuraCatalog.hasGitHubConfig(cfg)) {
      showGitHubFeedback("error", "Connect your GitHub repository and token first.");
      showToast("Connect your GitHub repository and token first.");
      return;
    }
    dom.ghSyncAllBtn.disabled = true;
    dom.ghPushNowBtn.disabled = true;
    dom.ghConnectBtn.disabled = true;
    showGitHubFeedback("info", "Starting full upload of storefront files and assets/ images to GitHub…");
    try {
      const summary = await window.AuraCatalog.syncLocalProjectToGitHub(cfg, ({ index, total, path }) => {
        renderGitHubStatus(`Syncing ${index}/${total}: ${path}`);
        showGitHubFeedback("info", `Uploading ${index}/${total}: ${path}…`);
      });
      renderGitHubStatus(
        `Synced ${summary.total} files (${summary.uploaded} uploaded, ${summary.skipped} unchanged) ✓`
      );
      setSyncBadge(true, "All Files & Images Synced to GitHub ✓");
      showGitHubFeedback(
        "success",
        `Done! ${summary.uploaded} files/images uploaded to ${cfg.owner}/${cfg.repo} (${summary.skipped} unchanged). GitHub Pages will reflect updates within ~1 minute.`
      );
      showToast(`Uploaded ${summary.uploaded} files/images to GitHub!`);
    } catch (err) {
      renderGitHubStatus("Sync failed");
      showGitHubFeedback("error", `Full sync failed: ${err.message}`);
      showToast(err.message);
    } finally {
      dom.ghSyncAllBtn.disabled = false;
      dom.ghPushNowBtn.disabled = false;
      dom.ghConnectBtn.disabled = false;
    }
  });

  dom.ghDisconnectBtn.addEventListener("click", () => {
    window.AuraCatalog.clearGitHubConfig();
    populateGitHubForm();
    showGitHubFeedback(null, "");
    showToast("Disconnected GitHub Sync");
  });
}

async function unlockAndStartAdmin() {
  dom.adminLockScreen.hidden = true;
  dom.adminHeader.hidden = false;
  dom.adminMain.hidden = false;

  if (!adminInitialized) {
    adminInitialized = true;
    await initAdmin();
  }
}

function lockAdminPanel() {
  try {
    sessionStorage.removeItem(SESSION_UNLOCK_KEY);
  } catch {
    // Ignore storage errors
  }
  dom.adminHeader.hidden = true;
  dom.adminMain.hidden = true;
  dom.adminLockScreen.hidden = false;
  dom.adminPassInput.value = "";
  dom.adminPassError.textContent = "";
  dom.adminPassInput.classList.remove("is-invalid");
  dom.adminPassInput.focus();
}

async function initAdmin() {
  const { data, source } = await window.AuraCatalog.loadCatalog();
  catalog = data;
  const ghConnected = window.AuraCatalog.hasGitHubConfig();
  if (dom.ghSyncAllBtn) {
    dom.ghSyncAllBtn.hidden = source !== "server";
  }
  if (source === "server") {
    setSyncBadge(true, ghConnected ? "Synced to catalog.json + GitHub Ready ✓" : "Synced to catalog.json ✓");
  } else if (ghConnected) {
    setSyncBadge(true, "GitHub Sync Ready ✓");
  } else {
    setSyncBadge(false, "Browser mode (Export JSON or Connect GitHub)");
  }
  renderKpis();
  renderSettings();
  populateGitHubForm();
  renderRows();
  await loadAssetList();
  bindEvents();
}

function bootAdminGate() {
  dom.adminLockForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const entered = dom.adminPassInput.value.trim();
    if (entered === ADMIN_PASSCODE) {
      dom.adminPassError.textContent = "";
      dom.adminPassInput.classList.remove("is-invalid");
      try {
        sessionStorage.setItem(SESSION_UNLOCK_KEY, "1");
      } catch {
        // Ignore storage errors
      }
      await unlockAndStartAdmin();
    } else {
      dom.adminPassInput.classList.add("is-invalid");
      dom.adminPassError.textContent = "Incorrect passcode. Please try again.";
      dom.adminPassInput.value = "";
      dom.adminPassInput.focus();
    }
  });

  dom.adminPassInput.addEventListener("input", () => {
    dom.adminPassInput.classList.remove("is-invalid");
    dom.adminPassError.textContent = "";
  });

  if (dom.lockAdminBtn) {
    dom.lockAdminBtn.addEventListener("click", lockAdminPanel);
  }

  let isUnlocked = false;
  try {
    isUnlocked = sessionStorage.getItem(SESSION_UNLOCK_KEY) === "1";
  } catch {
    isUnlocked = false;
  }

  if (isUnlocked) {
    unlockAndStartAdmin();
  } else {
    dom.adminPassInput.focus();
  }
}

bootAdminGate();
