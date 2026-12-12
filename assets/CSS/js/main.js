// ==========================================
// 1. КОНСТАНТИ STORAGE ТА СТАНУ КАТАЛОГУ
// ==========================================
const THEME_STORAGE_KEY = "techshop_theme";
const CART_STORAGE_KEY = "techshop_cart";
const FAVORITES_STORAGE_KEY = "techshop_favorites";
const DRAFT_ORDER_KEY = "techshop_order_draft";

const CATALOG_DEFAULTS = Object.freeze({
  q: "",
  category: "all",
  sort: "default",
  page: 1
});

const ALLOWED_SORTS = ["default", "price_asc", "price_desc", "title_asc", "rating_desc"];
const PRODUCTS_PER_PAGE = 6;
const MAX_QUERY_LENGTH = 50;

let allProducts = [];
let catalogState = { ...CATALOG_DEFAULTS };
let cart = loadCartFromStorage();
let favoriteProductIds = loadFavoritesFromStorage();

const fallbackProducts = [
  {
    id: 1,
    title: "Ноутбук Apple MacBook Pro 16",
    price: 1299,
    category: "electronics",
    rating: { rate: 4.9, count: 120 },
    image: "https://placehold.co/300x200/e0e7ff/1f2937?text=MacBook+Pro"
  },
  {
    id: 2,
    title: "Смартфон Samsung Galaxy S24",
    price: 899,
    category: "electronics",
    rating: { rate: 4.7, count: 95 },
    image: "https://placehold.co/300x200/e0e7ff/1f2937?text=Galaxy+S24"
  },
  {
    id: 3,
    title: "Навушники Sony WH-1000XM5",
    price: 349,
    category: "electronics",
    rating: { rate: 4.8, count: 210 },
    image: "https://placehold.co/300x200/e0e7ff/1f2937?text=Sony+XM5"
  },
  {
    id: 4,
    title: "Механічна клавіатура Keychron K2",
    price: 119,
    category: "electronics",
    rating: { rate: 4.6, count: 64 },
    image: "https://placehold.co/300x200/e0e7ff/1f2937?text=Keychron+K2"
  },
  {
    id: 5,
    title: "Смарт-годинник Garmin Fenix 7",
    price: 699,
    category: "electronics",
    rating: { rate: 4.8, count: 80 },
    image: "https://placehold.co/300x200/e0e7ff/1f2937?text=Garmin+Fenix+7"
  },
  {
    id: 6,
    title: "Монітор LG UltraGear 27",
    price: 399,
    category: "electronics",
    rating: { rate: 4.5, count: 52 },
    image: "https://placehold.co/300x200/e0e7ff/1f2937?text=LG+UltraGear+27"
  },
  {
    id: 7,
    title: "Портативний SSD Samsung T7 1TB",
    price: 109,
    category: "electronics",
    rating: { rate: 4.7, count: 140 },
    image: "https://placehold.co/300x200/e0e7ff/1f2937?text=Samsung+T7"
  }
];

const searchInput = document.getElementById("searchInput");
const categorySelect = document.getElementById("categorySelect");
const sortSelect = document.getElementById("sortSelect");
const resetFiltersBtn = document.getElementById("resetFiltersBtn");
const shareLinkBtn = document.getElementById("shareLinkBtn");
const paginationContainer = document.getElementById("pagination");
const catalogInfo = document.getElementById("catalogInfo");

// ==========================================
// 2. ПЕРЕМИКАЧ ТЕМИ (DARK / LIGHT) У localStorage
// ==========================================
const themeToggleBtn = document.getElementById("themeToggleBtn");

function applyTheme(themeName) {
  const themeIcon = themeToggleBtn?.querySelector(".theme-icon");
  const themeText = themeToggleBtn?.querySelector(".theme-text");

  document.documentElement.classList.remove("dark-theme-preload");

  if (themeName === "dark") {
    document.body.classList.add("dark-theme");
    if (themeIcon) themeIcon.setAttribute("data-lucide", "sun");
    if (themeText) themeText.textContent = "Світла тема";
  } else {
    document.body.classList.remove("dark-theme");
    if (themeIcon) themeIcon.setAttribute("data-lucide", "moon");
    if (themeText) themeText.textContent = "Темна тема";
  }

  if (typeof refreshIcons === "function") {
    refreshIcons();
  }
}

