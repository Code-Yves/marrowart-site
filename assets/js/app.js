(function () {
  "use strict";

  const REGIONS = {
    CA: {
      code: "CAD",
      symbol: "$",
      rate: 1.0,
      shipNote: "Printed in Canada · Free tracked shipping (3–5 business days)",
      heroNote: "Designed & Printed in Canada · Free Shipping"
    },
    US: {
      code: "USD",
      symbol: "$",
      rate: 0.72,
      shipNote: "Printed locally in the US · Free tracked shipping (3–5 business days)",
      heroNote: "Printed Locally in USA · Free Shipping"
    },
    EU: {
      code: "EUR",
      symbol: "€",
      rate: 0.67,
      shipNote: "Printed locally in Europe · Free tracked shipping (3–6 business days)",
      heroNote: "Printed Locally in Europe · Free Shipping"
    },
    WORLD: {
      code: "USD",
      symbol: "$",
      rate: 0.72,
      shipNote: "Global local routing · Free tracked shipping worldwide",
      heroNote: "Designed in Canada · Free Worldwide Shipping"
    }
  };

  function detectRegion() {
    try {
      const saved = localStorage.getItem("marrow_region_v1");
      if (saved && REGIONS[saved]) return saved;
    } catch (e) {}

    try {
      const tz = (Intl.DateTimeFormat().resolvedOptions().timeZone || "").toLowerCase();
      const caZones = [
        "america/toronto", "america/montreal", "america/vancouver", "america/edmonton",
        "america/winnipeg", "america/halifax", "america/st_johns", "america/regina",
        "america/moncton", "america/glace_bay", "america/goose_bay", "america/whitehorse",
        "america/yellowknife", "america/iqaluit", "america/thunder_bay", "america/nipigon",
        "america/rainy_river", "america/atikokan", "america/swift_current", "america/dawson",
        "america/dawson_creek", "america/fort_nelson", "america/creston", "america/cambridge_bay",
        "america/rankin_inlet", "america/resolute", "america/inuvik", "canada/"
      ];
      if (caZones.some(function (z) { return tz === z || tz.indexOf(z) === 0; })) return "CA";

      const usZones = [
        "america/new_york", "america/chicago", "america/denver", "america/los_angeles",
        "america/phoenix", "america/anchorage", "america/detroit", "america/indiana/",
        "america/kentucky/", "america/north_dakota/", "america/boise", "america/juneau",
        "america/sitka", "america/nome", "america/adak", "pacific/honolulu", "us/"
      ];
      if (usZones.some(function (z) { return tz === z || tz.indexOf(z) === 0; })) return "US";

      if (tz.indexOf("europe/") === 0 || tz === "atlantic/reykjavik" || tz === "atlantic/azores" || tz === "atlantic/canary") {
        return "EU";
      }
    } catch (e) {}

    try {
      const langs = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ""]).map(function (l) {
        return String(l).toLowerCase();
      });
      if (langs.some(function (l) { return l.indexOf("-ca") !== -1; })) return "CA";
      if (langs.some(function (l) { return l.indexOf("-us") !== -1; })) return "US";
      const euCodes = ["-gb", "-uk", "-de", "-fr", "-nl", "-se", "-fi", "-no", "-dk", "-pl", "-es", "-it", "-pt", "-be", "-at", "-ch", "-ie", "-cz", "-hu", "-ro", "-gr"];
      if (langs.some(function (l) { return euCodes.some(function (c) { return l.indexOf(c) !== -1; }); })) return "EU";
    } catch (e) {}

    return "WORLD";
  }

  const CFG = window.MARROW_CONFIG || {};
  const IS_RETIRED = String(CFG.dropStatus || "open").toLowerCase() === "retired";
  const MINTED_MAP = CFG.mintedByPlate || {};

  let currentRegion = detectRegion();
  let activeIdx = null;
  let activeSize = "L";
  let showingPlate = false;
  let bag = [];

  const editions = (window.MARROW_EDITIONS || []).map(function (e) {
    const copy = Object.assign({}, e);
    copy.minted = Math.max(0, Number(MINTED_MAP[copy.num] || 0));
    return copy;
  });
  const codes = window.MARROW_CODES || {};

  function loadSavedBag() {
    try {
      const saved = JSON.parse(localStorage.getItem("marrow_bag_v2") || "[]");
      if (Array.isArray(saved)) {
        bag = saved.filter(function (item) {
          return editions[item.idx] && !IS_RETIRED;
        });
      }
    } catch (e) {
      bag = [];
    }
  }

  function saveBag() {
    try {
      localStorage.setItem("marrow_bag_v2", JSON.stringify(bag));
    } catch (e) {}
  }

  function fmtPrice(cad) {
    const r = REGIONS[currentRegion];
    const val = Math.round(cad * r.rate);
    return r.symbol + val + " " + r.code;
  }

  let revealObserver = null;
  function observeReveals() {
    const targets = document.querySelectorAll(".reveal:not(.is-visible)");
    if (!targets.length) return;
    if (typeof IntersectionObserver === "undefined") {
      targets.forEach(function (el) { el.classList.add("is-visible"); });
      return;
    }
    if (!revealObserver) {
      revealObserver = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-visible");
              revealObserver.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.08, rootMargin: "0px 0px -24px 0px" }
      );
    }
    targets.forEach(function (el) {
      revealObserver.observe(el);
    });
  }

  function renderBag() {
    const countEl = document.getElementById("bag-count");
    if (countEl) countEl.textContent = String(bag.length);

    const listEl = document.getElementById("drawer-items");
    const subEl = document.getElementById("drawer-subtotal");
    const charityEl = document.getElementById("drawer-charity");
    const checkoutBtn = document.getElementById("drawer-checkout");
    if (!listEl) return;

    if (bag.length === 0) {
      listEl.innerHTML = '<div style="color:var(--ash);font-size:12px;text-align:center;margin-top:40px;">Your archive bag is empty.<br/>Select any Drop 01 plate to claim a serialized piece.</div>';
      if (subEl) subEl.textContent = fmtPrice(0);
      if (charityEl) charityEl.textContent = "$0 CAD";
      if (checkoutBtn) checkoutBtn.disabled = true;
      return;
    }

    let totalCad = 0;
    listEl.innerHTML = "";
    bag.forEach(function (item, bIdx) {
      const ed = editions[item.idx];
      if (!ed) return;
      totalCad += ed.cad;
      const row = document.createElement("div");
      row.className = "bag-item";
      row.innerHTML =
        '<img src="' + ed.img + '" alt="' + ed.title + '" />' +
        '<div>' +
        '  <div class="bag-item-title">Plate ' + ed.roman + " · " + ed.name + "</div>" +
        '  <div class="bag-item-meta">' + ed.garment + " · Size " + item.size + " · " + fmtPrice(ed.cad) + "</div>" +
        "</div>" +
        '<button class="bag-remove" type="button" aria-label="Remove item">✕</button>';
      row.querySelector(".bag-remove").addEventListener("click", function () {
        bag.splice(bIdx, 1);
        saveBag();
        renderGrid();
        renderBag();
      });
      listEl.appendChild(row);
    });

    if (subEl) subEl.textContent = fmtPrice(totalCad);
    if (charityEl) charityEl.textContent = "$" + bag.length * 5 + " CAD";
    if (checkoutBtn) checkoutBtn.disabled = false;
  }

  function openDrawer() {
    const d = document.getElementById("bag-drawer");
    if (!d) return;
    renderBag();
    d.classList.add("open");
    document.body.style.overflow = "hidden";
  }

  function closeDrawer() {
    const d = document.getElementById("bag-drawer");
    if (!d) return;
    d.classList.remove("open");
    document.body.style.overflow = "";
  }

  function renderGrid() {
    const grid = document.getElementById("plate-grid");
    let totalMinted = 0;
    editions.forEach(function (ed) {
      totalMinted += ed.minted;
    });

    if (grid) {
      grid.innerHTML = "";
      editions.forEach(function (ed, idx) {
        const card = document.createElement("article");
        card.className = "plate-card reveal";
        card.style.transitionDelay = (idx % 3) * 55 + "ms";
        card.setAttribute("tabindex", "0");
        card.setAttribute("role", "button");
        card.setAttribute("aria-label", ed.title);

        let statusHtml;
        if (IS_RETIRED) {
          statusHtml = '<span class="sold-out">Retired · ' + ed.minted + " Made</span>";
        } else if (ed.minted > 0) {
          statusHtml = "<span>" + ed.minted + " Minted</span>";
        } else {
          statusHtml = "<span>Active Edition</span>";
        }

        card.innerHTML =
          '<div class="plate-media">' +
          '  <img src="' + ed.img + '" alt="' + ed.title + '" loading="lazy" />' +
          "</div>" +
          '<div class="plate-info">' +
          '  <div class="plate-top">' +
          '    <span class="plate-name"><span class="plate-num">' + ed.num + "</span>" + ed.name + "</span>" +
          '    <span class="plate-price">' + fmtPrice(ed.cad) + "</span>" +
          "  </div>" +
          '  <div class="plate-sub">' +
          "    <span>" + ed.garment + "</span>" +
          statusHtml +
          "  </div>" +
          "</div>";

        card.addEventListener("click", function () { openModal(idx); });
        card.addEventListener("keydown", function (ev) {
          if (ev.key === "Enter" || ev.key === " ") {
            ev.preventDefault();
            openModal(idx);
          }
        });
        grid.appendChild(card);
      });
      observeReveals();
    }

    const displayMinted = totalMinted + bag.length;
    const heroStatus = document.getElementById("hero-drop-status");
    const charityRaised = document.getElementById("charity-raised");
    const shirtsClaimed = document.getElementById("shirts-claimed");

    if (heroStatus) heroStatus.textContent = IS_RETIRED ? "Drop 01: Retired" : "Drop 01: Open";
    if (charityRaised) charityRaised.textContent = "$" + displayMinted * 5;
    if (shirtsClaimed) {
      shirtsClaimed.textContent = displayMinted + (displayMinted === 1 ? " Shirt Minted" : " Shirts Minted");
    }
  }

  function openModal(idx) {
    activeIdx = (idx + editions.length) % editions.length;
    showingPlate = false;
    const ed = editions[activeIdx];
    const backdrop = document.getElementById("plate-modal");
    if (!backdrop || !ed) return;

    document.getElementById("modal-img").src = ed.img;
    document.getElementById("modal-img").alt = ed.title;
    document.getElementById("modal-kicker").textContent =
      "DROP 01: REFLECTION · PLATE " + ed.roman + " (" + ed.num + "/" + String(editions.length).padStart(2, "0") + ")";
    document.getElementById("modal-title").textContent = ed.name;
    document.getElementById("modal-price").textContent = fmtPrice(ed.cad) + " · Free Tracked Shipping";
    document.getElementById("modal-desc").textContent = ed.desc;
    document.getElementById("modal-garment").textContent =
      "Comfort Colors 1717 · 6.1 oz garment-dyed " + ed.garment + " cotton (soft broken-in fit)";
    document.getElementById("modal-ship").textContent = REGIONS[currentRegion].shipNote;
    document.getElementById("modal-toggle").textContent = "Inspect Raw Plate";

    const serialSpec = document.getElementById("modal-serial-spec");
    if (serialSpec) {
      if (IS_RETIRED) {
        serialSpec.textContent = "Permanently retired · " + ed.minted + " serialized pieces ever made";
      } else if (ed.minted > 0) {
        serialSpec.textContent = "Unique inside-neck serial stamp · " + ed.minted + " minted so far (retires when Drop 02 launches)";
      } else {
        serialSpec.textContent = "Unique sequential inside-neck serial stamp (verifiable anytime at marrowart.com/verify)";
      }
    }

    const claimBtn = document.getElementById("modal-claim");
    if (!IS_RETIRED) {
      claimBtn.disabled = false;
      claimBtn.textContent = "Add to Bag · Size " + activeSize;
    } else {
      claimBtn.disabled = true;
      claimBtn.textContent = "Archive Permanently Retired";
    }

    backdrop.classList.add("open");
    document.body.style.overflow = "hidden";
  }

  function closeModal() {
    const backdrop = document.getElementById("plate-modal");
    if (!backdrop) return;
    backdrop.classList.remove("open");
    document.body.style.overflow = "";
  }

  function verifyCode(rawInput) {
    const box = document.getElementById("verify-result");
    if (!box) return;
    const code = (rawInput || "").trim().toUpperCase();
    box.style.display = "block";

    const rec = codes[code];
    if (rec) {
      const liveMinted = Math.max(Number(MINTED_MAP[rec.plateNum] || 0), rec.serial || 1);
      const countLine = IS_RETIRED
        ? "<div><strong>FINAL EDITION SIZE:</strong> " + liveMinted + " EVER MADE · PERMANENTLY RETIRED</div>"
        : "<div><strong>MINTED SO FAR:</strong> " + liveMinted + " SHIRTS (DROP 01 OPEN · RETIRES WHEN DROP 02 LAUNCHES)</div>";

      box.style.borderLeftColor = "#2d9c8a";
      box.innerHTML =
        '<div style="color:#4fd1b8;letter-spacing:0.16em;margin-bottom:6px;">✓ AUTHENTIC MARROW ARCHIVE PIECE</div>' +
        "<div><strong>CODE:</strong> " + code + "</div>" +
        "<div><strong>DROP:</strong> " + rec.drop + "</div>" +
        "<div><strong>PLATE:</strong> " + rec.plate + " — " + rec.name + "</div>" +
        "<div><strong>GARMENT:</strong> Heavyweight " + rec.garment + " Tee</div>" +
        "<div><strong>YOUR SERIAL:</strong> " + rec.serialLabel + "</div>" +
        countLine;
    } else {
      box.style.borderLeftColor = "#b52626";
      box.innerHTML =
        '<div style="color:#e05252;letter-spacing:0.12em;">✕ CODE NOT FOUND IN DROP 01 ARCHIVE</div>' +
        '<div style="color:var(--ash);margin-top:4px;">Check the inside-neck stamp format (e.g. MRW-0101-007-KMPG).</div>';
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    loadSavedBag();

    function applyRegionUI() {
      const heroRegionNote = document.getElementById("hero-region-note");
      if (heroRegionNote && REGIONS[currentRegion]) {
        heroRegionNote.textContent = REGIONS[currentRegion].heroNote;
      }
      document.querySelectorAll(".region-btn").forEach(function (b) {
        const r = b.getAttribute("data-region");
        const isMatch = r === currentRegion || (currentRegion === "WORLD" && r === "US");
        b.classList.toggle("active", isMatch);
      });
    }
    applyRegionUI();

    // Hamburger navigation drawer
    const navDrawer = document.getElementById("nav-drawer");
    const menuOpenBtn = document.getElementById("menu-open");
    const menuCloseBtn = document.getElementById("menu-close");
    function openMenu() {
      if (!navDrawer) return;
      navDrawer.classList.add("open");
      document.body.style.overflow = "hidden";
      if (menuOpenBtn) menuOpenBtn.setAttribute("aria-expanded", "true");
    }
    function closeMenu() {
      if (!navDrawer) return;
      navDrawer.classList.remove("open");
      document.body.style.overflow = "";
      if (menuOpenBtn) menuOpenBtn.setAttribute("aria-expanded", "false");
    }
    if (menuOpenBtn) menuOpenBtn.addEventListener("click", openMenu);
    if (menuCloseBtn) menuCloseBtn.addEventListener("click", closeMenu);
    if (navDrawer) {
      navDrawer.addEventListener("click", function (ev) {
        if (ev.target === navDrawer) closeMenu();
      });
    }
    document.querySelectorAll(".drawer-nav-link").forEach(function (link) {
      link.addEventListener("click", closeMenu);
    });

    // Optional footer currency override
    document.querySelectorAll(".region-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        currentRegion = btn.getAttribute("data-region") || "CA";
        try { localStorage.setItem("marrow_region_v1", currentRegion); } catch (e) {}
        applyRegionUI();
        renderGrid();
        renderBag();
      });
    });

    // Modal controls + prev/next plate navigation
    const closeBtn = document.getElementById("modal-close");
    const backdrop = document.getElementById("plate-modal");
    const prevBtn = document.getElementById("modal-prev");
    const nextBtn = document.getElementById("modal-next");
    if (closeBtn) closeBtn.addEventListener("click", closeModal);
    if (prevBtn) prevBtn.addEventListener("click", function () { if (activeIdx !== null) openModal(activeIdx - 1); });
    if (nextBtn) nextBtn.addEventListener("click", function () { if (activeIdx !== null) openModal(activeIdx + 1); });
    if (backdrop) {
      backdrop.addEventListener("click", function (ev) {
        if (ev.target === backdrop) closeModal();
      });
    }

    document.addEventListener("keydown", function (ev) {
      const modalOpen = backdrop && backdrop.classList.contains("open");
      if (ev.key === "Escape") {
        closeModal();
        closeDrawer();
        closeMenu();
      } else if (modalOpen && ev.key === "ArrowLeft") {
        openModal(activeIdx - 1);
      } else if (modalOpen && ev.key === "ArrowRight") {
        openModal(activeIdx + 1);
      }
    });

    const toggleBtn = document.getElementById("modal-toggle");
    if (toggleBtn) {
      toggleBtn.addEventListener("click", function () {
        if (activeIdx === null) return;
        const ed = editions[activeIdx];
        showingPlate = !showingPlate;
        document.getElementById("modal-img").src = showingPlate ? ed.plateImg : ed.img;
        toggleBtn.textContent = showingPlate ? "Shirt View" : "Inspect Raw Plate";
      });
    }

    document.querySelectorAll(".size-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        activeSize = btn.getAttribute("data-size") || "L";
        document.querySelectorAll(".size-btn").forEach(function (b) {
          b.classList.toggle("active", b === btn);
        });
        if (activeIdx !== null && !IS_RETIRED) {
          document.getElementById("modal-claim").textContent = "Add to Bag · Size " + activeSize;
        }
      });
    });

    const claimBtn = document.getElementById("modal-claim");
    if (claimBtn) {
      claimBtn.addEventListener("click", function () {
        if (activeIdx === null || IS_RETIRED) return;
        bag.push({ idx: activeIdx, size: activeSize });
        saveBag();
        renderGrid();
        renderBag();
        closeModal();
        openDrawer();
      });
    }

    // Bag Drawer controls
    const openBagBtn = document.getElementById("bag-open");
    const closeBagBtn = document.getElementById("drawer-close");
    const bagDrawer = document.getElementById("bag-drawer");
    const checkoutBtn = document.getElementById("drawer-checkout");
    if (openBagBtn) openBagBtn.addEventListener("click", openDrawer);
    if (closeBagBtn) closeBagBtn.addEventListener("click", closeDrawer);
    if (bagDrawer) {
      bagDrawer.addEventListener("click", function (ev) {
        if (ev.target === bagDrawer) closeDrawer();
      });
    }
    if (checkoutBtn) {
      checkoutBtn.addEventListener("click", function () {
        const msg = document.getElementById("drawer-status");
        if (!bag.length) return;
        const mode = (CFG.checkoutMode || "waitlist").toLowerCase();

        if (mode === "shopify" && CFG.shopifyDomain) {
          const counts = {};
          const missing = [];
          bag.forEach(function (item) {
            const ed = editions[item.idx];
            if (!ed) return;
            const plateMap = (CFG.shopifyVariants || {})[ed.num] || {};
            const vid = plateMap[item.size];
            if (vid) counts[vid] = (counts[vid] || 0) + 1;
            else missing.push("Plate " + ed.roman + " (" + item.size + ")");
          });
          if (missing.length === 0 && Object.keys(counts).length > 0) {
            const pairs = Object.keys(counts).map(function (vid) { return vid + ":" + counts[vid]; });
            const domain = CFG.shopifyDomain.replace(/^https?:\/\//, "").replace(/\/+$/, "");
            window.location.href = "https://" + domain + "/cart/" + pairs.join(",");
            return;
          }
        }

        if (mode === "stripe" && CFG.stripeLinks) {
          const links = [];
          bag.forEach(function (item) {
            const ed = editions[item.idx];
            if (ed && CFG.stripeLinks[ed.num]) links.push({ ed: ed, size: item.size, url: CFG.stripeLinks[ed.num] });
          });
          if (links.length === 1 && bag.length === 1) {
            window.open(links[0].url, "_blank", "noopener");
            return;
          }
          if (links.length > 0 && msg) {
            msg.style.display = "block";
            msg.innerHTML =
              "Complete each plate checkout:<br/>" +
              links.map(function (l) {
                return '<a href="' + l.url + '" target="_blank" rel="noopener" style="color:var(--ink);text-decoration:underline;display:inline-block;margin:4px 6px;">Plate ' + l.ed.roman + " (" + l.size + ") →</a>";
              }).join("");
            return;
          }
        }

        const email = CFG.contactEmail || "hello@marrowart.com";
        const summary = bag.map(function (item) {
          const ed = editions[item.idx];
          return ed ? "Plate " + ed.roman + " — " + ed.name + " (" + ed.garment + ", Size " + item.size + ")" : "";
        }).filter(Boolean).join("\n");
        const mailto =
          "mailto:" + encodeURIComponent(email) +
          "?subject=" + encodeURIComponent("MARROW Drop 01 Reservation Request") +
          "&body=" + encodeURIComponent("Hi MARROW,\n\nPlease notify me as soon as checkout opens for:\n" + summary + "\n\nShipping region: " + currentRegion + "\n");
        if (msg) {
          msg.style.display = "block";
          msg.innerHTML = 'Drop 01 online checkout opens shortly. <a href="' + mailto + '" style="color:var(--ink);text-decoration:underline;">Email to reserve your bag</a> or join Drop 02 Early Access in the menu.';
        }
      });
    }

    // Verify form (/verify/index.html)
    const verifyForm = document.getElementById("verify-form");
    const verifyInput = document.getElementById("verify-input");
    if (verifyForm && verifyInput) {
      verifyForm.addEventListener("submit", function (ev) {
        ev.preventDefault();
        verifyCode(verifyInput.value);
      });
      const params = new URLSearchParams(window.location.search);
      const qCode = params.get("code");
      if (qCode) {
        verifyInput.value = qCode.toUpperCase();
        verifyCode(qCode);
      }
    }

    document.querySelectorAll("[data-sample-code]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const c = btn.getAttribute("data-sample-code");
        if (verifyInput) verifyInput.value = c;
        verifyCode(c);
      });
    });

    // Waitlist form (inside hamburger drawer)
    const waitlistForm = document.getElementById("waitlist-form");
    if (waitlistForm) {
      waitlistForm.addEventListener("submit", function (ev) {
        ev.preventDefault();
        const input = waitlistForm.querySelector('input[type="email"]');
        const submitBtn = waitlistForm.querySelector('button[type="submit"]');
        const msg = document.getElementById("waitlist-msg");
        const userEmail = input ? input.value.trim() : "";
        if (!userEmail) return;

        if (CFG.waitlistEndpoint) {
          if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = "Joining..."; }
          fetch(CFG.waitlistEndpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify({ email: userEmail, region: currentRegion, source: "marrowart.com" })
          })
            .then(function (res) {
              if (!res.ok) throw new Error("Request failed");
              if (msg) { msg.style.display = "block"; msg.style.color = "#4fd1b8"; msg.textContent = "You're on the MARROW early-access list."; }
              waitlistForm.reset();
            })
            .catch(function () {
              if (msg) {
                msg.style.display = "block"; msg.style.color = "#e05252";
                msg.innerHTML = 'Could not submit right now. Email <a href="mailto:' + (CFG.contactEmail || "hello@marrowart.com") + '" style="color:var(--ink);text-decoration:underline;">' + (CFG.contactEmail || "hello@marrowart.com") + "</a>.";
              }
            })
            .finally(function () {
              if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = "Join"; }
            });
          return;
        }

        try {
          const list = JSON.parse(localStorage.getItem("marrow_waitlist_v1") || "[]");
          if (list.indexOf(userEmail) === -1) list.push(userEmail);
          localStorage.setItem("marrow_waitlist_v1", JSON.stringify(list));
        } catch (e) {}
        if (msg) {
          msg.style.display = "block";
          msg.style.color = "#4fd1b8";
          msg.textContent = "You're on the Drop 02 early-access list.";
        }
        waitlistForm.reset();
      });
    }

    // Optional Charity Partner badge from config.js
    const partnerEl = document.getElementById("charity-partner-line");
    if (partnerEl && CFG.charityPartner && CFG.charityPartner.name) {
      partnerEl.style.display = "block";
      const linkHtml = CFG.charityPartner.url
        ? '<a href="' + CFG.charityPartner.url + '" target="_blank" rel="noopener" style="text-decoration:underline;color:var(--ink);">' + CFG.charityPartner.name + "</a>"
        : "<strong>" + CFG.charityPartner.name + "</strong>";
      partnerEl.innerHTML = "Drop 01 Charity Partner: " + linkHtml + (CFG.charityPartner.note ? " — " + CFG.charityPartner.note : "");
    }

    renderGrid();
    renderBag();
    observeReveals();
  });

  // Click-to-zoom lightbox for enlarged shirt inspection
  (function initLightbox() {
    const modalImg = document.getElementById("modal-img");
    const lb = document.getElementById("img-lightbox");
    const lbImg = document.getElementById("lightbox-img");
    const lbClose = document.getElementById("lightbox-close");
    if (!modalImg || !lb || !lbImg) return;

    function openLb() {
      lbImg.src = modalImg.src;
      lbImg.alt = modalImg.alt;
      lb.classList.add("open");
    }
    function closeLb() {
      lb.classList.remove("open");
    }
    modalImg.addEventListener("click", openLb);
    if (lbClose) lbClose.addEventListener("click", function (e) { e.stopPropagation(); closeLb(); });
    lb.addEventListener("click", closeLb);
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && lb.classList.contains("open")) {
        ev.stopPropagation();
        closeLb();
      }
    });
  })();
})();
