
const THEME_STORAGE_KEY = "techshop_theme";
const CART_STORAGE_KEY = "techshop_cart";
const FAVORITES_STORAGE_KEY = "techshop_favorites";
const DRAFT_ORDER_KEY = "techshop_order_draft";

let allProducts = [];
let cart = loadCartFromStorage();
let favoriteProductIds = loadFavoritesFromStorage();

const fallbackProducts = [
  {
    id: 1,
    title: "Ноутбук Apple MacBook Pro 16",
    price: 1299,
    category: "electronics",
    image: "https://placehold.co/300x200/e0e7ff/1f2937?text=MacBook+Pro"
  },
  {
    id: 2,
    title: "Смартфон Samsung Galaxy S24",
    price: 899,
    category: "electronics",
    image: "https://placehold.co/300x200/e0e7ff/1f2937?text=Galaxy+S24"
  },
  {
    id: 3,
    title: "Навушники Sony WH-1000XM5",
    price: 349,
    category: "electronics",
    image: "https://placehold.co/300x200/e0e7ff/1f2937?text=Sony+XM5"
  },
  {
    id: 4,
    title: "Механічна клавіатура Keychron K2",
    price: 119,
    category: "electronics",
    image: "https://placehold.co/300x200/e0e7ff/1f2937?text=Keychron+K2"
  }
];


const themeToggleBtn = document.getElementById("themeToggleBtn");

function applyTheme(themeName) {
  const themeIcon = themeToggleBtn?.querySelector(".theme-icon");
  const themeText = themeToggleBtn?.querySelector(".theme-text");

  document.documentElement.classList.remove("dark-theme-preload");

  if (themeName === "dark") {
    document.body.classList.add("dark-theme");
    if (themeIcon) themeIcon.textContent = "☀️";
    if (themeText) themeText.textContent = "Світла тема";
  } else {
    document.body.classList.remove("dark-theme");
    if (themeIcon) themeIcon.textContent = "🌙";
    if (themeText) themeText.textContent = "Темна тема";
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


async function fetchProducts() {
  try {
    const response = await fetch("https://fakestoreapi.com/products?limit=8");
    if (!response.ok) {
      throw new Error(`HTTP помилка: ${response.status}`);
    }
    const data = await response.json();
    return data.map((item) => ({
      id: item.id,
      title: item.title,
      price: Number(item.price),
      category: item.category,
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
    return;
  }

  container.innerHTML = productsToDisplay
    .map(
      (product) => `
        <article class="product-card" draggable="true" data-id="${product.id}">
          <img src="${product.image}" alt="${product.title}" draggable="false">
          <h3>${product.title}</h3>
          <p class="price">${product.price} $</p>
          <button class="btn btn-buy" type="button" data-id="${product.id}">Купити</button>
        </article>
      `
    )
    .join("");
}

async function initShop() {
  const loader = document.getElementById("loader");
  const container = document.querySelector(".products-grid");

  try {
    if (loader) loader.classList.remove("hidden");

    const data = await fetchProducts();
    allProducts = data;

    if (loader) loader.classList.add("hidden");

    renderProducts(allProducts);
    renderFavoritesZone();
  } catch (error) {
    if (loader) loader.classList.add("hidden");
    if (container) {
      container.innerHTML = `<p class="error">Помилка завантаження: ${error.message}</p>`;
    }
  }
}

initShop();


const searchInput = document.getElementById("searchInput");
const searchResultCount = document.getElementById("searchResultCount");
const filterCheckboxes = document.querySelectorAll(".sidebar input[type='checkbox']");

function applyFilters() {
  const searchQuery = searchInput ? searchInput.value.trim().toLowerCase() : "";
  const selectedCategories = Array.from(filterCheckboxes)
    .filter((cb) => cb.checked)
    .map((cb) => cb.value);

  const matchedProducts = allProducts.filter((product) => {
    const matchesTitle = product.title.toLowerCase().includes(searchQuery);
    const matchesCategory =
      selectedCategories.length === 0 || selectedCategories.includes(product.category);
    return matchesTitle && matchesCategory;
  });

  if (searchResultCount) {
    searchResultCount.textContent =
      searchQuery.length > 0 || selectedCategories.length > 0
        ? `Знайдено товарів: ${matchedProducts.length}`
        : "";
  }

  renderProducts(matchedProducts);
}

if (searchInput) {
  searchInput.addEventListener("input", applyFilters);
}

filterCheckboxes.forEach((cb) => {
  cb.addEventListener("change", applyFilters);
});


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

function addToCart(productId) {
  const product = allProducts.find((item) => item.id === Number(productId));
  if (!product) return;

  const existingCartItem = cart.find((item) => item.id === product.id);
  if (existingCartItem) {
    existingCartItem.quantity += 1;
  } else {
    cart.push({
      id: product.id,
      title: product.title,
      price: product.price,
      image: product.image,
      quantity: 1
    });
  }

  saveCartToStorage();
  updateCartSummary();
  renderCartModalItems();
}

function changeCartQuantity(productId, delta) {
  const itemIndex = cart.findIndex((item) => item.id === Number(productId));
  if (itemIndex === -1) return;

  cart[itemIndex].quantity += delta;
  if (cart[itemIndex].quantity <= 0) {
    cart.splice(itemIndex, 1);
  }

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
    const card = event.target.closest(".project-card, .product-card");
    if (card) {
      event.dataTransfer.setData("text/plain", card.dataset.id);
      card.classList.add("dragging");
    }
  });

  productsContainer.addEventListener("dragend", (event) => {
    const card = event.target.closest(".project-card, .product-card");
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
    return;
  }

  const favoriteItems = allProducts.filter((product) => favoriteProductIds.includes(product.id));

  if (favoriteItems.length === 0) {
    favoritesZone.innerHTML = `<p class="empty-fav">Перетягніть сюди товари в Улюблене</p>`;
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
    }
  });

  favoritesZone.addEventListener("click", (event) => {
    if (event.target.classList.contains("btn-remove-fav")) {
      const idToRemove = Number(event.target.dataset.id);
      favoriteProductIds = favoriteProductIds.filter((id) => id !== idToRemove);
      saveFavoritesToStorage();
      renderFavoritesZone();
    }
  });
}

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
    clientName: document.getElementById("clientName")?.value || "",
    clientPhone: document.getElementById("clientPhone")?.value || "",
    clientEmail: document.getElementById("clientEmail")?.value || "",
    orderPromo: document.getElementById("orderPromo")?.value || ""
  };

  sessionStorage.setItem(DRAFT_ORDER_KEY, JSON.stringify(draftData));
}