function initTheme() {
  const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
  if (savedTheme) {
    applyTheme(savedTheme);
  } else {
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    applyTheme(prefersDark ? "dark" : "light");
  }
}

if (themeToggleBtn) {
  themeToggleBtn.addEventListener("click", () => {
    const isCurrentlyDark = document.body.classList.contains("dark-theme");
    const newTheme = isCurrentlyDark ? "light" : "dark";
    applyTheme(newTheme);
    localStorage.setItem(THEME_STORAGE_KEY, newTheme);
  });
}

initTheme();

// ==========================================
// 3. URLSearchParams ТА ВАЛІДАЦІЯ СТАНУ
// ==========================================
function readStateFromURL() {
  const params = new URLSearchParams(window.location.search);

  const q = (params.get("q") || "").trim().slice(0, MAX_QUERY_LENGTH);
  const category = params.get("category") || CATALOG_DEFAULTS.category;

  const rawSort = params.get("sort");
  const sort = ALLOWED_SORTS.includes(rawSort) ? rawSort : CATALOG_DEFAULTS.sort;

  const rawPage = Number.parseInt(params.get("page"), 10);
  const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : CATALOG_DEFAULTS.page;

  return { q, category, sort, page };
}

function getAvailableCategories(products) {
  return [...new Set(products.map((product) => product.category))];
}

function validateCategory(category) {
  const categories = getAvailableCategories(allProducts);
  return categories.includes(category) ? category : CATALOG_DEFAULTS.category;
}

function populateCategorySelect(products) {
  if (!categorySelect) return;

  const categories = getAvailableCategories(products);
  categorySelect.innerHTML = '<option value="all">Усі категорії</option>';

  categories.forEach((category) => {
    const option = document.createElement("option");
    option.value = category;
    option.textContent = category.charAt(0).toUpperCase() + category.slice(1);
    categorySelect.append(option);
  });
}

// ==========================================
// 4. HISTORY API (pushState / replaceState / popstate)
// ==========================================
function buildCatalogURL(state) {
  const url = new URL(window.location.href);
  const params = new URLSearchParams();

  if (state.q) params.set("q", state.q);
  if (state.category !== CATALOG_DEFAULTS.category) params.set("category", state.category);
  if (state.sort !== CATALOG_DEFAULTS.sort) params.set("sort", state.sort);
  if (state.page !== CATALOG_DEFAULTS.page) params.set("page", String(state.page));

  url.search = params.toString();
  return url;
}

function syncURL(mode = "push") {
  const newURL = buildCatalogURL(catalogState);
  if (newURL.href === window.location.href) return;

  const stateSnapshot = { ...catalogState };
  if (mode === "replace") {
    history.replaceState(stateSnapshot, "", newURL);
  } else {
    history.pushState(stateSnapshot, "", newURL);
  }
}

window.addEventListener("popstate", (event) => {
  console.log("popstate → history.state:", event.state);
  catalogState = readStateFromURL();
  catalogState.category = validateCategory(catalogState.category);
  applyStateToControls();
  updateCatalog();
});

// ==========================================
// 5. КОНВЕЄР: ФІЛЬТРАЦІЯ → СОРТУВАННЯ → ПАГІНАЦІЯ
// ==========================================
function filterProducts(products, { q, category }) {
  const normalizedQuery = q.toLowerCase();

  return products.filter((product) => {
    const matchesQuery = product.title.toLowerCase().includes(normalizedQuery);
    const matchesCategory = category === "all" || product.category === category;
    return matchesQuery && matchesCategory;
  });
}

