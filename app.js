/* =========================================================
   Aura Win Storefront Configuration & Logic
   ========================================================= */

// Replace with your business WhatsApp number (include country code, no '+' or spaces)
// Also editable live via admin.html (stored in catalog.json / localStorage)
let WHATSAPP_NUMBER = window.AuraCatalog.DEFAULT_CATALOG.whatsappNumber;
let UPI_ID = window.AuraCatalog.DEFAULT_CATALOG.upiId;
let UPI_NAME = window.AuraCatalog.DEFAULT_CATALOG.upiName;

// Delivery settings (editable via admin.html or catalog.json)
let DELIVERY_RATES = window.AuraCatalog.DEFAULT_CATALOG.deliveryRates;

// Product Catalog (loaded dynamically from catalog.json / localStorage, with built-in defaults)
let PRODUCTS = window.AuraCatalog.DEFAULT_CATALOG.products;

// =========================================================
// Application State
// =========================================================
const state = {
  activeCategory: "All",
  cart: loadCart(),
  deliveryRegion: "inside_kerala",
};

function loadCart() {
  try {
    const raw = localStorage.getItem("aura_win_cart_v1");
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function saveCart() {
  try {
    localStorage.setItem("aura_win_cart_v1", JSON.stringify(state.cart));
  } catch {
    // Ignore storage quota errors
  }
}

// =========================================================
// DOM References
// =========================================================
const els = {
  productGrid: document.getElementById("productGrid"),
  filterChips: document.querySelectorAll(".filter-chip"),
  headerCartBtn: document.getElementById("headerCartBtn"),
  headerCartCount: document.getElementById("headerCartCount"),
  floatingCartBtn: document.getElementById("floatingCartBtn"),
  floatingCartLabel: document.getElementById("floatingCartLabel"),
  floatingCartTotal: document.getElementById("floatingCartTotal"),
  cartBackdrop: document.getElementById("cartBackdrop"),
  cartDrawer: document.getElementById("cartDrawer"),
  closeCartBtn: document.getElementById("closeCartBtn"),
  browseFromCartBtn: document.getElementById("browseFromCartBtn"),
  cartSubtitle: document.getElementById("cartSubtitle"),
  deliveryBanner: document.getElementById("deliveryBanner"),
  deliveryBannerText: document.getElementById("deliveryBannerText"),
  deliveryProgressFill: document.getElementById("deliveryProgressFill"),
  cartEmptyState: document.getElementById("cartEmptyState"),
  cartItemsList: document.getElementById("cartItemsList"),
  cartCheckoutSection: document.getElementById("cartCheckoutSection"),
  cartSubtotal: document.getElementById("cartSubtotal"),
  cartDeliveryFee: document.getElementById("cartDeliveryFee"),
  freeDeliveryReason: document.getElementById("freeDeliveryReason"),
  cartGrandTotal: document.getElementById("cartGrandTotal"),
  regionRadios: document.querySelectorAll('input[name="deliveryRegion"]'),
  checkoutForm: document.getElementById("checkoutForm"),
  customerName: document.getElementById("customerName"),
  customerPhone: document.getElementById("customerPhone"),
  customerPlace: document.getElementById("customerPlace"),
  customerPincode: document.getElementById("customerPincode"),
  customerAddress: document.getElementById("customerAddress"),
  customerLandmark: document.getElementById("customerLandmark"),
  errorName: document.getElementById("errorName"),
  errorPhone: document.getElementById("errorPhone"),
  errorPlace: document.getElementById("errorPlace"),
  errorPincode: document.getElementById("errorPincode"),
  errorAddress: document.getElementById("errorAddress"),
  errorLandmark: document.getElementById("errorLandmark"),
  checkoutFormAlert: document.getElementById("checkoutFormAlert"),
  toast: document.getElementById("toast"),
  heroComboBtn: document.getElementById("heroComboBtn"),
  bannerComboBtn: document.getElementById("bannerComboBtn"),
  ammoSuggestionBar: document.getElementById("ammoSuggestionBar"),
  ammoBarImg: document.getElementById("ammoBarImg"),
  ammoBarTitle: document.getElementById("ammoBarTitle"),
  ammoBarAddBtn: document.getElementById("ammoBarAddBtn"),
  ammoBarCloseBtn: document.getElementById("ammoBarCloseBtn"),
  cartAmmoUpsell: document.getElementById("cartAmmoUpsell"),
  cartAmmoImg: document.getElementById("cartAmmoImg"),
  cartAmmoTitle: document.getElementById("cartAmmoTitle"),
  cartAmmoPrice: document.getElementById("cartAmmoPrice"),
  cartAmmoAddBtn: document.getElementById("cartAmmoAddBtn"),
  toggleUpiBtn: document.getElementById("toggleUpiBtn"),
  upiPaymentPanel: document.getElementById("upiPaymentPanel"),
  upiPanelBadge: document.getElementById("upiPanelBadge"),
  upiPayAmount: document.getElementById("upiPayAmount"),
  upiQrMerchant: document.getElementById("upiQrMerchant"),
  upiQrAmountTag: document.getElementById("upiQrAmountTag"),
  upiDynamicQr: document.getElementById("upiDynamicQr"),
  upiQrSubId: document.getElementById("upiQrSubId"),
  upiPanelNote: document.getElementById("upiPanelNote"),
  upiMerchantName: document.getElementById("upiMerchantName"),
  upiIdText: document.getElementById("upiIdText"),
  copyUpiBtn: document.getElementById("copyUpiBtn"),
  upiDeepLinkBtn: document.getElementById("upiDeepLinkBtn"),
  whatsappFallbackLink: document.getElementById("whatsappFallbackLink"),
  yearSpan: document.getElementById("yearSpan"),
};

// =========================================================
// Formatting & Calculations
// =========================================================
function formatINR(amount) {
  return `₹${Number(amount).toLocaleString("en-IN")}`;
}

function getCartEntries() {
  return Object.entries(state.cart)
    .map(([id, qty]) => {
      const product = PRODUCTS.find((p) => p.id === id);
      if (!product || product.active === false || qty <= 0) return null;
      return { product, qty, lineTotal: product.price * qty };
    })
    .filter(Boolean);
}

function calculateTotals() {
  const entries = getCartEntries();
  const itemCount = entries.reduce((sum, entry) => sum + entry.qty, 0);
  const subtotal = entries.reduce((sum, entry) => sum + entry.lineTotal, 0);

  const hasFreeDeliveryCombo = entries.some(
    (entry) => entry.product.freeDelivery || entry.product.category === "Combos"
  );
  const isInsideKerala = state.deliveryRegion === "inside_kerala";
  const isFreeDelivery = entries.length > 0 && hasFreeDeliveryCombo && isInsideKerala;

  const regionConfig = DELIVERY_RATES[state.deliveryRegion] || DELIVERY_RATES.inside_kerala;
  const deliveryFee = entries.length === 0 ? 0 : isFreeDelivery ? 0 : regionConfig.fee;
  const grandTotal = subtotal + deliveryFee;

  let freeReason = "";
  if (isFreeDelivery) {
    freeReason = "Free Kerala Delivery (Combo applied)";
  } else if (entries.length > 0 && hasFreeDeliveryCombo && !isInsideKerala) {
    freeReason = "Combo Free Delivery is Inside Kerala only";
  }

  return {
    entries,
    itemCount,
    subtotal,
    deliveryFee,
    grandTotal,
    isFreeDelivery,
    hasFreeDeliveryCombo,
    isInsideKerala,
    freeReason,
    regionConfig,
  };
}

// =========================================================
// Rendering: Product Grid & Filters
// =========================================================
function getActiveProducts() {
  return PRODUCTS.filter((p) => p.active !== false);
}

function updateCategoryCounts() {
  const activeProducts = getActiveProducts();
  const counts = {
    All: activeProducts.length,
    "Gel Blasters": activeProducts.filter((p) => p.category === "Gel Blasters").length,
    Combos: activeProducts.filter((p) => p.category === "Combos").length,
    "Accessories & Toys": activeProducts.filter((p) => p.category === "Accessories & Toys").length,
  };

  Object.entries(counts).forEach(([cat, count]) => {
    const el = document.querySelector(`[data-count-for="${cat}"]`);
    if (el) el.textContent = String(count);
  });
}

function setCategory(category) {
  state.activeCategory = category;
  els.filterChips.forEach((chip) => {
    const isMatch = chip.dataset.category === category;
    chip.classList.toggle("is-active", isMatch);
    chip.setAttribute("aria-selected", String(isMatch));
  });
  renderProducts();
}

function renderProducts() {
  const activeProducts = getActiveProducts();
  const visibleProducts =
    state.activeCategory === "All"
      ? activeProducts
      : activeProducts.filter((p) => p.category === state.activeCategory);

  els.productGrid.innerHTML = visibleProducts
    .map((product) => {
      const qtyInCart = state.cart[product.id] || 0;
      const badgeClass =
        product.badgeStyle === "free"
          ? "product-badge product-badge--free"
          : product.badgeStyle === "hot"
          ? "product-badge product-badge--hot"
          : "product-badge";

      const actionMarkup =
        qtyInCart > 0
          ? `
            <div class="card-qty-stepper" aria-label="Quantity in cart for ${escapeHtml(product.name)}">
              <button type="button" data-action="decrease" data-id="${product.id}" aria-label="Decrease quantity">−</button>
              <span>${qtyInCart}</span>
              <button type="button" data-action="increase" data-id="${product.id}" aria-label="Increase quantity">+</button>
            </div>
          `
          : `
            <button type="button" class="card-add-btn" data-action="add" data-id="${product.id}">
              Add to Cart
            </button>
          `;

      return `
        <article class="product-card" data-product-id="${product.id}">
          <div class="product-card__media">
            <img
              src="${product.image}"
              alt="${escapeHtml(product.name)}"
              class="product-card__img${product.imageFit === "contain" ? " product-card__img--contain" : ""}"
              decoding="async"
            />
            ${product.badge ? `<span class="${badgeClass}">${escapeHtml(product.badge)}</span>` : ""}
          </div>
          <div class="product-card__body">
            <span class="product-card__cat">${escapeHtml(product.category)}</span>
            <h3 class="product-card__title">${escapeHtml(product.name)}</h3>
            <p class="product-card__desc">${escapeHtml(product.description)}</p>
            <div class="product-card__footer">
              <div class="price-group">
                <span class="price-current">${formatINR(product.price)}</span>
                ${
                  product.originalPrice
                    ? `<span class="price-original">${formatINR(product.originalPrice)}</span>`
                    : ""
                }
              </div>
              ${actionMarkup}
            </div>
          </div>
        </article>
      `;
    })
    .join("");
}

// =========================================================
// Rendering: Cart Drawer & Floating Bar
// =========================================================
function renderCart() {
  const {
    entries,
    itemCount,
    subtotal,
    deliveryFee,
    grandTotal,
    isFreeDelivery,
    hasFreeDeliveryCombo,
    isInsideKerala,
    freeReason,
  } = calculateTotals();

  // Header & floating badges
  els.headerCartCount.textContent = String(itemCount);
  els.floatingCartLabel.textContent = `${itemCount} ${itemCount === 1 ? "Item" : "Items"}`;
  els.floatingCartTotal.textContent = formatINR(itemCount > 0 ? grandTotal : 0);
  els.cartSubtitle.textContent = `${itemCount} ${itemCount === 1 ? "item" : "items"} selected`;

  // Free delivery banner
  if (entries.length === 0) {
    els.deliveryBanner.classList.remove("is-free");
    els.deliveryBannerText.textContent =
      "Combos include FREE ₹0 Delivery inside Kerala!";
    els.deliveryProgressFill.style.width = "0%";
  } else if (isFreeDelivery) {
    els.deliveryBanner.classList.add("is-free");
    els.deliveryBannerText.textContent = "🎉 You unlocked FREE Kerala Delivery (Combo applied)!";
    els.deliveryProgressFill.style.width = "100%";
  } else if (hasFreeDeliveryCombo && !isInsideKerala) {
    els.deliveryBanner.classList.remove("is-free");
    els.deliveryBannerText.textContent =
      "Combo Free Delivery applies Inside Kerala only (+₹70 Outside Kerala).";
    els.deliveryProgressFill.style.width = "0%";
  } else {
    els.deliveryBanner.classList.remove("is-free");
    els.deliveryBannerText.textContent =
      "Tip: All Combos include FREE Delivery inside Kerala!";
    els.deliveryProgressFill.style.width = "0%";
  }

  // Empty vs filled states
  const isEmpty = entries.length === 0;
  els.cartEmptyState.hidden = !isEmpty;
  els.cartItemsList.hidden = isEmpty;
  els.cartCheckoutSection.hidden = isEmpty;

  if (!isEmpty) {
    els.cartItemsList.innerHTML = entries
      .map(
        ({ product, qty, lineTotal }) => `
        <li class="cart-item">
          <img src="${product.image}" alt="${escapeHtml(product.name)}" class="cart-item__img" />
          <div class="cart-item__info">
            <div class="cart-item__top">
              <h4 class="cart-item__title">${escapeHtml(product.name)}</h4>
              <button
                type="button"
                class="cart-item__remove"
                data-action="remove"
                data-id="${product.id}"
                aria-label="Remove ${escapeHtml(product.name)}"
              >
                Remove
              </button>
            </div>
            <div class="cart-item__meta">
              <div class="cart-item__price">
                ${formatINR(product.price)} × ${qty} = <strong>${formatINR(lineTotal)}</strong>
              </div>
              <div class="qty-control">
                <button type="button" data-action="decrease" data-id="${product.id}" aria-label="Decrease quantity">−</button>
                <span>${qty}</span>
                <button type="button" data-action="increase" data-id="${product.id}" aria-label="Increase quantity">+</button>
              </div>
            </div>
          </div>
        </li>
      `
      )
      .join("");
  }

  els.cartSubtotal.textContent = formatINR(subtotal);
  els.cartDeliveryFee.textContent = isFreeDelivery ? "FREE (₹0)" : formatINR(deliveryFee);
  els.cartDeliveryFee.style.color = isFreeDelivery ? "var(--accent-emerald)" : "";
  els.freeDeliveryReason.textContent = freeReason;
  els.freeDeliveryReason.style.color = isFreeDelivery
    ? "var(--accent-emerald)"
    : "var(--text-secondary)";
  els.cartGrandTotal.textContent = formatINR(grandTotal);

  updateUpiPaymentUI(grandTotal);
  renderAmmoUpsells();
}

function buildUpiPaymentUri(grandTotal) {
  const amount = Number(grandTotal) > 0 ? Number(grandTotal).toFixed(2).replace(/\.00$/, "") : "0";
  return (
    `upi://pay?pa=${encodeURIComponent(UPI_ID)}` +
    `&pn=${encodeURIComponent(UPI_NAME)}` +
    `&am=${encodeURIComponent(amount)}` +
    `&cu=INR` +
    `&tn=${encodeURIComponent("Aura Win Order")}`
  );
}

function updateUpiPaymentUI(grandTotal) {
  if (!els.upiPaymentPanel) return;
  const formatted = formatINR(grandTotal);
  const upiUri = buildUpiPaymentUri(grandTotal);

  if (els.upiPayAmount) els.upiPayAmount.textContent = `Pay ${formatted}`;
  if (els.upiMerchantName) els.upiMerchantName.textContent = UPI_NAME;
  if (els.upiIdText) els.upiIdText.textContent = UPI_ID;
  if (els.upiQrMerchant) els.upiQrMerchant.textContent = UPI_NAME;
  if (els.upiQrAmountTag) els.upiQrAmountTag.textContent = formatted;
  if (els.upiQrSubId) els.upiQrSubId.textContent = UPI_ID;

  if (els.upiDynamicQr && window.AuraQR && Number(grandTotal) > 0) {
    try {
      els.upiDynamicQr.innerHTML = window.AuraQR.renderSvg(
        upiUri,
        `Scan to pay ${formatted} to ${UPI_NAME} (${UPI_ID})`
      );
      els.upiDynamicQr.dataset.upiUri = upiUri;
    } catch {
      // Keep fallback static QR image
    }
  }

  if (els.upiDeepLinkBtn) {
    els.upiDeepLinkBtn.href = upiUri;
    els.upiDeepLinkBtn.textContent = `Pay ${formatted} via UPI App`;
  }
}

// =========================================================
// Smart Blaster -> Ammo Suggestion Logic
// =========================================================
function isGunProduct(product) {
  if (!product) return false;
  if (product.category === "Gel Blasters") return true;
  return /blaster|mp5|mp7|m416/i.test(`${product.id} ${product.name}`);
}

function getAmmoProduct() {
  return PRODUCTS.find(
    (p) => p.active !== false && (p.id === "gel-ammo-pack" || /ammo/i.test(`${p.id} ${p.name}`))
  );
}

function getAmmoUpsellState() {
  const entries = getCartEntries();
  const ammoProduct = getAmmoProduct();
  if (!ammoProduct) return { shouldSuggest: false, ammoProduct: null };
  const hasGunInCart = entries.some((entry) => isGunProduct(entry.product));
  const hasAmmoInCart = (state.cart[ammoProduct.id] || 0) > 0;
  return {
    shouldSuggest: hasGunInCart && !hasAmmoInCart,
    ammoProduct,
  };
}

let ammoBarTimer = null;
function hideAmmoSuggestionBar() {
  if (els.ammoSuggestionBar) {
    els.ammoSuggestionBar.hidden = true;
  }
  clearTimeout(ammoBarTimer);
}

function showAmmoSuggestionBar(ammoProduct, addedProductName) {
  if (!els.ammoSuggestionBar || !ammoProduct) return;
  const kickerEl = els.ammoSuggestionBar.querySelector(".ammo-upsell-kicker");
  if (kickerEl) {
    kickerEl.textContent = addedProductName
      ? `ADDED ${addedProductName.toUpperCase()} • NEED AMMO?`
      : "NEED EXTRA AMMO?";
  }
  els.ammoBarImg.src = ammoProduct.image;
  els.ammoBarImg.alt = ammoProduct.name;
  els.ammoBarTitle.textContent = `${ammoProduct.name} — ${formatINR(ammoProduct.price)}`;
  els.ammoSuggestionBar.hidden = false;
  clearTimeout(ammoBarTimer);
  ammoBarTimer = setTimeout(() => {
    hideAmmoSuggestionBar();
  }, 7000);
}

function renderAmmoUpsells() {
  const { shouldSuggest, ammoProduct } = getAmmoUpsellState();
  if (!shouldSuggest) {
    if (els.cartAmmoUpsell) els.cartAmmoUpsell.hidden = true;
    hideAmmoSuggestionBar();
    return;
  }

  if (els.cartAmmoUpsell) {
    els.cartAmmoUpsell.hidden = false;
    els.cartAmmoImg.src = ammoProduct.image;
    els.cartAmmoImg.alt = ammoProduct.name;
    els.cartAmmoTitle.textContent = ammoProduct.name;
    els.cartAmmoPrice.textContent = `Add extra eco-safe beads for ${formatINR(ammoProduct.price)}`;
  }
}

// =========================================================
// Cart Mutations
// =========================================================
function addToCart(productId, showFeedback = true) {
  const product = PRODUCTS.find((p) => p.id === productId);
  if (!product) return;
  state.cart[productId] = (state.cart[productId] || 0) + 1;
  saveCart();
  renderProducts();
  renderCart();

  const { shouldSuggest, ammoProduct } = getAmmoUpsellState();
  const showedAmmoPrompt = isGunProduct(product) && shouldSuggest;
  if (showedAmmoPrompt) {
    showAmmoSuggestionBar(ammoProduct, product.name);
  }

  if (showFeedback && !showedAmmoPrompt) {
    showToast(`Added "${product.name}" to cart`);
  }
}

function updateQuantity(productId, delta) {
  const current = state.cart[productId] || 0;
  const next = current + delta;
  if (next <= 0) {
    delete state.cart[productId];
  } else {
    state.cart[productId] = next;
  }
  saveCart();
  renderProducts();
  renderCart();
}

function removeFromCart(productId) {
  delete state.cart[productId];
  saveCart();
  renderProducts();
  renderCart();
}

// =========================================================
// Drawer & Toast Controls
// =========================================================
function openCartDrawer() {
  els.cartBackdrop.classList.add("is-open");
  els.cartDrawer.classList.add("is-open");
  els.cartDrawer.setAttribute("aria-hidden", "false");
  els.cartBackdrop.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
}

function closeCartDrawer() {
  els.cartBackdrop.classList.remove("is-open");
  els.cartDrawer.classList.remove("is-open");
  els.cartDrawer.setAttribute("aria-hidden", "true");
  els.cartBackdrop.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
}

let toastTimer = null;
function showToast(message) {
  els.toast.textContent = message;
  els.toast.classList.add("is-visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    els.toast.classList.remove("is-visible");
  }, 2200);
}

// =========================================================
// WhatsApp Checkout Validation & Formatting
// =========================================================
function clearFormErrors() {
  els.checkoutFormAlert.textContent = "";
  [
    [els.customerName, els.errorName],
    [els.customerPhone, els.errorPhone],
    [els.customerPlace, els.errorPlace],
    [els.customerPincode, els.errorPincode],
    [els.customerAddress, els.errorAddress],
    [els.customerLandmark, els.errorLandmark],
  ].forEach(([input, errorEl]) => {
    input.classList.remove("is-invalid");
    errorEl.textContent = "";
  });
}

function validateCheckoutForm() {
  clearFormErrors();
  const { entries } = calculateTotals();

  if (entries.length === 0) {
    els.checkoutFormAlert.textContent = "Please add at least one item to your cart before ordering.";
    return false;
  }

  let firstInvalid = null;

  const name = els.customerName.value.trim();
  if (name.length < 2) {
    els.customerName.classList.add("is-invalid");
    els.errorName.textContent = "Please enter your full name.";
    firstInvalid = firstInvalid || els.customerName;
  }

  const rawPhone = els.customerPhone.value.trim();
  const digitsOnly = rawPhone.replace(/\D/g, "");
  if (digitsOnly.length < 10) {
    els.customerPhone.classList.add("is-invalid");
    els.errorPhone.textContent = "Please enter a valid 10-digit phone number.";
    firstInvalid = firstInvalid || els.customerPhone;
  }

  const place = els.customerPlace.value.trim();
  if (place.length < 2) {
    els.customerPlace.classList.add("is-invalid");
    els.errorPlace.textContent = "Please enter your place / city.";
    firstInvalid = firstInvalid || els.customerPlace;
  }

  const pincode = els.customerPincode.value.trim().replace(/\D/g, "");
  if (!/^\d{6}$/.test(pincode)) {
    els.customerPincode.classList.add("is-invalid");
    els.errorPincode.textContent = "Enter a valid 6-digit pincode.";
    firstInvalid = firstInvalid || els.customerPincode;
  }

  const address = els.customerAddress.value.trim();
  if (address.length < 5) {
    els.customerAddress.classList.add("is-invalid");
    els.errorAddress.textContent = "Please enter your house/street address.";
    firstInvalid = firstInvalid || els.customerAddress;
  }

  const landmark = els.customerLandmark.value.trim();
  if (landmark.length < 3) {
    els.customerLandmark.classList.add("is-invalid");
    els.errorLandmark.textContent = "Please enter a nearby landmark.";
    firstInvalid = firstInvalid || els.customerLandmark;
  }

  if (firstInvalid) {
    firstInvalid.focus();
    return false;
  }

  return true;
}

function buildWhatsAppOrderMessage() {
  const {
    entries,
    subtotal,
    deliveryFee,
    grandTotal,
    isFreeDelivery,
    freeReason,
    regionConfig,
  } = calculateTotals();

  const name = els.customerName.value.trim();
  const phone = els.customerPhone.value.trim();
  const place = els.customerPlace.value.trim();
  const pincode = els.customerPincode.value.trim().replace(/\D/g, "");
  const address = els.customerAddress.value.trim();
  const landmark = els.customerLandmark.value.trim();

  const itemLines = entries
    .map(
      ({ product, qty, lineTotal }, idx) =>
        `${idx + 1}. ${product.name} × ${qty} : ${formatINR(lineTotal)}`
    )
    .join("\n");

  const deliveryValue = isFreeDelivery
    ? `FREE (₹0) [${freeReason}]`
    : `${formatINR(deliveryFee)} (${regionConfig.label})`;

  const upiUri = buildUpiPaymentUri(grandTotal);

  return [
    "*AURA WIN — ORDER & SHIPPING LABEL*",
    "================================",
    "*ORDER ITEMS*",
    itemLines,
    "",
    "*BILLING*",
    `Subtotal    : ${formatINR(subtotal)}`,
    `Delivery    : ${deliveryValue}`,
    `Grand Total : ${formatINR(grandTotal)}`,
    `Region      : ${regionConfig.label}`,
    "",
    "*UPI PAYMENT*",
    `UPI ID      : ${UPI_ID}`,
    `Pay Amount  : ${formatINR(grandTotal)}`,
    `UPI Link    : ${upiUri}`,
    "",
    "*SHIPPING LABEL*",
    `Name     : ${name}`,
    `Phone    : ${phone}`,
    `Place    : ${place}`,
    `Address  : ${address}`,
    `Landmark : ${landmark}`,
    `Pincode  : ${pincode}`,
    "================================",
    "Please confirm my order!",
  ].join("\n");
}

function handleCheckoutSubmit(event) {
  event.preventDefault();
  if (!validateCheckoutForm()) return;

  const { grandTotal } = calculateTotals();
  const message = buildWhatsAppOrderMessage();
  const cleanNumber = WHATSAPP_NUMBER.replace(/\D/g, "");
  const whatsappUrl = `https://wa.me/${cleanNumber}?text=${encodeURIComponent(message)}`;

  window.open(whatsappUrl, "_blank", "noopener,noreferrer");

  if (els.upiPaymentPanel) {
    updateUpiPaymentUI(grandTotal);
    if (els.upiPanelBadge) els.upiPanelBadge.textContent = "ORDER LABEL READY • SCAN & PAY";
    if (els.upiPanelNote) {
      els.upiPanelNote.textContent = `Your order label has been prepared for WhatsApp. Scan the QR or tap below to pay ${formatINR(grandTotal)} via UPI.`;
    }
    if (els.whatsappFallbackLink) {
      els.whatsappFallbackLink.href = whatsappUrl;
      els.whatsappFallbackLink.hidden = false;
    }
    els.upiPaymentPanel.hidden = false;
    if (els.toggleUpiBtn) els.toggleUpiBtn.textContent = "Hide UPI QR Scanner";
    els.upiPaymentPanel.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
}

// =========================================================
// Helpers & Event Binding
// =========================================================
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function bindEvents() {
  // Category filter chips
  els.filterChips.forEach((chip) => {
    chip.addEventListener("click", () => setCategory(chip.dataset.category));
  });

  // Header nav combo link
  document.querySelectorAll("[data-filter-link]").forEach((link) => {
    link.addEventListener("click", () => {
      setCategory(link.dataset.filterLink);
    });
  });

  // Hero / Banner combo buttons
  [els.heroComboBtn, els.bannerComboBtn].forEach((btn) => {
    if (!btn) return;
    btn.addEventListener("click", () => {
      setCategory("Combos");
      document.getElementById("catalog").scrollIntoView({ behavior: "smooth" });
    });
  });

  // Product grid action delegation
  els.productGrid.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-action]");
    if (!btn) return;
    const { action, id } = btn.dataset;
    if (action === "add") addToCart(id);
    if (action === "increase") updateQuantity(id, 1);
    if (action === "decrease") updateQuantity(id, -1);
  });

  // Cart items action delegation
  els.cartItemsList.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-action]");
    if (!btn) return;
    const { action, id } = btn.dataset;
    if (action === "increase") updateQuantity(id, 1);
    if (action === "decrease") updateQuantity(id, -1);
    if (action === "remove") removeFromCart(id);
  });

  // Delivery region radio change
  els.regionRadios.forEach((radio) => {
    radio.addEventListener("change", (e) => {
      state.deliveryRegion = e.target.value;
      renderCart();
    });
  });

  // Drawer open/close
  els.headerCartBtn.addEventListener("click", openCartDrawer);
  els.floatingCartBtn.addEventListener("click", openCartDrawer);
  els.closeCartBtn.addEventListener("click", closeCartDrawer);
  els.cartBackdrop.addEventListener("click", closeCartDrawer);
  els.browseFromCartBtn.addEventListener("click", () => {
    closeCartDrawer();
    document.getElementById("catalog").scrollIntoView({ behavior: "smooth" });
  });

  // Smart Ammo Upsell buttons
  [els.ammoBarAddBtn, els.cartAmmoAddBtn].forEach((btn) => {
    if (!btn) return;
    btn.addEventListener("click", () => {
      const ammo = getAmmoProduct();
      if (ammo) {
        addToCart(ammo.id);
        hideAmmoSuggestionBar();
      }
    });
  });

  if (els.ammoBarCloseBtn) {
    els.ammoBarCloseBtn.addEventListener("click", hideAmmoSuggestionBar);
  }

  if (els.toggleUpiBtn && els.upiPaymentPanel) {
    els.toggleUpiBtn.addEventListener("click", () => {
      const nextHidden = !els.upiPaymentPanel.hidden;
      els.upiPaymentPanel.hidden = nextHidden;
      els.toggleUpiBtn.textContent = nextHidden ? "Show UPI QR Scanner" : "Hide UPI QR Scanner";
      if (!nextHidden) {
        els.upiPaymentPanel.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    });
  }

  if (els.copyUpiBtn) {
    els.copyUpiBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(UPI_ID);
        showToast(`Copied UPI ID: ${UPI_ID}`);
      } catch {
        showToast(`UPI ID: ${UPI_ID}`);
      }
    });
  }

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && els.cartDrawer.classList.contains("is-open")) {
      closeCartDrawer();
    }
  });

  // Checkout submit
  els.checkoutForm.addEventListener("submit", handleCheckoutSubmit);

  // Live error clearing while typing
  [
    els.customerName,
    els.customerPhone,
    els.customerPlace,
    els.customerPincode,
    els.customerAddress,
    els.customerLandmark,
  ].forEach((input) => {
    input.addEventListener("input", () => {
      if (input.classList.contains("is-invalid")) {
        input.classList.remove("is-invalid");
      }
      els.checkoutFormAlert.textContent = "";
    });
  });
}

