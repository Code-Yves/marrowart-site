(function () {
  "use strict";

  
  const IS_FR = (document.documentElement.lang || "").toLowerCase().startsWith("fr") || window.location.pathname.indexOf("/fr/") === 0;
  function edName(ed) { return (IS_FR && ed.nameFr) ? ed.nameFr : ed.name; }
  function edDesc(ed) { return (IS_FR && ed.descFr) ? ed.descFr : ed.desc; }
  function edGarment(ed) { return (IS_FR && ed.garmentFr) ? ed.garmentFr : ed.garment; }
  function edUrl(ed) { return IS_FR ? (ed.urlFr || ("/fr/editions/" + ed.handle + "/")) : (ed.urlEn || ("/editions/" + ed.handle + "/")); }
  function t(en, fr) { return IS_FR ? fr : en; }

  const REGIONS = {
    CA: {
      code: "CA",
      currency: "CAD",
      symbol: "$",
      rate: 1,
      shipNote: "Designed & printed in Canada · Free tracked shipping across Canada (no duties or customs)"
    }
  };

  function detectRegion() {
    return "CA";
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
    return r.symbol + val + " " + (r.currency || r.code);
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

    const bundleRow = document.getElementById("drawer-bundle-row");
    const bundleLabel = document.getElementById("drawer-bundle-label");
    const bundleVal = document.getElementById("drawer-bundle-val");

    if (bag.length === 0) {
      listEl.innerHTML = '<div style="color:var(--ash);font-size:12px;text-align:center;margin-top:40px;">' + t('Your archive bag is empty.<br/>$48 CAD each · Free Canadian shipping.', 'Votre sac d’archive est vide.<br/>48 $ CAD chacun · Livraison suivie gratuite au Canada.') + '</div>';
      if (bundleRow) bundleRow.style.display = "none";
      if (subEl) subEl.textContent = fmtPrice(0);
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
        '  <div class="bag-item-title">' + ed.num + " · " + edName(ed) + "</div>" +
        '  <div class="bag-item-meta">' + edGarment(ed) + t(" · Size ", " · Taille ") + item.size + " · " + fmtPrice(ed.cad) + "</div>" +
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

    if (bundleRow) bundleRow.style.display = "none";

    if (subEl) subEl.textContent = fmtPrice(totalCad);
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
        const detailSrc = ed.detailImg || ("/assets/images/details/plate-" + ed.num + ".jpg");
        const card = document.createElement("article");
        card.className = "plate-card plate-card-hover-detail reveal";
        card.style.transitionDelay = (idx % 2) * 55 + "ms";
        card.setAttribute("tabindex", "0");
        card.setAttribute("role", "button");
        card.setAttribute("aria-label", ed.title);

        let statusHtml;
        if (IS_RETIRED) {
          statusHtml = '<span class="sold-out">Retired · ' + ed.minted + " Made</span>";
        } else if (ed.minted > 0) {
          statusHtml = "<span>" + ed.minted + " Minted</span>";
        } else {
          statusHtml = "";
        }

        const wf = ed.plateImg.replace(/\.jpg$/i, ".webp");
        const w4 = ed.plateImg.replace(/\.jpg$/i, "-480.webp");
        const w8 = ed.plateImg.replace(/\.jpg$/i, "-800.webp");
        card.innerHTML =
          '<a class="plate-card-link" href="' + edUrl(ed) + '">' +
          '<div class="plate-media plate-media-gallery">' +
          '  <picture><source type="image/webp" srcset="' + w4 + ' 480w, ' + w8 + ' 800w, ' + wf + ' 1200w" sizes="(max-width:640px) 92vw, (max-width:1080px) 46vw, 420px" /><img class="plate-img-art" src="' + ed.plateImg + '" alt="' + edName(ed) + ' — MARROW" width="1200" height="1600" loading="lazy" decoding="async" /></picture>' +
          "</div>" +
          '<div class="plate-info">' +
          '  <div class="plate-top" style="margin-bottom:0;">' +
          '    <span class="plate-name"><span class="plate-num">' + ed.num + "</span>" + edName(ed) + "</span>" +
          '    <span class="plate-price">' + fmtPrice(ed.cad) + "</span>" +
          "  </div>" +
          (statusHtml ? '<div class="plate-sub" style="margin-top:4px;">' + statusHtml + "</div>" : "") +
          "</div></a>";
        if (false) card.innerHTML =
          '<div class="plate-media plate-media-gallery">' +
          '  <img class="plate-img-art" src="' + ed.plateImg + '" alt="' + ed.title + '" loading="lazy" />' +
          "</div>" +
          '<div class="plate-info">' +
          '  <div class="plate-top" style="margin-bottom:0;">' +
          '    <span class="plate-name"><span class="plate-num">' + ed.num + "</span>" + ed.name + "</span>" +
          '    <span class="plate-price">' + fmtPrice(ed.cad) + "</span>" +
          "  </div>" +
          (statusHtml ? '<div class="plate-sub" style="margin-top:4px;">' + statusHtml + "</div>" : "") +
          "</div>";

        card.addEventListener("click", function (ev) { if (ev.metaKey || ev.ctrlKey || ev.shiftKey) return; ev.preventDefault(); openModal(idx, "plate"); });
        card.addEventListener("keydown", function (ev) {
          if (ev.key === "Enter" || ev.key === " ") {
            ev.preventDefault();
            openModal(idx, "plate");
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

    if (heroStatus) heroStatus.textContent = IS_RETIRED ? "Archive Retired" : "Collection Open";
    if (charityRaised) charityRaised.textContent = "$" + displayMinted * 5;
    if (shirtsClaimed) {
      shirtsClaimed.textContent = displayMinted + (displayMinted === 1 ? " Shirt Minted" : " Shirts Minted");
    }
  }

  let activeModalView = "model";

  function setModalView(viewName) {
    if (activeIdx === null) return;
    const ed = editions[activeIdx];
    if (!ed) return;
    activeModalView = viewName || "model";
    showingPlate = activeModalView !== "model";
    const mMedia = document.getElementById("modal-media");
    if (mMedia) mMedia.classList.toggle("is-artwork", showingPlate);
    const detailSrc = ed.detailImg || ("/assets/images/details/plate-" + ed.num + ".jpg");
    const imgSrc = activeModalView === "plate" ? ed.plateImg : (activeModalView === "detail" ? detailSrc : ed.img);
    const mImg = document.getElementById("modal-img");
    if (mImg) {
      mImg.src = imgSrc;
      mImg.alt = ed.title + " (" + activeModalView + ")";
    }
    document.querySelectorAll(".modal-view-tab").forEach(function (tab) {
      const isMatch = tab.getAttribute("data-view") === activeModalView;
      tab.classList.toggle("active", isMatch);
      tab.setAttribute("aria-selected", isMatch ? "true" : "false");
    });
  }

  function openModal(idx, initialView) {
    activeIdx = (idx + editions.length) % editions.length;
    const ed = editions[activeIdx];
    const backdrop = document.getElementById("plate-modal");
    if (!backdrop || !ed) return;

    const detailSrc = ed.detailImg || ("/assets/images/details/plate-" + ed.num + ".jpg");
    const tPlate = document.getElementById("modal-thumb-plate");
    const tModel = document.getElementById("modal-thumb-model");
    const tDetail = document.getElementById("modal-thumb-detail");
    if (tPlate) { tPlate.src = ed.plateImg; tPlate.alt = ed.name + " artwork"; }
    if (tModel) { tModel.src = ed.img; tModel.alt = ed.name + " on model"; }
    if (tDetail) { tDetail.src = detailSrc; tDetail.alt = ed.name + " fabric detail"; }

    setModalView(initialView || activeModalView || "plate");
    const kickerEl = document.getElementById("modal-kicker");
    if (kickerEl) kickerEl.textContent = "MARROW ARCHIVE  ·  " + ed.num + " / " + String(editions.length).padStart(2, "0");
    const titleEl = document.getElementById("modal-title");
    if (titleEl) titleEl.textContent = edName(ed);
    const priceEl = document.getElementById("modal-price");
    if (priceEl) priceEl.textContent = fmtPrice(ed.cad) + t("  ·  Free Canadian Shipping", "  ·  Livraison suivie gratuite au Canada");
    const descEl = document.getElementById("modal-desc");
    if (descEl) descEl.textContent = edDesc(ed);
    const garmentEl = document.getElementById("modal-garment");
    if (garmentEl) garmentEl.textContent = "Comfort Colors 1717 6,1 oz · " + edGarment(ed);
    const shipEl = document.getElementById("modal-ship");
    if (shipEl) shipEl.textContent = REGIONS[currentRegion].shipNote;

    const serialSpec = document.getElementById("modal-serial-spec");
    if (serialSpec) {
      if (IS_RETIRED) {
        serialSpec.textContent = "Retired · " + ed.minted + " serialized pieces made";
      } else if (ed.minted > 0) {
        serialSpec.textContent = "Serialized neck stamp · " + ed.minted + " minted";
      } else {
        serialSpec.textContent = "Serialized inside-neck stamp (verify)";
      }
    }

    const claimBtn = document.getElementById("modal-claim");
    if (claimBtn) {
      if (!IS_RETIRED) {
        claimBtn.disabled = false;
        claimBtn.textContent = t("Add to Bag  ·  Size ", "Ajouter au sac  ·  Taille ") + activeSize + "  ·  " + fmtPrice(ed.cad);
      } else {
        claimBtn.disabled = true;
        claimBtn.textContent = "Archive Permanently Retired";
      }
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
        : "<div><strong>MINTED SO FAR:</strong> " + liveMinted + " SHIRTS (ACTIVE RUN · RETIRES WHEN NEW ART ROTATES IN)</div>";

      box.style.borderLeftColor = "#2d9c8a";
      box.innerHTML =
        '<div style="color:#4fd1b8;letter-spacing:0.16em;margin-bottom:6px;">' + t('✓ AUTHENTIC MARROW ARCHIVE PIECE', '✓ PIÈCE D’ARCHIVE MARROW AUTHENTIQUE') + '</div>' +
        "<div><strong>CODE:</strong> " + code + "</div>" +
        "<div><strong>DROP:</strong> " + rec.drop + "</div>" +
        "<div><strong>PLATE:</strong> " + rec.plate + " — " + rec.name + "</div>" +
        "<div><strong>GARMENT:</strong> Heavyweight " + rec.garment + " Tee</div>" +
        "<div><strong>YOUR SERIAL:</strong> " + rec.serialLabel + "</div>" +
        countLine;
    } else {
      box.style.borderLeftColor = "#b52626";
      box.innerHTML =
        '<div style="color:#e05252;letter-spacing:0.12em;">' + t('✕ CODE NOT FOUND IN MARROW ARCHIVE', '✕ CODE INTROUVABLE DANS L’ARCHIVE MARROW') + '</div>' +
        '<div style="color:var(--ash);margin-top:4px;">' + t('Check the inside-neck stamp format (e.g. MRW-0101-007-KMPG).', 'Vérifiez le format du code imprimé au col (ex. MRW-0101-007-KMPG).') + '</div>';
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
    if (menuOpenBtn) {
      menuOpenBtn.addEventListener("click", function () {
        if (navDrawer && navDrawer.classList.contains("open")) closeMenu();
        else openMenu();
      });
    }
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

    document.querySelectorAll(".modal-view-tab").forEach(function (tab) {
      tab.addEventListener("click", function () {
        setModalView(tab.getAttribute("data-view") || "model");
      });
    });

    document.querySelectorAll(".size-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        activeSize = btn.getAttribute("data-size") || "L";
        document.querySelectorAll(".size-btn").forEach(function (b) {
          b.classList.toggle("active", b === btn);
        });
        if (activeIdx !== null && !IS_RETIRED) {
          document.getElementById("modal-claim").textContent = t("Add to Bag  ·  Size ", "Ajouter au sac  ·  Taille ") + activeSize + "  ·  " + fmtPrice(editions[activeIdx].cad);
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

        const email = CFG.contactEmail || "hey@marrowart.com";
        const summary = bag.map(function (item) {
          const ed = editions[item.idx];
          return ed ? "Plate " + ed.roman + " — " + ed.name + " (" + ed.garment + ", Size " + item.size + ")" : "";
        }).filter(Boolean).join("\n");
        const mailto =
          "mailto:" + encodeURIComponent(email) +
          "?subject=" + encodeURIComponent("MARROW Order Reservation Request") +
          "&body=" + encodeURIComponent("Hi MARROW,\n\nPlease notify me as soon as checkout opens for:\n" + summary + "\n\nShipping region: " + currentRegion + "\n");
        if (msg) {
          msg.style.display = "block";
          msg.innerHTML = '' + t('Online checkout opens shortly. ', 'La caisse en ligne ouvre sous peu. ') + '<a href="' + mailto + '" style="color:var(--ink);text-decoration:underline;">' + t('Email to reserve your bag</a> or join Early Access in the menu.', 'Écrivez-nous pour réserver votre sac</a> ou inscrivez-vous à l’accès prioritaire dans le menu.') + '';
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
              if (msg) { msg.style.display = "block"; msg.style.color = "#4fd1b8"; msg.textContent = t("You're on the MARROW early-access list.", "Vous êtes inscrit sur la liste d’accès prioritaire MARROW."); }
              waitlistForm.reset();
            })
            .catch(function () {
              if (msg) {
                msg.style.display = "block"; msg.style.color = "#e05252";
                msg.innerHTML = 'Could not submit right now. Email <a href="mailto:' + (CFG.contactEmail || "hey@marrowart.com") + '" style="color:var(--ink);text-decoration:underline;">' + (CFG.contactEmail || "hey@marrowart.com").replace(/marrowart\.com/i, '<span class="brand-art">marrow</span>art.com') + "</a>.";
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
          msg.textContent = t("You're on the early-access list.", "Vous êtes inscrit sur la liste d’accès prioritaire.");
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
      partnerEl.innerHTML = "Charity Partner: " + linkHtml + (CFG.charityPartner.note ? " — " + CFG.charityPartner.note : "");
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
      const modalMedia = modalImg.closest(".modal-media");
      const isArtwork = !!(modalMedia && modalMedia.classList.contains("is-artwork"));
      lb.classList.toggle("is-artwork", isArtwork);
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

  // v189: Horizontal swipe gestures inside Product Modal (Plate <-> Model <-> Detail)
  document.addEventListener("DOMContentLoaded", function () {
    const mMedia = document.getElementById("modal-media");
    if (mMedia) {
      let sx = 0, sy = 0;
      const order = ["plate", "model", "detail"];
      mMedia.addEventListener("touchstart", function (e) {
        if (e.touches && e.touches[0]) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }
      }, { passive: true });
      mMedia.addEventListener("touchend", function (e) {
        if (!e.changedTouches || !e.changedTouches[0]) return;
        const dx = e.changedTouches[0].clientX - sx;
        const dy = e.changedTouches[0].clientY - sy;
        if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.2) {
          const cur = order.indexOf(activeModalView);
          const next = (cur + (dx < 0 ? 1 : -1) + order.length) % order.length;
          setModalView(order[next]);
        }
      }, { passive: true });
    }

    // Archive Dispatch homepage drop-alert signup
    const dForm = document.getElementById("dispatch-form");
    if (dForm) {
      dForm.addEventListener("submit", function (ev) {
        ev.preventDefault();
        const inp = dForm.querySelector('input[type="email"]');
        const msg = document.getElementById("dispatch-msg");
        const email = inp ? inp.value.trim() : "";
        if (!email) return;
        try {
          const list = JSON.parse(localStorage.getItem("marrow_waitlist_v1") || "[]");
          if (list.indexOf(email) === -1) list.push(email);
          localStorage.setItem("marrow_waitlist_v1", JSON.stringify(list));
        } catch (e) {}
        if (msg) {
          msg.style.display = "block";
          msg.textContent = t("Subscribed — you’ll be notified before editions retire.", "Inscrit — vous serez averti avant le retrait des éditions.");
        }
        dForm.reset();
      });
    }

    // Dedicated Product Page (/editions/... & /fr/editions/...) interactive controls
    const pdpRoot = document.getElementById("pdp-root");
    if (pdpRoot) {
      const pdpIdx = Number(pdpRoot.getAttribute("data-edition-idx"));
      const mainImg = document.getElementById("pdp-main-img");
      const addBtn = document.getElementById("pdp-add-btn");
      let pdpSize = "L";
      pdpRoot.querySelectorAll(".pdp-thumb").forEach(function (btn) {
        btn.addEventListener("click", function () {
          pdpRoot.querySelectorAll(".pdp-thumb").forEach(function (b) { b.classList.remove("active"); });
          btn.classList.add("active");
          if (mainImg) mainImg.src = btn.getAttribute("data-src");
        });
      });
      pdpRoot.querySelectorAll(".size-btn").forEach(function (btn) {
        btn.addEventListener("click", function () {
          pdpSize = btn.getAttribute("data-size") || "L";
          pdpRoot.querySelectorAll(".size-btn").forEach(function (b) { b.classList.toggle("active", b === btn); });
          if (addBtn) addBtn.textContent = t("Add to Bag  ·  Size ", "Ajouter au sac  ·  Taille ") + pdpSize + "  ·  $48 CAD";
        });
      });
      if (addBtn && !isNaN(pdpIdx) && editions[pdpIdx]) {
        addBtn.addEventListener("click", function () {
          bag.push({ idx: pdpIdx, size: pdpSize });
          saveBag();
          renderBag();
          openDrawer();
        });
      }
    }
  });

})();

(function(){
  const activeCntEl = document.getElementById("active-editions-count");
  if (activeCntEl && Array.isArray(window.MARROW_EDITIONS)) activeCntEl.textContent = String(window.MARROW_EDITIONS.length).padStart(2, "0");
})();