function sortProducts(products, sort) {
  const sorted = [...products];

  switch (sort) {
    case "price_asc":
      return sorted.sort((a, b) => a.price - b.price);
    case "price_desc":
      return sorted.sort((a, b) => b.price - a.price);
    case "title_asc":
      return sorted.sort((a, b) => a.title.localeCompare(b.title));
    case "rating_desc":
      return sorted.sort((a, b) => (b.rating?.rate ?? 0) - (a.rating?.rate ?? 0));
    default:
      return sorted;
  }
}

function paginateProducts(products, page, perPage) {
  const totalItems = products.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / perPage));
  const currentPage = Math.min(Math.max(page, 1), totalPages);

  const startIndex = (currentPage - 1) * perPage;
  const endIndex = startIndex + perPage;

  return {
    items: products.slice(startIndex, endIndex),
    totalItems,
    totalPages,
    currentPage,
    startIndex
  };
}

function renderCatalogInfo(totalItems, startIndex, shownCount) {
  if (!catalogInfo) return;

  if (totalItems === 0) {
    catalogInfo.textContent = catalogState.q
      ? `За запитом «${catalogState.q}» нічого не знайдено`
      : "У цій категорії поки немає товарів";
    return;
  }

  const from = startIndex + 1;
  const to = startIndex + shownCount;
  catalogInfo.textContent = `Показано ${from}–${to} з ${totalItems} товарів`;
}

function renderPagination(currentPage, totalPages) {
  if (!paginationContainer) return;

  if (totalPages <= 1) {
    paginationContainer.innerHTML = "";
    return;
  }

  const pageNumbers = Array.from({ length: totalPages }, (_, index) => index + 1);

  paginationContainer.innerHTML = `
    <button type="button" class="page-btn" data-page="${currentPage - 1}"
      ${currentPage === 1 ? "disabled" : ""} aria-label="Попередня сторінка">‹</button>

    ${pageNumbers
      .map(
        (number) => `
          <button type="button" class="page-btn ${number === currentPage ? "is-active" : ""}"
            data-page="${number}"
            ${number === currentPage ? 'aria-current="page"' : ""}>${number}</button>
        `
      )
      .join("")}

    <button type="button" class="page-btn" data-page="${currentPage + 1}"
      ${currentPage === totalPages ? "disabled" : ""} aria-label="Наступна сторінка">›</button>
  `;
}

function updateCatalog(historyMode = null) {
  const filtered = filterProducts(allProducts, catalogState);
  const sorted = sortProducts(filtered, catalogState.sort);
  const { items, totalItems, totalPages, currentPage, startIndex } =
    paginateProducts(sorted, catalogState.page, PRODUCTS_PER_PAGE);

  if (currentPage !== catalogState.page) {
    catalogState.page = currentPage;
    historyMode = historyMode || "replace";
  }

  renderProducts(items);
  renderPagination(currentPage, totalPages);
  renderCatalogInfo(totalItems, startIndex, items.length);

  if (historyMode) {
    syncURL(historyMode);
  }
}

// ==========================================
// 6. ЗАВАНТАЖЕННЯ ТА РЕНДЕРИНГ КАРТОК ТОВАРІВ
// ==========================================
async function fetchProducts() {
  try {
    const response = await fetch("https://fakestoreapi.com/products");
    if (!response.ok) {
      throw new Error(`HTTP помилка: ${response.status}`);
    }
    const data = await response.json();
    return data.map((item) => ({
      id: item.id,
      title: item.title,
      price: Number(item.price),
      category: item.category,
      rating: item.rating || { rate: 0, count: 0 },
      image: item.image
    }));
  } catch (error) {
    console.warn("API недоступне, використано резервний каталог:", error.message);
    return fallbackProducts;
  }
}