// =========================================================
// Initialize
// =========================================================
function applyCatalogData(catalogData) {
  WHATSAPP_NUMBER = catalogData.whatsappNumber;
  UPI_ID = catalogData.upiId || UPI_ID;
  UPI_NAME = catalogData.upiName || UPI_NAME;
  DELIVERY_RATES = catalogData.deliveryRates;
  PRODUCTS = catalogData.products;
  window.AuraCatalog.applyTheme(catalogData.theme);

  const insideFeeEl = document.getElementById("regionInsideFee");
  const outsideFeeEl = document.getElementById("regionOutsideFee");
  if (insideFeeEl) insideFeeEl.textContent = `+${formatINR(DELIVERY_RATES.inside_kerala.fee)}`;
  if (outsideFeeEl) outsideFeeEl.textContent = `+${formatINR(DELIVERY_RATES.outside_kerala.fee)}`;

  updateCategoryCounts();
  renderProducts();
  renderCart();
}

async function init() {
  if (els.yearSpan) {
    els.yearSpan.textContent = String(new Date().getFullYear());
  }
  const { data } = await window.AuraCatalog.loadCatalog();
  applyCatalogData(data);
  bindEvents();

  window.addEventListener("storage", async (e) => {
    if (e.key === "aura_win_catalog_v1") {
      const updated = await window.AuraCatalog.loadCatalog();
      applyCatalogData(updated.data);
    }
  });
}

init();
