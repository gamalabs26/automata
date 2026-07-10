/* ============================================================
   AUTÓMATA — dos mecanismos vivos:
   (1) Bartolo, el conserje SVG, sigue tu cursor con la mirada,
       parpadea y deambula cuando lo dejas solo.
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
  const cabeza = document.getElementById("cabeza");
  const irises = [...busto.querySelectorAll(".iris")];
  const parpados = [...busto.querySelectorAll(".parpado")];
  const cejas = document.getElementById("cejas");

  // objetivo y estado suavizado de la mirada (-1..1 en ambos ejes)
  let tx = 0, ty = 0, gx = 0, gy = 0;
  let ultimaSenal = 0;

  addEventListener("pointermove", e => {
    const r = busto.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height * 0.45;
    tx = clamp((e.clientX - cx) / (innerWidth * 0.5), -1, 1);
    ty = clamp((e.clientY - cy) / (innerHeight * 0.55), -1, 1);
    ultimaSenal = performance.now();
  }, { passive: true });
  addEventListener("touchmove", e => {
    const t = e.touches[0];
    const r = busto.getBoundingClientRect();
    tx = clamp((t.clientX - (r.left + r.width / 2)) / (innerWidth * 0.5), -1, 1);
    ty = clamp((t.clientY - (r.top + r.height * 0.45)) / (innerHeight * 0.55), -1, 1);
    ultimaSenal = performance.now();
  }, { passive: true });

  function mirada(now) {
    // solo: deambula lento buscando a alguien
    if (now - ultimaSenal > 3200 && !reduce) {
      tx = Math.sin(now / 1700) * 0.55;
      ty = Math.sin(now / 2300 + 1.3) * 0.3;
    }
    const k = reduce ? 1 : 0.085;
    gx += (tx - gx) * k;
    gy += (ty - gy) * k;

    const ojoDX = gx * 9, ojoDY = gy * 6;
    for (const ir of irises) ir.setAttribute("transform", `translate(${ojoDX.toFixed(2)} ${ojoDY.toFixed(2)})`);
    cabeza.setAttribute("transform", `rotate(${(gx * 4).toFixed(2)}) translate(${(gx * 5).toFixed(2)} ${(gy * 3).toFixed(2)})`);
    cejas.setAttribute("transform", `translate(0 ${(gy < -0.35 ? -3.5 : 0)})`);
  }

  // parpadeo: cae el párpado de latón un instante
  function parpadear() {
    if (reduce) return;
    for (const p of parpados) p.style.transform = "scaleY(1)";
    setTimeout(() => { for (const p of parpados) p.style.transform = "scaleY(0)"; }, 130);
    setTimeout(parpadear, 2600 + Math.random() * 3800);
  }
  for (const p of parpados) p.style.transition = "transform .09s ease-in";
  setTimeout(parpadear, 1800);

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
    parpado(v) { for (const p of parpados) p.style.transform = v ? "scaleY(1)" : "scaleY(0)"; },
  };
})();