function renderProducts(productsToDisplay) {
  const container = document.querySelector(".products-grid");
  if (!container) return;

  if (!productsToDisplay || productsToDisplay.length === 0) {
    container.innerHTML = `<p class="no-products">Товарів не знайдено</p>`;
    if (typeof refreshIcons === "function") refreshIcons();
    if (typeof refreshScrollAnimations === "function") refreshScrollAnimations();
    return;
  }

  container.innerHTML = productsToDisplay
    .map((product, index) => {
      const rateText = product.rating?.rate ? `★ ${product.rating.rate}` : "";
      const delay = Math.min(index * 60, 300);
      return `
        <article class="product-card" draggable="true" data-id="${product.id}" data-aos="fade-up" data-aos-delay="${delay}">
          <img src="${product.image}" alt="${product.title}" draggable="false">
          <h3>${product.title}</h3>
          ${rateText ? `<p class="product-rating">${rateText}</p>` : ""}
          <p class="price">${product.price} $</p>
          <button class="btn btn-buy" type="button" data-id="${product.id}">
            <i data-lucide="shopping-bag" class="ui-icon"></i>
            <span>Купити</span>
          </button>
        </article>
      `;
    })
    .join("");

  if (typeof refreshIcons === "function") refreshIcons();
  if (typeof refreshScrollAnimations === "function") refreshScrollAnimations();
}

async function initShop() {
  const loader = document.getElementById("loader");
  const container = document.querySelector(".products-grid");

  try {
    if (loader) loader.classList.remove("hidden");

    const data = await fetchProducts();
    allProducts = data;

    if (loader) loader.classList.add("hidden");

    populateCategorySelect(allProducts);
    catalogState = readStateFromURL();
    catalogState.category = validateCategory(catalogState.category);

    applyStateToControls();
    updateCatalog("replace");
    renderFavoritesZone();
  } catch (error) {
    if (loader) loader.classList.add("hidden");
    if (container) {
      container.innerHTML = `<p class="error">Помилка завантаження: ${error.message}</p>`;
    }
  }
}

initShop();

// ==========================================
// 7. ОБРОБНИКИ ПАНЕЛІ, DEBOUNCE ТА ПАГІНАЦІЇ
// ==========================================
function debounce(callback, delay = 300) {
  let timerId = null;
  return (...args) => {
    clearTimeout(timerId);
    timerId = setTimeout(() => callback(...args), delay);
  };
}

function applyStateToControls() {
  if (searchInput) searchInput.value = catalogState.q;
  if (categorySelect) categorySelect.value = catalogState.category;
  if (sortSelect) sortSelect.value = catalogState.sort;
}

if (searchInput) {
  const handleSearch = debounce((value) => {
    catalogState.q = value.trim().slice(0, MAX_QUERY_LENGTH);
    catalogState.page = 1;
    updateCatalog("replace");
  }, 300);

  searchInput.addEventListener("input", (event) => handleSearch(event.target.value));
}

if (categorySelect) {
  categorySelect.addEventListener("change", (event) => {
    catalogState.category = event.target.value;
    catalogState.page = 1;
    updateCatalog("push");
  });
}

if (sortSelect) {
  sortSelect.addEventListener("change", (event) => {
    catalogState.sort = event.target.value;
    catalogState.page = 1;
    updateCatalog("push");
  });
}

if (resetFiltersBtn) {
  resetFiltersBtn.addEventListener("click", () => {
    catalogState = { ...CATALOG_DEFAULTS };
    applyStateToControls();
    updateCatalog("push");
  });
}

if (paginationContainer) {
  paginationContainer.addEventListener("click", (event) => {
    const button = event.target.closest(".page-btn");
    if (!button || button.disabled) return;

    const targetPage = Number(button.dataset.page);
    if (targetPage === catalogState.page) return;

    catalogState.page = targetPage;
    updateCatalog("push");
    document.querySelector(".catalog-toolbar")?.scrollIntoView({ behavior: "smooth" });
  });
}

