/* ============================================================
   AUTÓMATA — dos mecanismos vivos:
   (1) Bartolo, retrato de porcelana con ojos de cristal en blanco;
       dos iris de ámbar se posan encima y siguen tu cursor,
       y deambulan cuando lo dejas solo.
   (2) El retrato de Constanza se deja ver por dentro: un lente
       de rayos X (máscara radial CSS) persigue tu cursor.
   Sin librerías. Claude (Fable 5), 2026.
   ============================================================ */
(() => {
  "use strict";

  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

  /* ================== 1 · LA MIRADA DE BARTOLO ================== */
  const busto = document.getElementById("busto");
  const irisEls = [...busto.querySelectorAll(".iris")];

  // objetivo y estado suavizado de la mirada (-1..1 en ambos ejes)
  let tx = 0, ty = 0, gx = 0, gy = 0;
  let ultimaSenal = 0;

  function apuntar(px, py) {
    const r = busto.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height * 0.42;
    tx = clamp((px - cx) / (innerWidth * 0.5), -1, 1);
    ty = clamp((py - cy) / (innerHeight * 0.5), -1, 1);
    ultimaSenal = performance.now();
  }
  addEventListener("pointermove", e => apuntar(e.clientX, e.clientY), { passive: true });
  addEventListener("touchmove", e => { const t = e.touches[0]; if (t) apuntar(t.clientX, t.clientY); }, { passive: true });

  function mirada(now) {
    // solo: deambula lento buscando a alguien
    if (now - ultimaSenal > 3200 && !reduce) {
      tx = Math.sin(now / 1700) * 0.6;
      ty = Math.sin(now / 2300 + 1.3) * 0.32;
    }
    const k = reduce ? 1 : 0.09;
    gx += (tx - gx) * k;
    gy += (ty - gy) * k;
    // los iris se desplazan una fracción de su propio tamaño hacia el cursor
    // (más en horizontal que en vertical, para no chocar con los párpados)
    const w = irisEls[0] ? irisEls[0].getBoundingClientRect().width : 30;
    busto.style.setProperty("--gx", (gx * w * 0.34).toFixed(2) + "px");
    busto.style.setProperty("--gy", (gy * w * 0.16).toFixed(2) + "px");
  }

  /* ================== 2 · RAYOS X DE CONSTANZA ================== */
  const marco = document.getElementById("lente-marco");
  const xray = marco.querySelector(".radio-xray");
  const lente = marco.querySelector(".radio-lente");
  let lx = -999, ly = -999, lgx = -999, lgy = -999, dentro = false;

  function puntoLocal(cx, cy) {
    const r = marco.getBoundingClientRect();
    return [cx - r.left, cy - r.top, r];
  }
  marco.addEventListener("pointermove", e => {
    const [x, y] = puntoLocal(e.clientX, e.clientY);
    lx = x; ly = y; dentro = true;
    if (lgx < -500) { lgx = x; lgy = y; } // primera entrada: sin viaje desde -999
  }, { passive: true });
  marco.addEventListener("pointerleave", () => { dentro = false; });
  marco.addEventListener("touchmove", e => {
    const t = e.touches[0];
    const [x, y, r] = puntoLocal(t.clientX, t.clientY);
    if (x >= 0 && y >= 0 && x <= r.width && y <= r.height) { lx = x; ly = y; dentro = true; }
  }, { passive: true });
  marco.addEventListener("touchend", () => { setTimeout(() => { dentro = false; }, 900); });

  function lenteFrame() {
    if (!dentro && lgx > -500) { // al salir, el lente se desvanece hacia su última posición
      lx = -999; ly = -999;
    }
    const k = reduce ? 1 : 0.16;
    lgx += (lx - lgx) * k;
    lgy += (ly - lgy) * k;
    if (lgx < -500 && !dentro) { lgx = -999; lgy = -999; }
    xray.style.setProperty("--mx", lgx.toFixed(1) + "px");
    xray.style.setProperty("--my", lgy.toFixed(1) + "px");
    lente.style.transform = `translate(${(lgx - 105).toFixed(1)}px, ${(lgy - 105).toFixed(1)}px)`;
    lente.style.opacity = dentro ? "1" : "0";
  }

  /* ================== bucle ================== */
  function frame(now) {
    mirada(now);
    lenteFrame();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // Ganchos de QA: fijar mirada y lente de forma síncrona
  window.__at = {
    mirar(nx, ny) { tx = gx = nx; ty = gy = ny; ultimaSenal = performance.now() + 1e7; mirada(performance.now()); },
    lente(x, y) { lx = lgx = x; ly = lgy = y; dentro = true; lenteFrame(); },
  };
})();
