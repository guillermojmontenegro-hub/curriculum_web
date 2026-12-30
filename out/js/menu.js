/* Port del estado del menú móvil de components/site-header.tsx: el botón
   alterna ☰/×, aria-expanded y la clase `is-open` del bloque de navegación.
   El original además cierra el menú al hacer click en la marca, los links,
   el toggle de tema y el de idioma; acá se reproducen con listeners. */
(() => {
  const trigger = document.querySelector(".menu-trigger");
  const links = document.getElementById("main-navigation");
  if (!trigger || !links) {
    return;
  }

  function setOpen(open) {
    trigger.setAttribute("aria-expanded", open ? "true" : "false");
    trigger.textContent = open ? "×" : "☰";
    links.classList.toggle("is-open", open);
  }

  trigger.addEventListener("click", () => {
    setOpen(trigger.getAttribute("aria-expanded") !== "true");
  });

  links.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => setOpen(false));
  });

  const brand = document.querySelector(".editorial-brand");
  if (brand) {
    brand.addEventListener("click", () => setOpen(false));
  }

  const themeButton = links.querySelector(".theme-toggle");
  if (themeButton) {
    themeButton.addEventListener("click", () => setOpen(false));
  }
})();