if (shareLinkBtn) {
  shareLinkBtn.addEventListener("click", async () => {
    const labelEl = shareLinkBtn.querySelector("span");
    const originalText = labelEl ? labelEl.textContent : shareLinkBtn.textContent;

    try {
      await navigator.clipboard.writeText(window.location.href);
      if (labelEl) labelEl.textContent = "Скопійовано";
      if (typeof showToast === "function") {
        showToast("Посилання скопійовано в буфер обміну", "info");
      }
    } catch (error) {
      console.error("Не вдалося скопіювати посилання:", error);
      window.prompt("Скопіюйте посилання вручну:", window.location.href);
    }

    setTimeout(() => {
      if (labelEl) labelEl.textContent = originalText;
    }, 2000);
  });
}

// ==========================================
// 8. ІМУТАБЕЛЬНИЙ КОШИК, "УЛЮБЛЕНЕ" ТА СЕРВІС DTO
// ==========================================
const orderService = typeof OrderProcessingService === "function"
  ? new OrderProcessingService()
  : null;
const dtoPreviewOutput = document.getElementById("dtoPreviewOutput");

function loadCartFromStorage() {
  const rawData = localStorage.getItem(CART_STORAGE_KEY);
  if (!rawData) return [];

  try {
    const parsedCart = JSON.parse(rawData);
    return Array.isArray(parsedCart) ? parsedCart : [];
  } catch (error) {
    console.error("Помилка парсингу кошика з localStorage:", error);
    localStorage.removeItem(CART_STORAGE_KEY);
    return [];
  }
}

function saveCartToStorage() {
  try {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
  } catch (error) {
    console.error("Помилка збереження кошика у Web Storage:", error);
  }
}

function toCartItemSnapshot(product) {
  const { description, rating, ...cleanFields } = product;
  return {
    ...cleanFields,
    quantity: 1
  };
}

function updateCartQuantityImmutable(currentCart, productId, delta) {
  return currentCart
    .map((item) => {
      if (item.id !== Number(productId)) {
        return item;
      }
      return {
        ...item,
        quantity: item.quantity + delta
      };
    })
    .filter((item) => item.quantity > 0);
}

function addToCart(productId) {
  const product = allProducts.find((item) => item.id === Number(productId));
  if (!product) return;

  const existingCartItem = cart.find((item) => item.id === product.id);
  if (existingCartItem) {
    cart = updateCartQuantityImmutable(cart, product.id, 1);
  } else {
    cart = [...cart, toCartItemSnapshot(product)];
  }

  saveCartToStorage();
  updateCartSummary();
  renderCartModalItems();

  if (typeof showToast === "function") {
    showToast(`Додано до кошика: ${product.title}`, "success");
  }
}

function changeCartQuantity(productId, delta) {
  cart = updateCartQuantityImmutable(cart, productId, delta);
  saveCartToStorage();
  updateCartSummary();
  renderCartModalItems();
}

function clearCart() {
  cart = [];
  localStorage.removeItem(CART_STORAGE_KEY);
  updateCartSummary();
  renderCartModalItems();
}

function calculateTotal() {
  return cart.reduce((total, item) => total + item.price * item.quantity, 0);
}

function updateCartSummary() {
  const totalItems = cart.reduce((total, item) => total + item.quantity, 0);
  const subtotalSum = calculateTotal();

  const cartBadge = document.getElementById("cartCountBadge") || document.querySelector(".cart-counter");
  const modalTotalElement = document.getElementById("cartTotalSum");

  if (cartBadge) cartBadge.textContent = totalItems;
  if (modalTotalElement) modalTotalElement.textContent = subtotalSum.toFixed(2);

  return subtotalSum;
}

