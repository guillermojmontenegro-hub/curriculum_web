/* Port de components/motion-effects.tsx: agrega `motion-ready`, observa los
   `.reveal` con IntersectionObserver (threshold 0.01), registra los que
   aparecen después vía MutationObserver y mantiene `has-scrolled` con
   scrollY > 20. El cleanup del original es específico de React y no aplica
   en una página estática. */
(() => {
  const root = document.documentElement;

  root.classList.add("motion-ready");

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.01 },
  );

  const registerReveal = (element) => {
    if (!element.classList.contains("is-visible")) {
      observer.observe(element);
    }
  };

  document.querySelectorAll(".reveal").forEach(registerReveal);

  const mutationObserver = new MutationObserver((mutations) => {
    mutations.forEach((mutation) => {
      mutation.addedNodes.forEach((node) => {
        if (!(node instanceof HTMLElement)) {
          return;
        }

        if (node.matches(".reveal")) {
          registerReveal(node);
        }

        node.querySelectorAll(".reveal").forEach(registerReveal);
      });
    });
  });

  mutationObserver.observe(document.body, { childList: true, subtree: true });

  const syncScrollState = () => {
    root.classList.toggle("has-scrolled", window.scrollY > 20);
  };

  syncScrollState();
  window.addEventListener("scroll", syncScrollState, { passive: true });
})();