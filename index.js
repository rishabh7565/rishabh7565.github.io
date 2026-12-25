const filters = document.querySelector(".filters");
const projects = [...document.querySelectorAll("article[data-area]")];
filters.hidden = false;
filters.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-type]");
  if (!button) return;
  const type = button.dataset.type;
  for (const option of filters.children) {
    option.setAttribute("aria-pressed", String(option === button));
  }
  for (const project of projects) {
    project.hidden = type !== "all" && project.dataset.area !== type;
  }
  const visible = projects.filter((project) => !project.hidden).length;
  document.getElementById("results").textContent = visible + " projects shown";
});
