(function () {
  "use strict";

  const REGIONS = {
    CA: {
      code: "CAD",
      symbol: "$",
      rate: 1.0,
      banner: "<strong>DESIGNED &amp; PRINTED IN CANADA</strong> · Free Tracked Canadian Shipping · $5 Per Shirt Donated to Charity",
      shipNote: "Printed in Canada · Free tracked shipping (3–5 business days)"
    },
    US: {
      code: "USD",
      symbol: "$",
      rate: 0.72,
      banner: "<strong>DESIGNED IN CANADA · PRINTED LOCALLY IN THE USA</strong> · Free Tracked US Shipping · No Duties · $5 to Charity",
      shipNote: "Printed locally in the US · Free tracked shipping (3–5 business days)"
    },
    EU: {
      code: "EUR",
      symbol: "€",
      rate: 0.67,
      banner: "<strong>DESIGNED IN CANADA · PRINTED LOCALLY IN EUROPE</strong> · Free Tracked EU/UK Shipping · $5 to Charity",
      shipNote: "Printed locally in Europe · Free tracked shipping (3–6 business days)"
    },
    WORLD: {
      code: "USD",
      symbol: "$",
      rate: 0.72,
      banner: "<strong>DESIGNED IN CANADA · SHIPPED WORLDWIDE</strong> · Free Tracked Global Shipping · $5 Per Shirt to Charity",
      shipNote: "Global local routing · Free tracked shipping worldwide"
    }
  };

  let currentRegion = "CA";
  let currentFilter = "ALL";
  let activeIdx = null;
  let activeSize = "L";
  let showingPlate = false;
  let bag = [];

  const editions = (window.MARROW_EDITIONS || []).map(function (e) {
    return Object.assign({}, e);
  });
  const codes = window.MARROW_CODES || {};

  function loadSavedBag() {
    try {
      const saved = JSON.parse(localStorage.getItem("marrow_bag_v1") || "[]");
      if (Array.isArray(saved)) {
        bag = saved;
        bag.forEach(function (item) {
          const ed = editions[item.idx];
          if (ed && ed.remaining > 0) ed.remaining -= 1;
        });
      }
    } catch (e) {
      bag = [];
    }
  }

  function saveBag() {
    try {
      localStorage.setItem("marrow_bag_v1", JSON.stringify(bag));
    } catch (e) {}
  }

  function fmtPrice(cad) {
    const r = REGIONS[currentRegion];
    const val = Math.round(cad * r.rate);
    return r.symbol + val + " " + r.code;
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
      listEl.innerHTML = '<div style="color:var(--ash);font-size:12px;text-align:center;margin-top:40px;">Your archive bag is empty.<br/>Select any Drop 01 plate to reserve a numbered edition.</div>';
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
        if (ed.remaining < 20) ed.remaining += 1;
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
    if (!grid) return;
    grid.innerHTML = "";

    let totalLeft = 0;
    editions.forEach(function (ed, idx) {
      totalLeft += ed.remaining;
      if (currentFilter !== "ALL" && ed.garment !== currentFilter) return;

      const card = document.createElement("article");
      card.className = "plate-card";
      card.style.setProperty("--card-accent", ed.accent);
      card.setAttribute("tabindex", "0");
      card.setAttribute("role", "button");
      card.setAttribute("aria-label", ed.title);

      const garmentBadge =
        ed.garment === "Vintage White"
          ? '<span class="badge-garment">White Tee</span>'
          : ed.garment === "Washed Grey"
          ? '<span class="badge-garment">Grey Tee</span>'
          : "";

      const availHtml =
        ed.remaining > 0
          ? "<span>" + ed.remaining + " / 20 Left</span>"
          : '<span class="sold-out">Retired · 0 / 20</span>';

      card.innerHTML =
        '<div class="plate-media">' +
        '  <img src="' + ed.img + '" alt="' + ed.title + '" loading="lazy" />' +
        '  <span class="badge-num">' + ed.num + '/20</span>' +
        garmentBadge +
        "</div>" +
        '<div class="plate-info">' +
        '  <div class="plate-top">' +
        '    <span class="plate-name">Plate ' + ed.roman + " · " + ed.name + "</span>" +
        '    <span class="plate-price">' + fmtPrice(ed.cad) + "</span>" +
        "  </div>" +
        '  <div class="plate-sub">' +
        "    <span>" + ed.garment + "</span>" +
        availHtml +
        "  </div>" +
        "</div>";

      card.addEventListener("click", function () {
        openModal(idx);
      });
      card.addEventListener("keydown", function (ev) {
        if (ev.key === "Enter" || ev.key === " ") {
          ev.preventDefault();
          openModal(idx);
        }
      });
      grid.appendChild(card);
    });

    const totalCap = editions.length * 20;
    const claimed = totalCap - totalLeft;
    const heroAvail = document.getElementById("hero-avail");
    const charityRaised = document.getElementById("charity-raised");
    const shirtsClaimed = document.getElementById("shirts-claimed");
    const meterFill = document.getElementById("meter-fill");

    if (heroAvail) heroAvail.textContent = totalLeft + " / " + totalCap;
    if (charityRaised) charityRaised.textContent = "$" + claimed * 5;
    if (shirtsClaimed) shirtsClaimed.textContent = claimed + " / " + totalCap + " Claimed";
    if (meterFill) meterFill.style.width = (claimed / Math.max(totalCap, 1)) * 100 + "%";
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
      "DROP 01: REFLECTION · PLATE " + ed.roman + " (" + ed.num + "/20)";
    document.getElementById("modal-title").textContent = ed.name;
    document.getElementById("modal-price").textContent = fmtPrice(ed.cad) + " · Free Tracked Shipping";
    document.getElementById("modal-desc").textContent = ed.desc;
    document.getElementById("modal-garment").textContent =
      "Heavyweight 6.1 oz+ " + ed.garment + " 100% ring-spun cotton (boxy fit)";
    document.getElementById("modal-ship").textContent = REGIONS[currentRegion].shipNote;
    document.getElementById("modal-toggle").textContent = "Inspect Raw Plate";

    const claimBtn = document.getElementById("modal-claim");
    if (ed.remaining > 0) {
      claimBtn.disabled = false;
      claimBtn.textContent = "Add to Bag · " + ed.remaining + " / 20 Left (" + activeSize + ")";
    } else {
      claimBtn.disabled = true;
      claimBtn.textContent = "Plate Permanently Retired";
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
      box.style.borderColor = "#2d9c8a";
      box.innerHTML =
        '<div style="color:#4fd1b8;letter-spacing:0.16em;margin-bottom:6px;">✓ AUTHENTIC MARROW ARCHIVE PIECE</div>' +
        "<div><strong>CODE:</strong> " + code + "</div>" +
        "<div><strong>DROP:</strong> " + rec.drop + "</div>" +
        "<div><strong>EDITION:</strong> " + rec.plate + " — " + rec.name + "</div>" +
        "<div><strong>GARMENT:</strong> Heavyweight " + rec.garment + " Tee</div>" +
        "<div><strong>NUMBER:</strong> " + rec.edition + " · NEVER REPRINTED</div>";
    } else {
      box.style.borderColor = "#b52626";
      box.innerHTML =
        '<div style="color:#e05252;letter-spacing:0.12em;">✕ CODE NOT FOUND IN DROP 01 ARCHIVE</div>' +
        '<div style="color:var(--ash);margin-top:4px;">Check the inside-neck stamp format (e.g. MRW-0103-07-CC32).</div>';
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    loadSavedBag();

    // Region switcher
    document.querySelectorAll(".region-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        currentRegion = btn.getAttribute("data-region") || "CA";
        document.querySelectorAll(".region-btn").forEach(function (b) {
          b.classList.toggle("active", b === btn);
        });
        const ribbon = document.getElementById("ribbon-text");
        if (ribbon) ribbon.innerHTML = REGIONS[currentRegion].banner;
        renderGrid();
        renderBag();
      });
    });

    // Garment filter bar
    document.querySelectorAll(".filter-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        currentFilter = btn.getAttribute("data-filter") || "ALL";
        document.querySelectorAll(".filter-btn").forEach(function (b) {
          b.classList.toggle("active", b === btn);
        });
        renderGrid();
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
        if (activeIdx !== null && editions[activeIdx].remaining > 0) {
          document.getElementById("modal-claim").textContent =
            "Add to Bag · " + editions[activeIdx].remaining + " / 20 Left (" + activeSize + ")";
        }
      });
    });

    const claimBtn = document.getElementById("modal-claim");
    if (claimBtn) {
      claimBtn.addEventListener("click", function () {
        if (activeIdx === null) return;
        const ed = editions[activeIdx];
        if (ed.remaining <= 0) return;
        ed.remaining -= 1;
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
        if (msg) {
          msg.style.display = "block";
          msg.textContent = "Checkout links activate once your Shopify Buy Button or Stripe Payment Links are connected.";
        }
      });
    }

    // Verify form (index.html & /verify/index.html)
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

    // Waitlist form
    const waitlistForm = document.getElementById("waitlist-form");
    if (waitlistForm) {
      waitlistForm.addEventListener("submit", function (ev) {
        ev.preventDefault();
        const msg = document.getElementById("waitlist-msg");
        if (msg) {
          msg.style.display = "block";
          msg.textContent = "You're on the Archive 02 early-access list.";
        }
        waitlistForm.reset();
      });
    }

    renderGrid();
    renderBag();
  });
})();
