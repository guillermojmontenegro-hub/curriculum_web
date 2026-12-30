/* Port de components/articles-explorer.tsx: filtrado por título + descripción
   hecho en el cliente. El servidor renderiza todas las tarjetas con un
   atributo `data-search` (título + descripción en minúsculas, unidas por
   espacio, como en el original) y acá se muestran/ocultan, se actualiza el
   resumen de resultados y el botón de limpiar filtros. */
(() => {
  const explorer = document.querySelector(".article-explorer");
  if (!explorer) {
    return;
  }

  const input = explorer.querySelector(".search-input");
  const results = explorer.querySelector(".explorer-results");
  const clearButton = explorer.querySelector(".inline-action");
  const grid = explorer.querySelector(".article-library-grid");
  const emptyState = explorer.querySelector(".empty-state");
  if (!input || !results || !grid) {
    return;
  }

  const cards = Array.prototype.slice.call(
    grid.querySelectorAll(".article-library-card"),
  );
  const locale = document.documentElement.lang === "en" ? "en" : "es";

  /* Plantillas con {n}: equivalen a resultsSummary(count) del diccionario. */
  const templates = {
    es: [results.dataset.summaryEsSingular, results.dataset.summaryEsPlural],
    en: [results.dataset.summaryEnSingular, results.dataset.summaryEnPlural],
  };

  function summary(count) {
    const pair = templates[locale];
    const template = count === 1 ? pair[0] : pair[1];
    if (typeof template !== "string") {
      return "";
    }
    return template.split("{n}").join(String(count));
  }

  function applyFilter() {
    const query = input.value.trim().toLowerCase();
    let visible = 0;
    cards.forEach((card) => {
      const matches = query
        ? (card.dataset.search || "").indexOf(query) !== -1
        : true;
      card.style.display = matches ? "" : "none";
      if (matches) {
        visible += 1;
      }
    });
    results.textContent = summary(visible);
    if (clearButton) {
      clearButton.style.display = query ? "" : "none";
    }
    grid.style.display = visible ? "" : "none";
    if (emptyState) {
      emptyState.style.display = visible ? "none" : "";
    }
  }

  input.addEventListener("input", applyFilter);

  if (clearButton) {
    clearButton.addEventListener("click", () => {
      input.value = "";
      applyFilter();
    });
  }
})();