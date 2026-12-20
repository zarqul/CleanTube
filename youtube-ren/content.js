/*
 * CleanTube – innholdsskript.
 * - Slår CSS-reglene av/på etter innstillingene.
 * - Sender /shorts/<id> videre til vanlig videospiller (/watch?v=<id>).
 * - Skjuler tekstbaserte Shorts-elementer (filterbrikker o.l.).
 * - Lukker Premium-popups ordentlig, slik at videoen ikke står på pause.
 */
(() => {
  "use strict";

  const DEFAULTS = { blockShorts: true, blockPremium: true, redirectShorts: true };
  let settings = { ...DEFAULTS };
  const root = document.documentElement;

  console.info("[CleanTube] aktiv på", location.href);

  // Slå på med en gang (før lagringen er lest), så Shorts ikke blinker forbi.
  apply();

  chrome.storage.sync.get(DEFAULTS, (stored) => {
    settings = { ...DEFAULTS, ...stored };
    apply();
  });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "sync") return;
    for (const [key, { newValue }] of Object.entries(changes)) settings[key] = newValue;
    apply();
  });

  function apply() {
    root.toggleAttribute("data-ytr-shorts", !!settings.blockShorts);
    root.toggleAttribute("data-ytr-premium", !!settings.blockPremium);
    redirectIfShorts();
    scan();
  }

  // ---------- Omdirigering av Shorts ----------
  function redirectIfShorts() {
    if (!settings.blockShorts || !settings.redirectShorts) return;
    const m = location.pathname.match(/^\/shorts\/([A-Za-z0-9_-]{6,})/);
    if (m) location.replace(`/watch?v=${m[1]}`);
  }

  // YouTube er en "single page app" – fang opp navigering internt.
  document.addEventListener("yt-navigate-start", redirectIfShorts, true);
  document.addEventListener("yt-navigate-finish", () => { redirectIfShorts(); scan(); }, true);
  window.addEventListener("popstate", redirectIfShorts);

  // Fang klikk på Shorts-lenker og åpne dem i vanlig spiller i stedet.
  document.addEventListener(
    "click",
    (e) => {
      if (!settings.blockShorts || !settings.redirectShorts) return;
      const a = e.target.closest && e.target.closest('a[href*="/shorts/"]');
      if (!a) return;
      const m = new URL(a.href, location.href).pathname.match(/^\/shorts\/([A-Za-z0-9_-]{6,})/);
      if (!m) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      location.assign(`/watch?v=${m[1]}`);
    },
    true
  );

  // ---------- Tekstbaserte treff ----------
  const SHORTS_WORDS = new Set(["shorts"]);
  const PREMIUM_PATTERNS = [
    /youtube premium/i,
    /prøv premium|prov premium|try premium|get premium|få premium/i,
    /premium.*(gratis|free|reklamefri|ad-free|ad free)/i,
  ];

  function mark(el, kind) {
    if (el && el.getAttribute("data-ytr-hidden") !== kind) el.setAttribute("data-ytr-hidden", kind);
  }

  function scan() {
    if (!document.body) return;

    if (settings.blockShorts) {
      // Filterbrikker øverst på startsiden/søk ("Shorts").
      document
        .querySelectorAll("yt-chip-cloud-chip-renderer, ytd-search-filter-renderer, chip-shape")
        .forEach((chip) => {
          const text = (chip.textContent || "").trim().toLowerCase();
          if (SHORTS_WORDS.has(text)) mark(chip.closest("yt-chip-cloud-chip-renderer") || chip, "shorts");
        });

      // Kanalfaner uten tab-title-attributt.
      document.querySelectorAll("yt-tab-shape, tp-yt-paper-tab").forEach((tab) => {
        if ((tab.textContent || "").trim().toLowerCase() === "shorts") mark(tab, "shorts");
      });

      // Seksjoner med overskrift "Shorts" (f.eks. i søk og Abonnementer).
      document
        .querySelectorAll("ytd-rich-section-renderer, ytd-rich-shelf-renderer, ytd-item-section-renderer, ytd-shelf-renderer")
        .forEach((sec) => {
          const title = sec.querySelector("#title, #title-text, h2, h3");
          if (title && (title.textContent || "").trim().toLowerCase() === "shorts") mark(sec, "shorts");
        });
    }

    if (settings.blockPremium) {
      // Popup nederst til venstre / dialog: klikk «Nei takk»/lukk slik at YouTube husker det.
      document
        .querySelectorAll("ytd-mealbar-promo-renderer, yt-mealbar-promo-renderer, yt-upsell-dialog-renderer")
        .forEach(dismissPromo);

      // Andre bannere med Premium-tekst på startsiden.
      document
        .querySelectorAll("ytd-rich-section-renderer, ytd-banner-promo-renderer, ytd-statement-banner-renderer")
        .forEach((el) => {
          if (el.querySelector("ytd-rich-item-renderer, ytd-video-renderer")) return; // ikke vanlige videohyller
          const text = el.textContent || "";
          if (PREMIUM_PATTERNS.some((re) => re.test(text))) mark(el, "premium");
        });
    }
  }

  function dismissPromo(promo) {
    if (promo.dataset.ytrDismissed) return;
    promo.dataset.ytrDismissed = "1";
    // Bare «avvis»-knappen – aldri en generisk knapp, den kan være «Prøv Premium».
    const btn = promo.querySelector("#dismiss-button button, #dismiss-button");
    if (btn) btn.click();

    const dialog = promo.closest("tp-yt-paper-dialog");
    if (dialog) {
      try { dialog.close && dialog.close(); } catch (_) {}
      dialog.style.display = "none";
    }
    root.setAttribute("data-ytr-backdrop-fix", "");
    setTimeout(() => root.removeAttribute("data-ytr-backdrop-fix"), 1500);

    // Popupen kan sette videoen på pause – start den igjen hvis den var i gang.
    const video = document.querySelector("video.html5-main-video");
    if (video && video.paused && video.currentTime > 0 && !video.ended) {
      video.play().catch(() => {});
    }
  }

  // ---------- Overvåk endringer i siden ----------
  let pending = false;
  const observer = new MutationObserver(() => {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => {
      pending = false;
      scan();
    });
  });

  function startObserver() {
    observer.observe(document.documentElement, { childList: true, subtree: true });
    scan();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startObserver, { once: true });
  } else {
    startObserver();
  }
})();
