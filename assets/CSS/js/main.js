
// 1. Масив об'єктів із твоїми проєктами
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

// Ініціалізація кошика
let cart = [];

// 2. Симуляція сервера за допомогою Promise та затримки 1.5 секунди
function fetchProjects() {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      // Симулюємо успішну відповідь сервера
      resolve(projects);

      // За бажанням можна перевірити помилку, розкоментувавши рядок нижче:
      // reject(new Error("Не вдалося підключитися до бази даних"));
    }, 1500);
  });
}

// 3. Асинхронний рендеринг та керування UI
async function initShop() {
  const loader = document.getElementById("loader");
  const container = document.querySelector(".projects-grid");

  try {
    // Показуємо спінер (якщо він раптом був прихований) і очищаємо контейнер (зберігаючи лоадер або формуючи наново)
    if (loader) loader.classList.remove("hidden");

    // Чекаємо 1.5 секунди на "відповідь від сервера"
    const data = await fetchProjects();

    // Сервер відповів успішно — ховаємо спінер
    if (loader) loader.classList.add("hidden");

    // Генеруємо картки проєктів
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

    // Вставляємо згенеровані картки у контейнер (додаючи перед ними або замість них)
    // Якщо хочемо зберегти лоадер у DOM, краще оновлювати весь вміст разом із лоадером або вставляти після нього. 
    // Найпростіше: якщо лоадер усередині container, то innerHTML перезапише його.
    container.innerHTML = htmlString;

  } catch (error) {
    // Обробка помилок сервера
    if (loader) loader.classList.add("hidden");
    container.innerHTML = `<p class="error">Помилка: ${error.message}</p>`;
  }
}

// Запускаємо асинхронний процес завантаження
initShop();

// 4. Делегування подій для кнопки "Додати в обране"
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

  console.log("Поточний кошик:", cart);
}