function renderCartModalItems() {
  const cartItemsContainer = document.getElementById("cartItemsContainer");
  if (!cartItemsContainer) return;

  if (cart.length === 0) {
    cartItemsContainer.innerHTML = `<p style="text-align: center; color: var(--text-muted);">Кошик порожній.</p>`;
    if (typeof refreshIcons === "function") refreshIcons();
    return;
  }

  cartItemsContainer.innerHTML = cart
    .map(
      (item) => `
        <div class="cart-item-row">
          <img src="${item.image}" alt="${item.title}">
          <div style="flex-grow: 1;">
            <h4 style="margin: 0; font-size: 0.92rem;">${item.title}</h4>
            <span style="font-size: 0.82rem; color: var(--text-muted);">
              ${item.price} $ × ${item.quantity} = ${(item.price * item.quantity).toFixed(2)} $
            </span>
          </div>
          <div class="qty-controls">
            <button type="button" class="btn-qty" data-action="dec" data-id="${item.id}">−</button>
            <span>${item.quantity}</span>
            <button type="button" class="btn-qty" data-action="inc" data-id="${item.id}">+</button>
          </div>
        </div>
      `
    )
    .join("");

  if (typeof refreshIcons === "function") refreshIcons();
}

const productsContainer = document.querySelector(".products-grid");
if (productsContainer) {
  productsContainer.addEventListener("click", (event) => {
    const buyBtn = event.target.closest(".btn-buy");
    if (buyBtn) {
      addToCart(buyBtn.dataset.id);
    }
  });

  productsContainer.addEventListener("dragstart", (event) => {
    const card = event.target.closest(".product-card");
    if (card) {
      event.dataTransfer.setData("text/plain", card.dataset.id);
      card.classList.add("dragging");
    }
  });

  productsContainer.addEventListener("dragend", (event) => {
    const card = event.target.closest(".product-card");
    if (card) {
      card.classList.remove("dragging");
    }
  });
}

const cartItemsContainer = document.getElementById("cartItemsContainer");
if (cartItemsContainer) {
  cartItemsContainer.addEventListener("click", (event) => {
    const qtyBtn = event.target.closest(".btn-qty");
    if (!qtyBtn) return;

    const id = Number(qtyBtn.dataset.id);
    const delta = qtyBtn.dataset.action === "inc" ? 1 : -1;
    changeCartQuantity(id, delta);
  });
}

const clearCartBtn = document.getElementById("clearCartBtn");
if (clearCartBtn) {
  clearCartBtn.addEventListener("click", clearCart);
}

function loadFavoritesFromStorage() {
  try {
    const rawData = localStorage.getItem(FAVORITES_STORAGE_KEY);
    const parsed = rawData ? JSON.parse(rawData) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error("Помилка завантаження Favorites:", error);
    return [];
  }
}

function saveFavoritesToStorage() {
  localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favoriteProductIds));
}

function renderFavoritesZone() {
  const favoritesZone = document.getElementById("favoritesZone");
  if (!favoritesZone) return;

  if (favoriteProductIds.length === 0) {
    favoritesZone.innerHTML = `<p class="empty-fav">Перетягніть сюди товари в Улюблене</p>`;
    if (typeof refreshIcons === "function") refreshIcons();
    return;
  }

  const favoriteItems = allProducts.filter((product) => favoriteProductIds.includes(product.id));
  if (favoriteItems.length === 0) {
    favoritesZone.innerHTML = `<p class="empty-fav">Перетягніть сюди товари в Улюблене</p>`;
    if (typeof refreshIcons === "function") refreshIcons();
    return;
  }

  favoritesZone.innerHTML = `
    <h4>Обрані товари (${favoriteItems.length}):</h4>
    <div class="fav-chips">
      ${favoriteItems
        .map(
          (item) => `
            <span class="fav-chip">
              ${item.title.substring(0, 22)}...
              <button type="button" class="btn-remove-fav" data-id="${item.id}" aria-label="Видалити">×</button>
            </span>
          `
        )
        .join("")}
    </div>
  `;

  if (typeof refreshIcons === "function") refreshIcons();
}

