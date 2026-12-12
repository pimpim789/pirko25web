let globalStoreProducts = [];
let cart = [];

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

// 1. Завантаження товарів через Fetch API (з fallback при збої мережі)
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
    console.warn("API недоступне, використовується резервний список:", error.message);
    return fallbackProducts;
  }
}

// 2. Рендеринг карток товарів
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
        <article class="project-card" draggable="true" data-id="${product.id}">
          <img src="${product.image}" alt="${product.title}" draggable="false">
          <h3>${product.title}</h3>
          <p class="price">${product.price} $</p>
          <button class="btn btn-buy" type="button" data-id="${product.id}">Купити</button>
        </article>
      `
    )
    .join("");
}

// 3. Ініціалізація каталогу зі спінером
async function initShop() {
  const loader = document.getElementById("loader");
  const container = document.querySelector(".products-grid");

  try {
    if (loader) loader.classList.remove("hidden");

    const data = await fetchProducts();
    globalStoreProducts = data;

    if (loader) loader.classList.add("hidden");
    renderProducts(globalStoreProducts);
  } catch (error) {
    if (loader) loader.classList.add("hidden");
    if (container) {
      container.innerHTML = `<p class="error">Помилка завантаження: ${error.message}</p>`;
    }
  }
}

initShop();

// 4. Живий пошук + фільтрація по категоріях у сайдбарі
const searchInput = document.getElementById("searchInput");
const searchResultCount = document.getElementById("searchResultCount");
const filterCheckboxes = document.querySelectorAll(".sidebar input[type='checkbox']");

function applyFilters() {
  const query = searchInput ? searchInput.value.trim().toLowerCase() : "";
  const selectedCategories = Array.from(filterCheckboxes)
    .filter((cb) => cb.checked)
    .map((cb) => cb.value);

  const filtered = globalStoreProducts.filter((product) => {
    const matchesTitle = product.title.toLowerCase().includes(query);
    const matchesCategory =
      selectedCategories.length === 0 || selectedCategories.includes(product.category);
    return matchesTitle && matchesCategory;
  });

  if (searchResultCount) {
    searchResultCount.textContent =
      query.length > 0 || selectedCategories.length > 0
        ? `Знайдено товарів: ${filtered.length}`
        : "";
  }

  renderProducts(filtered);
}

if (searchInput) {
  searchInput.addEventListener("input", applyFilters);
}

filterCheckboxes.forEach((cb) => {
  cb.addEventListener("change", applyFilters);
});

// 5. Делегування кліків і Drag-and-Drop
const productsContainer = document.querySelector(".products-grid");

if (productsContainer) {
  productsContainer.addEventListener("click", (event) => {
    const buyBtn = event.target.closest(".btn-buy");
    if (buyBtn) {
      const productId = Number(buyBtn.dataset.id);
      const selectedProduct = globalStoreProducts.find((p) => p.id === productId);
      if (selectedProduct) {
        addToCart(selectedProduct);
      }
    }
  });

  productsContainer.addEventListener("dragstart", (event) => {
    const card = event.target.closest(".project-card");
    if (card) {
      event.dataTransfer.setData("text/plain", card.dataset.id);
      card.classList.add("dragging");
    }
  });

  productsContainer.addEventListener("dragend", (event) => {
    const card = event.target.closest(".project-card");
    if (card) {
      card.classList.remove("dragging");
    }
  });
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
    const droppedProduct = globalStoreProducts.find((p) => p.id === productId);

    if (droppedProduct) {
      addToCart(droppedProduct);

      const placeholder = favoritesZone.querySelector("p");
      if (placeholder) placeholder.remove();

      if (!document.getElementById(`fav-drop-${droppedProduct.id}`)) {
        const badge = document.createElement("div");
        badge.className = "fav-item-card";
        badge.id = `fav-drop-${droppedProduct.id}`;
        badge.textContent = `⭐ ${droppedProduct.title}`;
        favoritesZone.appendChild(badge);
      }
    }
  });
}

// 6. Кошик та агрегація через reduce()
function addToCart(product) {
  const existingItem = cart.find((item) => item.id === product.id);
  if (existingItem) {
    existingItem.quantity += 1;
  } else {
    cart.push({ ...product, quantity: 1 });
  }
  updateCartSummary();
}

function calculateTotal() {
  return cart.reduce((total, item) => total + item.price * item.quantity, 0);
}

function updateCartSummary() {
  const totalItems = cart.reduce((total, item) => total + item.quantity, 0);
  const subtotalSum = calculateTotal();

  const cartCounter = document.querySelector(".cart-counter");
  const modalTotalElement = document.getElementById("cartTotalSum");

  if (cartCounter) cartCounter.textContent = totalItems;
  if (modalTotalElement) modalTotalElement.textContent = subtotalSum.toFixed(2);

  renderCartItems();
  return subtotalSum;
}

function renderCartItems() {
  const cartItemsContainer = document.getElementById("cartItemsContainer");
  if (!cartItemsContainer) return;

  if (cart.length === 0) {
    cartItemsContainer.innerHTML = `<p style="text-align: center; color: var(--text-light);">Кошик порожній.</p>`;
    return;
  }

  cartItemsContainer.innerHTML = cart
    .map(
      (item) => `
        <div class="cart-item-row">
          <img src="${item.image}" alt="${item.title}">
          <div style="flex-grow: 1;">
            <h4 style="margin: 0; font-size: 0.92rem;">${item.title}</h4>
            <span style="font-size: 0.82rem; color: var(--text-light);">
              Кількість: ${item.quantity} × ${item.price} $
            </span>
          </div>
        </div>
      `
    )
    .join("");
}

// 7. Модальне вікно та мобільне меню
const cartButton = document.querySelector(".btn-cart");
const cartOverlay = document.getElementById("cartOverlay");
const closeBtn = document.getElementById("closeCartBtn");
const menuToggle = document.querySelector(".menu-toggle");
const mainNav = document.querySelector(".main-nav");

function closeCartModal() {
  if (cartOverlay) cartOverlay.classList.add("hidden");
}

if (cartButton && cartOverlay && closeBtn) {
  cartButton.addEventListener("click", () => {
    cartOverlay.classList.remove("hidden");
    updateCartSummary();
  });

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

// 8. Санітизація, валідація та оформлення замовлення
const orderForm = document.getElementById("checkoutOrderForm");

if (orderForm) {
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

  cart = [];
  updateCartSummary();
  orderForm.reset();
  closeCartModal();
}