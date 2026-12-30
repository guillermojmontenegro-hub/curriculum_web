/* Port de components/local-time.tsx: reloj es-AR con zona
   America/Argentina/Buenos_Aires en formato 24h (h23), primer pintado
   inmediato y refresco cada 10 segundos. El markup tiene un span
   `[data-local-time]` que recibe un <time> (equivale a <LocalTime />). */
(() => {
  const clock = new Intl.DateTimeFormat("es-AR", {
    timeZone: "America/Argentina/Buenos_Aires",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });

  const slots = document.querySelectorAll("[data-local-time]");
  if (slots.length === 0) {
    return;
  }

  function update() {
    const value = clock.format(new Date());
    slots.forEach((slot) => {
      let time = slot.querySelector("time");
      if (!time) {
        time = document.createElement("time");
        slot.appendChild(time);
      }
      time.textContent = value;
    });
  }

  update();
  window.setInterval(update, 10000);
})();