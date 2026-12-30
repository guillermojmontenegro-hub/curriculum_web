/* Port de components/expertise-explorer.tsx: pestañas de especialidades.
   Cada botón lleva sus datos en `data-title`/`data-description`/`data-tools`
   (separados por `|`) y el detalle `#expertise-detail` se reconstruye al
   cambiar de pestaña, reproduciendo el render de React (key por título). */
(() => {
  const explorer = document.querySelector(".expertise-explorer");
  if (!explorer) {
    return;
  }

  const buttons = Array.prototype.slice.call(
    explorer.querySelectorAll(".expertise-options button"),
  );
  const detail = explorer.querySelector(".expertise-detail");
  if (buttons.length === 0 || !detail) {
    return;
  }

  function renderDetail(index) {
    const button = buttons[index];
    const title = button.dataset.title || "";
    const description = button.dataset.description || "";
    const tools = (button.dataset.tools || "").split("|");

    detail.textContent = "";
    const content = document.createElement("div");
    content.className = "expertise-content";

    const eyebrow = document.createElement("p");
    eyebrow.className = "eyebrow";
    eyebrow.textContent = title;

    const copy = document.createElement("p");
    copy.className = "expertise-description";
    copy.textContent = description;

    const toolList = document.createElement("div");
    toolList.className = "editorial-tools";
    tools.forEach((tool) => {
      const span = document.createElement("span");
      span.textContent = tool;
      toolList.appendChild(span);
    });

    content.appendChild(eyebrow);
    content.appendChild(copy);
    content.appendChild(toolList);
    detail.appendChild(content);
  }

  function setActive(index) {
    buttons.forEach((button, i) => {
      button.setAttribute("aria-pressed", i === index ? "true" : "false");
    });
    renderDetail(index);
  }

  buttons.forEach((button, index) => {
    button.addEventListener("click", () => setActive(index));
  });
})();