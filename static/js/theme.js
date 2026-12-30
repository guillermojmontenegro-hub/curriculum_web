/* Port de components/theme-toggle.tsx. El inicializador inline del layout
   (transcripción de app/layout.tsx) ya dejó `data-theme` en <html>; acá se
   sincroniza el botón (ícono + etiqueta del próximo tema) y se maneja el
   click: aplicar, persistir en localStorage y re-renderizar. */
(() => {
  const STORAGE_KEY = "theme-preference";

  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
  }

  function currentTheme() {
    const rootTheme = document.documentElement.dataset.theme;
    if (rootTheme === "light" || rootTheme === "dark") {
      return rootTheme;
    }
    applyTheme("light");
    return "light";
  }

  function render(button, theme) {
    const darkLabel = button.dataset.darkLabel || "";
    const lightLabel = button.dataset.lightLabel || "";
    const nextTheme = theme === "dark" ? "light" : "dark";
    const label = nextTheme === "light" ? lightLabel : darkLabel;
    button.setAttribute("aria-label", label);
    button.setAttribute("title", label);
    const icon = button.querySelector(".theme-toggle-icon");
    if (icon) {
      icon.className =
        "theme-toggle-icon " + (theme === "dark" ? "is-dark" : "is-light");
    }
  }

  document.querySelectorAll(".theme-toggle").forEach((button) => {
    let theme = currentTheme();
    render(button, theme);
    button.addEventListener("click", () => {
      theme = theme === "dark" ? "light" : "dark";
      applyTheme(theme);
      try {
        window.localStorage.setItem(STORAGE_KEY, theme);
      } catch {}
      render(button, theme);
    });
  });
})();