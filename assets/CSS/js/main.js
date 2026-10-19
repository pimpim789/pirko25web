
const projects = [
    {
        id: 1,
        title: "Сайт-портфоліо",
        description: "Мій особистий сайт, створений за допомогою HTML та CSS.",
        category: "web",
        image: "https://placehold.co/600x400/c8d8e8/1f2937?text=Portfolio"
    },
    {
        id: 2,
        title: "База даних",
        description: "Створення та організація бази даних у LibreOffice Base.",
        category: "database",
        image: "https://placehold.co/600x400/c8d8e8/1f2937?text=Database"
    },
    {
        id: 3,
        title: "HTML та CSS",
        description: "Практика верстки вебсторінок і стилізації елементів.",
        category: "web",
        image: "https://placehold.co/600x400/c8d8e8/1f2937?text=HTML+CSS"
    },
    {
        id: 4,
        title: "Програмування на C++",
        description: "Навчальні завдання з основ програмування.",
        category: "programming",
        image: "https://placehold.co/600x400/c8d8e8/1f2937?text=C%2B%2B"
    }
];

let cart = [];

function fetchProjects() {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve(projects);
    }, 1000);
  });
}

async function initShop() {
  const loader = document.getElementById("loader");
  const container = document.querySelector(".projects-grid");

  try {
    if (loader) loader.classList.remove("hidden");
    
    const data = await fetchProjects();

    if (loader) loader.classList.add("hidden");

    const htmlString = data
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
    if (container) container.innerHTML = `<p class="error">Помилка завантаження</p>`;
  }
}

initShop();

const container = document.querySelector(".projects-grid");
if (container) {
  container.addEventListener("click", (event) => {
    if (event.target.classList.contains("btn-buy")) {
      const productId = Number(event.target.dataset.id);
      const selectedProject = projects.find((p) => p.id === productId);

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
      <div class="cart-item-row">
        <img src="${item.image}" alt="${item.title}">
        <div style="flex-grow: 1; margin-left: 10px;">
          <h4 style="margin: 0; font-size: 0.95rem;">${item.title}</h4>
          <span style="font-size: 0.85rem; color: var(--text-light);">Кількість: ${item.quantity}</span>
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