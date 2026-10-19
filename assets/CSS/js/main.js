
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

const container = document.querySelector(".projects-grid");

if (container) {
  const htmlString = projects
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

  container.innerHTML = htmlString;
}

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

function calculateTotal() {
  return cart.reduce((total, item) => total + item.quantity, 0);
}

function updateUI() {
  console.log("Поточний кошик (обрані проєкти):", cart);
  console.log("Загальна кількість вибраного:", calculateTotal());
  
}