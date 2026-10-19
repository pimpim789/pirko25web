
let globalStoreProducts = [];

// Ініціалізація кошика (обраних проєктів)
let cart = [];

// 2. Функція завантаження даних із реального публічного API
async function fetchProjects() {
  try {
    // Надсилаємо мережевий GET-запит до публічного API (отримуємо 4 навчальні "проєкти/пости")
    const response = await fetch("https://jsonplaceholder.typicode.com/posts?_limit=4");

    // Перевіряємо чи статус відповіді ОК (200-299)
    if (!response.ok) {
      throw new Error(`HTTP помилка: ${response.status}`);
    }

    // Розпаковуємо тіло відповіді з JSON у масив JavaScript
    const realProjects = await response.json();

    // Додаємо кожному проєкту красиву картинку-заглушку з твоїм стилем
    const projectsWithImages = realProjects.map((project, index) => {
      return {
        id: project.id,
        title: project.title.slice(0, 25) + "...", // Обрізаємо заголовок для краси
        description: project.body.slice(0, 80) + "...", // Обрізаємо текст опису
        image: `https://placehold.co/600x400/c8d8e8/1f2937?text=Project+${index + 1}`
      };
    });

    return projectsWithImages;

  } catch (error) {
    console.error("Помилка завантаження проєктів:", error.message);
    throw error;
  }
}

async function initShop() {
  const loader = document.getElementById("loader");
  const container = document.querySelector(".projects-grid");

  try {
    if (loader) loader.classList.remove("hidden");

    globalStoreProducts = await fetchProjects();

    if (loader) loader.classList.add("hidden");

    const htmlString = globalStoreProducts
      .map((project) => {
        return `
          <article class="project-card">
              <img src="${project.image}" alt="${project.title}" style="width: 100%; border-radius: 6px; margin-bottom: 12px;">
              <h3>${project.title}</h3>
              <p>${project.description}</p>
              <button class="btn btn-buy" data-id="${project.id}" style="margin-top: auto; cursor: pointer;">Додати в обране</button>
          </article>
        `;
      })
      .join("");

    if (container) {
      container.innerHTML = htmlString;
    }

  } catch (error) {
    if (loader) loader.classList.add("hidden");
    if (container) {
      container.innerHTML = `<p class="error" style="grid-column: 1/-1; text-align: center; color: #dc2626;">Помилка мережі: не вдалося завантажити дані з сервера.</p>`;
    }
  }
}

initShop();

const container = document.querySelector(".projects-grid");
if (container) {
  container.addEventListener("click", (event) => {
    if (event.target.classList.contains("btn-buy")) {
      const productId = Number(event.target.dataset.id);
      
      const selectedProject = globalStoreProducts.find((p) => p.id === productId);

      if (selectedProject) {
        addToCart(selectedProject);
      }
    }
  });
}

function addToCart(project) {
  const existingItem = cart.find((item) => item.id === project.id);

  if (existingItem) {
    existingItem.quantity += 1;
  } else {
    cart.push({ ...project, quantity: 1 });
  }

  updateUI();
}

function updateUI() {
  const cartCounter = document.querySelector(".cart-counter");
  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);

  if (cartCounter) {
    cartCounter.textContent = totalItems;
  }

  renderCartItems();
}

function renderCartItems() {
  const cartItemsContainer = document.getElementById("cartItemsContainer");
  const cartTotalSum = document.getElementById("cartTotalSum");

  if (!cartItemsContainer) return;

  if (cart.length === 0) {
    cartItemsContainer.innerHTML = `<p style="text-align: center; color: var(--text-light);">Кошик порожній.</p>`;
    if (cartTotalSum) cartTotalSum.textContent = "0";
    return;
  }

  let html = "";
  let totalCount = 0;

  cart.forEach((item) => {
    totalCount += item.quantity;
    html += `
      <div class="cart-item-row" style="display: flex; justify-content: space-between; align-items: center; padding: 10px 0; border-bottom: 1px solid #eee;">
        <img src="${item.image}" alt="${item.title}" style="width: 50px; height: 40px; object-fit: cover; border-radius: 4px;">
        <div style="flex-grow: 1; margin-left: 10px;">
          <h4 style="margin: 0; font-size: 0.90rem;">${item.title}</h4>
          <span style="font-size: 0.80rem; color: var(--text-light);">Кількість: ${item.quantity}</span>
        </div>
      </div>
    `;
  });

  cartItemsContainer.innerHTML = html;
  if (cartTotalSum) cartTotalSum.textContent = totalCount;
}

const cartButton = document.querySelector(".btn-cart");
const cartOverlay = document.getElementById("cartOverlay");
const closeBtn = document.getElementById("closeCartBtn");

if (cartButton && cartOverlay && closeBtn) {
  cartButton.addEventListener("click", (e) => {
    e.preventDefault();
    cartOverlay.classList.remove("hidden");
    renderCartItems();
  });

  closeBtn.addEventListener("click", () => {
    cartOverlay.classList.add("hidden");
  });

  cartOverlay.addEventListener("click", (event) => {
    if (event.target === cartOverlay) {
      cartOverlay.classList.add("hidden");
    }
  });
}