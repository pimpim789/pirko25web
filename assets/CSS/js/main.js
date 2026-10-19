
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

const container = document.querySelector(".projects-grid");


if (container) {
  const htmlString = projects
    .map((project) => {
      return `
        <article class="project-card">
            <img src="${project.image}" alt="${project.title}" style="width: 100%; border-radius: 6px; margin-bottom: 12px;">
            <h3>${project.title}</h3>
            <p>${project.description}</p>
            <a href="#" class="btn" style="margin-top: auto;">Переглянути</a>
        </article>
      `;
    })
    .join("");

  container.innerHTML = htmlString;
}