const favoritesZone = document.getElementById("favoritesZone");
if (favoritesZone) {
  favoritesZone.addEventListener("dragover", (event) => {
    event.preventDefault();
    favoritesZone.classList.add("drag-over");
  });

  favoritesZone.addEventListener("dragleave", () => {
    favoritesZone.classList.remove("drag-over");
  });

  favoritesZone.addEventListener("drop", (event) => {
    event.preventDefault();
    favoritesZone.classList.remove("drag-over");

    const productId = Number(event.dataTransfer.getData("text/plain"));
    if (productId && !favoriteProductIds.includes(productId)) {
      favoriteProductIds.push(productId);
      saveFavoritesToStorage();
      renderFavoritesZone();
      if (typeof showToast === "function") {
        showToast("Товар додано до списку «Улюблене»", "info");
      }
    }
  });

  favoritesZone.addEventListener("click", (event) => {
    const removeBtn = event.target.closest(".btn-remove-fav");
    if (removeBtn) {
      const idToRemove = Number(removeBtn.dataset.id);
      favoriteProductIds = favoriteProductIds.filter((id) => id !== idToRemove);
      saveFavoritesToStorage();
      renderFavoritesZone();
    }
  });
}

// ==========================================
// 9. МОДАЛЬНЕ ВІКНО, ЧЕРНЕТКА ТА ОФОРМЛЕННЯ ЗАМОВЛЕННЯ
// ==========================================
const cartButton = document.querySelector(".btn-cart");
const cartOverlay = document.getElementById("cartOverlay");
const closeBtn = document.getElementById("closeCartBtn");
const menuToggle = document.querySelector(".menu-toggle");
const mainNav = document.querySelector(".main-nav");

function openCartModal() {
  if (!cartOverlay) return;
  cartOverlay.classList.remove("hidden");
  updateCartSummary();
  renderCartModalItems();
}

function closeCartModal() {
  if (cartOverlay) cartOverlay.classList.add("hidden");
}

if (cartButton && cartOverlay && closeBtn) {
  cartButton.addEventListener("click", openCartModal);
  closeBtn.addEventListener("click", closeCartModal);

  cartOverlay.addEventListener("click", (event) => {
    if (event.target === cartOverlay) {
      closeCartModal();
    }
  });
}

if (menuToggle && mainNav) {
  menuToggle.addEventListener("click", () => {
    mainNav.classList.toggle("open");
  });
}

const orderForm = document.getElementById("checkoutOrderForm");

function saveOrderFormDraft() {
  if (!orderForm) return;

  const draftData = {
    client_name: document.getElementById("clientName")?.value || "",
    client_phone: document.getElementById("clientPhone")?.value || "",
    client_email: document.getElementById("clientEmail")?.value || "",
    delivery_city: document.getElementById("deliveryCity")?.value || "",
    delivery_branch: document.getElementById("deliveryBranch")?.value || "",
    payment_type: document.getElementById("paymentType")?.value || "card_online",
    order_comment: document.getElementById("orderComment")?.value || "",
    promo_code: document.getElementById("orderPromo")?.value || ""
  };

  sessionStorage.setItem(DRAFT_ORDER_KEY, JSON.stringify(draftData));
}

function restoreOrderFormDraft() {
  const rawDraft = sessionStorage.getItem(DRAFT_ORDER_KEY);
  if (!rawDraft || !orderForm) return;

  try {
    const draft = JSON.parse(rawDraft);
    if (draft.client_name) document.getElementById("clientName").value = draft.client_name;
    if (draft.client_phone) document.getElementById("clientPhone").value = draft.client_phone;
    if (draft.client_email) document.getElementById("clientEmail").value = draft.client_email;
    if (draft.delivery_city) document.getElementById("deliveryCity").value = draft.delivery_city;
    if (draft.delivery_branch) document.getElementById("deliveryBranch").value = draft.delivery_branch;
    if (draft.payment_type) document.getElementById("paymentType").value = draft.payment_type;
    if (draft.order_comment) document.getElementById("orderComment").value = draft.order_comment;
    if (draft.promo_code) document.getElementById("orderPromo").value = draft.promo_code;
  } catch (error) {
    console.error("Помилка відновлення чернетки замовлення:", error);
  }
}