function restoreOrderFormDraft() {
  const rawDraft = sessionStorage.getItem(DRAFT_ORDER_KEY);
  if (!rawDraft || !orderForm) return;

  try {
    const draft = JSON.parse(rawDraft);
    if (draft.clientName) document.getElementById("clientName").value = draft.clientName;
    if (draft.clientPhone) document.getElementById("clientPhone").value = draft.clientPhone;
    if (draft.clientEmail) document.getElementById("clientEmail").value = draft.clientEmail;
    if (draft.orderPromo) document.getElementById("orderPromo").value = draft.orderPromo;
  } catch (error) {
    console.error("Помилка відновлення чернетки замовлення:", error);
  }
}

if (orderForm) {
  orderForm.addEventListener("input", saveOrderFormDraft);

  orderForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const formData = new FormData(orderForm);
    const rawName = String(formData.get("clientName") || "");
    const rawPhone = String(formData.get("clientPhone") || "");
    const rawEmail = String(formData.get("clientEmail") || "");
    const rawPromo = String(formData.get("orderPromo") || "");

    const cleanName = rawName.trim().replace(/\s+/g, " ");
    const cleanPhone = rawPhone.replaceAll(/[\s\(\)\-]/g, "");
    const cleanEmail = rawEmail.trim().toLowerCase();
    const cleanPromo = rawPromo.trim().toUpperCase();

    if (!validateCheckoutForm(cleanName, cleanPhone, cleanEmail)) {
      return;
    }

    completeCheckoutProcess(cleanName, cleanPhone, cleanEmail, cleanPromo);
  });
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

function completeCheckoutProcess(name, phone, email, promo) {
  if (cart.length === 0) {
    alert("Ваш кошик порожній! Спочатку додайте товари до кошика.");
    return;
  }

  const subtotal = calculateTotal();
  const discountPercent = promo === "SALE10" ? 10 : 0;
  const discountAmount = Number((subtotal * (discountPercent / 100)).toFixed(2));
  const finalAmount = Math.max(0, Number((subtotal - discountAmount).toFixed(2)));

  const orderData = {
    customer: { name, phone, email },
    items: cart.map((item) => ({
      id: item.id,
      title: item.title,
      quantity: item.quantity,
      price: item.price,
      cost: Number((item.price * item.quantity).toFixed(2))
    })),
    promoCode: promo || null,
    discountAmount,
    totalToPay: finalAmount,
    createdAt: new Date().toISOString()
  };

  console.log("Замовлення сформовано (JSON Payload):", orderData);
  alert(`Дякуємо, ${name}! Замовлення на суму ${finalAmount} $ успішно прийнято.`);

  clearCart();
  sessionStorage.removeItem(DRAFT_ORDER_KEY);
  orderForm.reset();
  closeCartModal();
}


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
  updateCartSummary();
  renderCartModalItems();
  restoreOrderFormDraft();
});