function validateCheckoutForm(name, phone, email) {
  let isValid = true;

  const nameError = document.getElementById("nameError");
  const phoneError = document.getElementById("phoneError");
  const emailError = document.getElementById("emailError");

  if (nameError) nameError.textContent = "";
  if (phoneError) phoneError.textContent = "";
  if (emailError) emailError.textContent = "";

  const words = name.split(" ").filter(Boolean);
  if (words.length < 2 || name.length < 5) {
    if (nameError) {
      nameError.textContent = "Введіть повне ім'я та прізвище (щонайменше 2 слова).";
    }
    isValid = false;
  }

  const phonePattern = /^\+?380\d{9}$/;
  if (!phonePattern.test(phone)) {
    if (phoneError) {
      phoneError.textContent = "Введіть коректний номер у форматі +380XXXXXXXXX.";
    }
    isValid = false;
  }

  const emailPattern = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  if (!emailPattern.test(email)) {
    if (emailError) {
      emailError.textContent = "Введіть дійсну поштову адресу (наприклад, user@mail.com).";
    }
    isValid = false;
  }

  return isValid;
}

if (orderForm) {
  orderForm.addEventListener("input", saveOrderFormDraft);

  orderForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const formDataEntries = Object.fromEntries(new FormData(orderForm).entries());
    const cleanName = String(formDataEntries.client_name || "").trim().replace(/\s+/g, " ");
    const cleanPhone = String(formDataEntries.client_phone || "").replaceAll(/[\s\(\)\-]/g, "");
    const cleanEmail = String(formDataEntries.client_email || "").trim().toLowerCase();

    if (!validateCheckoutForm(cleanName, cleanPhone, cleanEmail)) {
      return;
    }

    if (!orderService) {
      console.error("OrderProcessingService не підключено");
      return;
    }

    try {
      const orderDTO = orderService.buildOrderDTO(formDataEntries, cart);
      const requestConfig = orderService.prepareRequestPayload(orderDTO);
      const formattedJson = JSON.stringify(orderDTO, null, 2);

      console.log("ЛР №18–19 — Заморожений DTO:", orderDTO);
      console.log("ЛР №18–19 — Payload для fetch():", requestConfig);

      if (dtoPreviewOutput) {
        dtoPreviewOutput.textContent = formattedJson;
      }

      const mockServerResponse = {
        success: true,
        status: 201,
        data: {
          order_id: `ORD-${Date.now()}`,
          created_at: new Date().toISOString()
        }
      };

      const result = orderService.parseServerResponse(mockServerResponse);

      if (result.success) {
        if (typeof showToast === "function") {
          showToast(result.confirmationMessage, "success");
        }
        clearCart();
        sessionStorage.removeItem(DRAFT_ORDER_KEY);
        orderForm.reset();
        closeCartModal();
        if (typeof refreshIcons === "function") refreshIcons();
      } else if (typeof showToast === "function") {
        showToast(result.error, "error");
      }
    } catch (error) {
      console.error("Помилка підготовки замовлення:", error.message);
      if (typeof showToast === "function") {
        showToast(error.message, "error");
      }
    }
  });
}

// ==========================================
// 10. МІЖВКЛАДОЧНА СИНХРОНІЗАЦІЯ ТА СТАРТ
// ==========================================
window.addEventListener("storage", (event) => {
  if (event.key === CART_STORAGE_KEY) {
    cart = loadCartFromStorage();
    updateCartSummary();
    renderCartModalItems();
  }

  if (event.key === THEME_STORAGE_KEY) {
    applyTheme(event.newValue || "light");
  }

  if (event.key === FAVORITES_STORAGE_KEY) {
    favoriteProductIds = loadFavoritesFromStorage();
    renderFavoritesZone();
  }
});

document.addEventListener("DOMContentLoaded", () => {
  if (typeof initPromoSlider === "function") initPromoSlider();
  if (typeof initScrollAnimations === "function") initScrollAnimations();
  if (typeof refreshIcons === "function") refreshIcons();
  updateCartSummary();
  renderCartModalItems();
  restoreOrderFormDraft();
});