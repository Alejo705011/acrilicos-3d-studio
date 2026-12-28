/* =========================================================
   Acrílicos 3D Studio — Interactive Experience & Conversion
   ========================================================= */

document.addEventListener("DOMContentLoaded", () => {
  const config = window.STUDIO_CONFIG;
  const heroSlidesData = window.HERO_SLIDES || [];
  const servicesData = window.SERVICES_LIST || [];
  const showcaseData = window.FEATURED_SHOWCASE || [];
  const studioScenes = window.STUDIO_SCENES || [];
  const projects = window.PORTFOLIO_PROJECTS || [];
  const videos = window.SHOWCASE_VIDEOS || [];

  // Footer year
  const yearEl = document.getElementById("currentYear");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  // Safe Google Analytics 4 event helper
  const trackEvent = (eventName, params = {}) => {
    if (typeof window.gtag === "function") {
      window.gtag("event", eventName, params);
    }
  };

  // Track outbound WhatsApp, Social & Google Maps clicks
  document.addEventListener("click", (e) => {
    const link = e.target.closest("a[href]");
    if (!link) return;
    const href = link.getAttribute("href") || "";
    if (href.includes("wa.me")) {
      const location = link.classList.contains("wa-fab")
        ? "floating_fab"
        : link.closest("header")
          ? "header"
          : link.closest("footer")
            ? "footer"
            : link.closest("#inicio")
              ? "hero"
              : link.closest("#contacto")
                ? "contact_tile"
                : "section_cta";
      trackEvent("whatsapp_click", { link_location: location });
      trackEvent("generate_lead", { method: "whatsapp_direct", link_location: location });
    } else if (href.includes("instagram.com")) {
      trackEvent("social_click", { network: "instagram" });
    } else if (href.includes("facebook.com")) {
      trackEvent("social_click", { network: "facebook" });
    } else if (href.includes("google.com/maps")) {
      trackEvent("maps_click", { destination: "pasto_taller" });
    }
  });

  /* ---------------------------------------------------------
     1. STICKY HEADER & FULL-SCREEN MOBILE DRAWER
     --------------------------------------------------------- */
  const header = document.getElementById("header");
  const onScroll = () => {
    if (header) header.classList.toggle("is-scrolled", window.scrollY > 28);
  };
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  const menuToggle = document.getElementById("menuToggle");
  const mobileDrawer = document.getElementById("mobileDrawer");
  const drawerClose = document.getElementById("drawerClose");

  const setDrawer = (open) => {
    if (!mobileDrawer || !menuToggle) return;
    mobileDrawer.classList.toggle("is-open", open);
    mobileDrawer.setAttribute("aria-hidden", String(!open));
    menuToggle.setAttribute("aria-expanded", String(open));
    document.body.style.overflow = open ? "hidden" : "";
  };

  if (menuToggle) menuToggle.addEventListener("click", () => setDrawer(true));
  if (drawerClose) drawerClose.addEventListener("click", () => setDrawer(false));
  if (mobileDrawer) {
    mobileDrawer.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => setDrawer(false));
    });
  }

  /* ---------------------------------------------------------
     2. HERO CAROUSEL (.portada) — Curtain Wipe + Progress
     --------------------------------------------------------- */
  const heroSection = document.getElementById("inicio");
  const heroSlidesWrap = document.getElementById("heroSlides");
  const heroTabsWrap = document.getElementById("heroTabs");
  const heroPauseBtn = document.getElementById("heroPauseBtn");

  let heroIdx = 0;
  let heroPaused = false;
  let heroTimer = null;
  const HERO_INTERVAL = 5500;

  if (heroSlidesWrap && heroTabsWrap && heroSlidesData.length) {
    heroSlidesWrap.innerHTML = heroSlidesData
      .map((s, idx) => {
        const headingTag = idx === 0 ? "h1" : "h2";
        const headingClass = idx === 0 ? "" : ' class="hero-title"';
        const extAttrs = s.primaryCta.external ? ' target="_blank" rel="noopener noreferrer"' : "";
        const preAttr = s.primaryCta.preselect
          ? ` data-quote-product="${s.primaryCta.preselect}"`
          : "";
        return `
        <article class="hero-slide ${s.theme === "gold" ? "hero-slide--gold" : ""} ${idx === 0 ? "is-active" : ""}" data-slide="${idx}">
          <div class="hero-slide__media">
            <img src="${s.image}" alt="${s.tabLabel} — Acrílicos 3D Studio" style="object-position:${s.imagePos}" loading="${idx === 0 ? "eager" : "lazy"}" />
          </div>
          <div class="hero-slide__content">
            <div class="hero-slide__inner">
              <span class="eyebrow">${s.kicker}</span>
              <${headingTag}${headingClass}>${s.headline}</${headingTag}>
              <p>${s.subcopy}</p>
              <div class="hero-slide__ctas">
                <a href="${s.primaryCta.href}"${extAttrs}${preAttr} class="btn btn--accent btn--lg" data-cursor="Cotizar">
                  <span>${s.primaryCta.label}</span>
                  <span class="btn-arrow" aria-hidden="true">→</span>
                </a>
                <a href="${s.secondaryCta.href}" class="btn btn--glass btn--lg">
                  <span>${s.secondaryCta.label}</span>
                  <span class="btn-arrow" aria-hidden="true">→</span>
                </a>
              </div>
            </div>
          </div>
        </article>`;
      })
      .join("");

    heroTabsWrap.innerHTML = heroSlidesData
      .map(
        (s, idx) => `
      <button type="button" class="hero-tab ${idx === 0 ? "is-active" : ""}" data-tab="${idx}" role="tab" aria-selected="${idx === 0}">
        <span class="hero-tab__bar"><span class="hero-tab__fill"></span></span>
        <span class="hero-tab__num">${s.num}</span>
        <span class="hero-tab__name">${s.tabLabel}</span>
      </button>`
      )
      .join("");

    const slideEls = Array.from(heroSlidesWrap.querySelectorAll(".hero-slide"));
    const tabEls = Array.from(heroTabsWrap.querySelectorAll(".hero-tab"));

    const goToHero = (nextIdx) => {
      if (nextIdx === heroIdx) return;
      const prevIdx = heroIdx;
      heroIdx = (nextIdx + slideEls.length) % slideEls.length;

      slideEls.forEach((el, i) => {
        el.classList.remove("is-active", "is-prev");
        if (i === prevIdx) el.classList.add("is-prev");
        if (i === heroIdx) el.classList.add("is-active");
      });

      tabEls.forEach((tab, i) => {
        const active = i === heroIdx;
        tab.classList.toggle("is-active", active);
        tab.setAttribute("aria-selected", String(active));
        if (active) {
          const fill = tab.querySelector(".hero-tab__fill");
          if (fill) {
            fill.style.animation = "none";
            void fill.offsetWidth;
            fill.style.animation = "";
          }
        }
      });

      scheduleHero();
    };

    const scheduleHero = () => {
      clearTimeout(heroTimer);
      if (!heroPaused) {
        heroTimer = setTimeout(() => goToHero(heroIdx + 1), HERO_INTERVAL);
      }
    };

    tabEls.forEach((tab) => {
      tab.addEventListener("click", () => goToHero(Number(tab.dataset.tab)));
    });

    if (heroPauseBtn && heroSection) {
      heroPauseBtn.addEventListener("click", () => {
        heroPaused = !heroPaused;
        heroSection.classList.toggle("is-paused", heroPaused);
        heroPauseBtn.setAttribute("aria-pressed", String(heroPaused));
        heroPauseBtn.setAttribute("aria-label", heroPaused ? "Reanudar carrusel" : "Pausar carrusel");
        const pauseIcon = heroPauseBtn.querySelector(".icon-pause");
        const playIcon = heroPauseBtn.querySelector(".icon-play");
        if (pauseIcon) pauseIcon.hidden = heroPaused;
        if (playIcon) playIcon.hidden = !heroPaused;
        if (heroPaused) clearTimeout(heroTimer);
        else scheduleHero();
      });
    }

    // Touch swipe on Hero
    let touchStartX = 0;
    heroSlidesWrap.addEventListener(
      "touchstart",
      (e) => {
        touchStartX = e.touches[0].clientX;
      },
      { passive: true }
    );
    heroSlidesWrap.addEventListener(
      "touchend",
      (e) => {
        const diff = e.changedTouches[0].clientX - touchStartX;
        if (Math.abs(diff) > 50) {
          goToHero(diff < 0 ? heroIdx + 1 : heroIdx - 1);
        }
      },
      { passive: true }
    );

    scheduleHero();
  }

  /* ---------------------------------------------------------
     3. RENDER 8 SERVICES BENTO
     --------------------------------------------------------- */
  const servicesGrid = document.getElementById("servicesGrid");
  if (servicesGrid) {
    servicesGrid.innerHTML = servicesData
      .map(
        (srv) => `
      <button type="button" class="service-card reveal ${srv.span === "half" ? "service-card--half" : ""}" data-quote-product="${srv.quoteValue}" data-cursor="Cotizar">
        <div class="service-card__bg">
          <img src="${srv.image}" alt="${srv.title} en Pasto — Acrílicos 3D Studio" loading="lazy" />
        </div>
        <div class="service-card__top">
          <span class="service-pill">${srv.tag}</span>
          <span class="service-num">${srv.num}</span>
        </div>
        <div class="service-card__bottom">
          <h3>${srv.title}</h3>
          <p>${srv.desc}</p>
          <span class="service-card__cta">Cotizar servicio <span aria-hidden="true">→</span></span>
        </div>
      </button>`
      )
      .join("");
  }

  /* ---------------------------------------------------------
     4. COVERFLOW SHOWCASE WITH AMBIENT BLUR
     --------------------------------------------------------- */
  const coverStage = document.getElementById("coverflowStage");
  const coverTrack = document.getElementById("coverflowTrack");
  const ambientImg = document.getElementById("showcaseAmbientImg");
  const coverCategory = document.getElementById("coverCategory");
  const coverTitle = document.getElementById("coverTitle");
  const coverDesc = document.getElementById("coverDesc");
  const coverPrev = document.getElementById("coverPrev");
  const coverNext = document.getElementById("coverNext");

  let activeCover = 0;

  if (coverTrack && coverStage && showcaseData.length) {
    coverTrack.innerHTML = showcaseData
      .map(
        (item, idx) => `
      <article class="cover-card ${idx === 0 ? "is-active" : ""}" data-cover="${idx}">
        <img src="${item.src}" alt="${item.title}" loading="${idx < 2 ? "eager" : "lazy"}" />
      </article>`
      )
      .join("");

    const coverCards = Array.from(coverTrack.querySelectorAll(".cover-card"));

    const setActiveCover = (idx, scrollToCard = false) => {
      activeCover = (idx + coverCards.length) % coverCards.length;
      const item = showcaseData[activeCover];

      coverCards.forEach((c, i) => c.classList.toggle("is-active", i === activeCover));
      if (ambientImg && item) ambientImg.src = item.src;
      if (coverCategory && item) coverCategory.textContent = item.category;
      if (coverTitle && item) coverTitle.textContent = item.title;
      if (coverDesc && item) coverDesc.textContent = item.desc;

      if (scrollToCard) {
        const card = coverCards[activeCover];
        const left = card.offsetLeft - (coverStage.clientWidth - card.clientWidth) / 2;
        coverStage.scrollTo({ left, behavior: "smooth" });
      }
    };

    if (coverPrev) coverPrev.addEventListener("click", () => setActiveCover(activeCover - 1, true));
    if (coverNext) coverNext.addEventListener("click", () => setActiveCover(activeCover + 1, true));

    coverCards.forEach((card, idx) => {
      card.addEventListener("click", () => setActiveCover(idx, true));
    });

    // Update active card based on scroll position
    let scrollDetectTimer = null;
    coverStage.addEventListener(
      "scroll",
      () => {
        clearTimeout(scrollDetectTimer);
        scrollDetectTimer = setTimeout(() => {
          const center = coverStage.scrollLeft + coverStage.clientWidth / 2;
          let bestIdx = 0;
          let bestDist = Infinity;
          coverCards.forEach((card, idx) => {
            const cardCenter = card.offsetLeft + card.clientWidth / 2;
            const dist = Math.abs(cardCenter - center);
            if (dist < bestDist) {
              bestDist = dist;
              bestIdx = idx;
            }
          });
          if (bestIdx !== activeCover) setActiveCover(bestIdx, false);
        }, 70);
      },
      { passive: true }
    );

    // Desktop pointer drag support
    let isDragging = false;
    let dragStartX = 0;
    let dragStartScroll = 0;

    coverStage.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "touch") return;
      isDragging = true;
      dragStartX = e.clientX;
      dragStartScroll = coverStage.scrollLeft;
      coverStage.classList.add("is-dragging");
    });

    window.addEventListener("pointermove", (e) => {
      if (!isDragging) return;
      coverStage.scrollLeft = dragStartScroll - (e.clientX - dragStartX) * 1.25;
    });

    window.addEventListener("pointerup", () => {
      if (!isDragging) return;
      isDragging = false;
      coverStage.classList.remove("is-dragging");
    });

    setActiveCover(0, false);
  }

  /* ---------------------------------------------------------
     5. ROTATING STUDIO SCENE (Why Choose Us 38/62 visual)
     --------------------------------------------------------- */
  const studioSceneWrap = document.getElementById("studioScene");
  const sceneTag = document.getElementById("sceneTag");
  const sceneCaption = document.getElementById("sceneCaption");
  const sceneDotsWrap = document.getElementById("sceneDots");

  if (studioSceneWrap && studioScenes.length) {
    studioSceneWrap.innerHTML = studioScenes
      .map(
        (sc, idx) => `
      <div class="scene-slide ${idx === 0 ? "is-active" : ""}">
        <img src="${sc.src}" alt="${sc.caption}" loading="lazy" />
      </div>`
      )
      .join("");

    if (sceneDotsWrap) {
      sceneDotsWrap.innerHTML = studioScenes
        .map((_, idx) => `<span class="scene-dot ${idx === 0 ? "is-active" : ""}"></span>`)
        .join("");
    }

    const sceneEls = Array.from(studioSceneWrap.querySelectorAll(".scene-slide"));
    const dotEls = sceneDotsWrap ? Array.from(sceneDotsWrap.querySelectorAll(".scene-dot")) : [];
    let sceneIdx = 0;

    setInterval(() => {
      const prev = sceneIdx;
      sceneIdx = (sceneIdx + 1) % sceneEls.length;
      sceneEls.forEach((el, i) => {
        el.classList.remove("is-active", "is-prev");
        if (i === prev) el.classList.add("is-prev");
        if (i === sceneIdx) el.classList.add("is-active");
      });
      dotEls.forEach((d, i) => d.classList.toggle("is-active", i === sceneIdx));
      if (sceneTag) sceneTag.textContent = studioScenes[sceneIdx].tag;
      if (sceneCaption) sceneCaption.textContent = studioScenes[sceneIdx].caption;
    }, 4400);
  }

  /* ---------------------------------------------------------
     6. PORTFOLIO FILTER & LIGHTBOX (32 Projects)
     --------------------------------------------------------- */
  let activeFilter = "todos";
  let showAllPortfolio = false;
  let currentFiltered = [...projects];
  let currentLightboxIndex = 0;
  let selectedReference = "";

  const portfolioGrid = document.getElementById("portfolioGrid");
  const filterBtns = document.querySelectorAll("#portfolioFilters .tab-u");
  const togglePortfolioBtn = document.getElementById("togglePortfolioBtn");
  const portfolioMoreWrap = document.getElementById("portfolioMoreWrap");
  const countTodos = document.getElementById("countTodos");
  if (countTodos) countTodos.textContent = String(projects.length);

  const renderPortfolio = () => {
    if (!portfolioGrid) return;
    currentFiltered =
      activeFilter === "todos"
        ? projects
        : projects.filter((item) => item.category === activeFilter);

    const limit = showAllPortfolio || activeFilter !== "todos" ? currentFiltered.length : 12;
    const visibleItems = currentFiltered.slice(0, limit);

    portfolioGrid.innerHTML = visibleItems
      .map(
        (item, idx) => `
      <button type="button" class="portfolio-item" data-index="${idx}" data-cursor="Ver" aria-label="Ver ${item.title}">
        <img src="${item.src}" alt="${item.title}" loading="lazy" />
        <div class="portfolio-overlay">
          <span class="portfolio-cat">${item.categoryLabel}</span>
          <h3>${item.title}</h3>
        </div>
      </button>`
      )
      .join("");

    portfolioGrid.querySelectorAll(".portfolio-item").forEach((card) => {
      card.addEventListener("click", () => openLightbox(Number(card.dataset.index)));
    });

    if (portfolioMoreWrap && togglePortfolioBtn) {
      if (activeFilter !== "todos" || currentFiltered.length <= 12) {
        portfolioMoreWrap.hidden = true;
      } else {
        portfolioMoreWrap.hidden = false;
        const label = showAllPortfolio
          ? "Mostrar menos proyectos"
          : `Ver los ${currentFiltered.length} proyectos`;
        const arrow = showAllPortfolio ? "↑" : "↓";
        togglePortfolioBtn.innerHTML = `<span>${label}</span><span class="btn-arrow" aria-hidden="true">${arrow}</span>`;
      }
    }
  };

  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeFilter = btn.dataset.filter || "todos";
      filterBtns.forEach((b) => {
        const isActive = b === btn;
        b.classList.toggle("is-active", isActive);
        b.setAttribute("aria-selected", String(isActive));
      });
      renderPortfolio();
    });
  });

  if (togglePortfolioBtn) {
    togglePortfolioBtn.addEventListener("click", () => {
      showAllPortfolio = !showAllPortfolio;
      renderPortfolio();
    });
  }

  renderPortfolio();

  /* ---------------------------------------------------------
     7. VIDEOS SHOWCASE
     --------------------------------------------------------- */
  const videosGrid = document.getElementById("videosGrid");
  if (videosGrid) {
    videosGrid.innerHTML = videos
      .map(
        (v) => `
      <article class="video-card reveal">
        <div class="video-frame">
          <video controls muted playsinline preload="metadata">
            <source src="${v.src}" type="video/mp4" />
            Tu navegador no soporta la reproducción de video.
          </video>
        </div>
        <div class="video-meta">
          <span class="eyebrow eyebrow--compact">${v.badge}</span>
          <h3>${v.title}</h3>
          <p>${v.desc}</p>
        </div>
      </article>`
      )
      .join("");
  }

  /* ---------------------------------------------------------
     8. LIGHTBOX LOGIC
     --------------------------------------------------------- */
  const lightbox = document.getElementById("lightbox");
  const lightboxImg = document.getElementById("lightboxImg");
  const lightboxCategory = document.getElementById("lightboxCategory");
  const lightboxTitle = document.getElementById("lightboxTitle");
  const lightboxDesc = document.getElementById("lightboxDesc");
  const lightboxClose = document.getElementById("lightboxClose");
  const lightboxBackdrop = document.getElementById("lightboxBackdrop");
  const lightboxPrev = document.getElementById("lightboxPrev");
  const lightboxNext = document.getElementById("lightboxNext");
  const lightboxQuoteBtn = document.getElementById("lightboxQuoteBtn");

  const updateLightbox = () => {
    const item = currentFiltered[currentLightboxIndex];
    if (!item || !lightboxImg) return;
    lightboxImg.src = item.src;
    lightboxImg.alt = item.title;
    if (lightboxCategory) lightboxCategory.textContent = item.categoryLabel;
    if (lightboxTitle) lightboxTitle.textContent = item.title;
    if (lightboxDesc) lightboxDesc.textContent = item.desc;
  };

  const openLightbox = (index) => {
    if (!lightbox) return;
    currentLightboxIndex = index;
    updateLightbox();
    lightbox.hidden = false;
    document.body.style.overflow = "hidden";
    const cur = document.getElementById("customCursor");
    if (cur) cur.classList.remove("is-labeled", "is-link");
  };

  const closeLightbox = () => {
    if (!lightbox) return;
    lightbox.hidden = true;
    document.body.style.overflow = "";
  };

  if (lightboxClose) lightboxClose.addEventListener("click", closeLightbox);
  if (lightboxBackdrop) lightboxBackdrop.addEventListener("click", closeLightbox);
  if (lightboxPrev) {
    lightboxPrev.addEventListener("click", () => {
      currentLightboxIndex = (currentLightboxIndex - 1 + currentFiltered.length) % currentFiltered.length;
      updateLightbox();
    });
  }
  if (lightboxNext) {
    lightboxNext.addEventListener("click", () => {
      currentLightboxIndex = (currentLightboxIndex + 1) % currentFiltered.length;
      updateLightbox();
    });
  }

  document.addEventListener("keydown", (e) => {
    if (!lightbox || lightbox.hidden) return;
    if (e.key === "Escape") closeLightbox();
    if (e.key === "ArrowLeft" && lightboxPrev) lightboxPrev.click();
    if (e.key === "ArrowRight" && lightboxNext) lightboxNext.click();
  });

  /* ---------------------------------------------------------
     9. QUOTE PRESELECTION & WHATSAPP / EMAIL SUBMISSION
     --------------------------------------------------------- */
  const qProduct = document.getElementById("qProduct");
  const quoteReferenceBanner = document.getElementById("quoteReferenceBanner");
  const quoteReferenceText = document.getElementById("quoteReferenceText");
  const clearReferenceBtn = document.getElementById("clearReferenceBtn");

  const mapCategoryToProduct = (cat) => {
    switch (cat) {
      case "letras3d":
        return "Letras 3D en acrílico";
      case "paletas":
        return "Paleta publicitaria luminosa";
      case "especiales":
        return "Aviso decorativo / Espejo LED / Neón";
      default:
        return "Aviso luminoso";
    }
  };

  const preselectQuote = (productValue, referenceTitle) => {
    if (qProduct && productValue) {
      const hasOption = Array.from(qProduct.options).some((opt) => opt.value === productValue);
      if (hasOption) qProduct.value = productValue;
    }

    if (referenceTitle) {
      selectedReference = referenceTitle;
      if (quoteReferenceBanner && quoteReferenceText) {
        quoteReferenceText.textContent = referenceTitle;
        quoteReferenceBanner.hidden = false;
      }
    }

    const quoteSection = document.getElementById("cotizar");
    if (quoteSection) quoteSection.scrollIntoView({ behavior: "smooth" });
  };

  // Delegate clicks from any [data-quote-product] button or Hero CTA
  document.addEventListener("click", (e) => {
    const trigger = e.target.closest("[data-quote-product]");
    if (!trigger) return;
    e.preventDefault();
    preselectQuote(trigger.getAttribute("data-quote-product"), null);
  });

  if (lightboxQuoteBtn) {
    lightboxQuoteBtn.addEventListener("click", () => {
      const item = currentFiltered[currentLightboxIndex];
      closeLightbox();
      if (item) preselectQuote(mapCategoryToProduct(item.category), item.title);
    });
  }

  if (clearReferenceBtn && quoteReferenceBanner) {
    clearReferenceBtn.addEventListener("click", () => {
      selectedReference = "";
      quoteReferenceBanner.hidden = true;
    });
  }

  const quoteForm = document.getElementById("quoteForm");
  const formError = document.getElementById("formError");
  const sendEmailQuoteBtn = document.getElementById("sendEmailQuoteBtn");

  const buildQuoteMessage = () => {
    const name = document.getElementById("qName")?.value.trim() || "";
    const businessType = document.getElementById("qBusinessType")?.value || "";
    const product = document.getElementById("qProduct")?.value || "";
    const lighting = document.getElementById("qLighting")?.value || "";
    const dimensions = document.getElementById("qDimensions")?.value.trim() || "Por definir";
    const city = document.getElementById("qCity")?.value.trim() || "Pasto, Nariño";
    const details = document.getElementById("qDetails")?.value.trim() || "";

    if (!name) {
      if (formError) {
        formError.textContent = "Por favor escribe tu nombre o el nombre de tu negocio para preparar tu cotización.";
        formError.hidden = false;
      }
      document.getElementById("qName")?.focus();
      return null;
    }

    if (formError) formError.hidden = true;

    const lines = [
      "Hola Acrílicos 3D Studio, quiero solicitar una cotización:",
      "",
      `• Cliente / Negocio: ${name}`,
      `• Sector: ${businessType}`,
      `• Servicio: ${product}`,
      `• Iluminación LED: ${lighting}`,
      `• Medidas aproximadas: ${dimensions}`,
      `• Ciudad: ${city}`
    ];

    if (selectedReference) lines.push(`• Referencia del portafolio: ${selectedReference}`);
    if (details) lines.push(`• Detalles adicionales: ${details}`);

    return lines.join("\n");
  };

  if (quoteForm) {
    quoteForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const message = buildQuoteMessage();
      if (!message) return;
      trackEvent("generate_lead", {
        method: "whatsapp_quote_form",
        service: document.getElementById("qProduct")?.value || "",
        city: document.getElementById("qCity")?.value.trim() || "Pasto, Nariño"
      });
      const url = `https://wa.me/${config.whatsappNumber}?text=${encodeURIComponent(message)}`;
      window.open(url, "_blank", "noopener,noreferrer");
    });
  }

  if (sendEmailQuoteBtn) {
    sendEmailQuoteBtn.addEventListener("click", () => {
      const message = buildQuoteMessage();
      if (!message) return;
      trackEvent("generate_lead", {
        method: "email_quote_form",
        service: document.getElementById("qProduct")?.value || "",
        city: document.getElementById("qCity")?.value.trim() || "Pasto, Nariño"
      });
      const subject = "Solicitud de cotización — Acrílicos 3D Studio";
      window.location.href = `mailto:${config.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;
    });
  }

  /* ---------------------------------------------------------
     10. SCROLL REVEAL OBSERVER
     --------------------------------------------------------- */
  const observeReveals = () => {
    const revealEls = document.querySelectorAll(".reveal");
    if ("IntersectionObserver" in window) {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-visible");
              observer.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.1, rootMargin: "0px 0px -30px 0px" }
      );
      revealEls.forEach((el) => observer.observe(el));
    } else {
      revealEls.forEach((el) => el.classList.add("is-visible"));
    }
  };
  observeReveals();

  /* ---------------------------------------------------------
     11. CUSTOM CONTEXTUAL DESKTOP CURSOR
     --------------------------------------------------------- */
  const cursor = document.getElementById("customCursor");
  const cursorLabel = document.getElementById("customCursorLabel");
  const isTouch = window.matchMedia("(hover: none), (pointer: coarse)").matches;

  if (cursor && !isTouch) {
    let cx = -100;
    let cy = -100;
    let tx = -100;
    let ty = -100;

    window.addEventListener(
      "pointermove",
      (e) => {
        if (e.pointerType === "touch") return;
        tx = e.clientX;
        ty = e.clientY;
        cursor.classList.add("is-visible");

        const target = e.target;
        const labeled = target.closest?.("[data-cursor]");
        const clickable = target.closest?.("a, button, input, select, textarea");

        if (labeled) {
          cursor.classList.add("is-labeled");
          cursor.classList.remove("is-link");
          if (cursorLabel) cursorLabel.textContent = labeled.getAttribute("data-cursor") || "";
        } else if (clickable) {
          cursor.classList.remove("is-labeled");
          cursor.classList.add("is-link");
          if (cursorLabel) cursorLabel.textContent = "";
        } else {
          cursor.classList.remove("is-labeled", "is-link");
          if (cursorLabel) cursorLabel.textContent = "";
        }
      },
      { passive: true }
    );

    window.addEventListener("mouseleave", () => {
      cursor.classList.remove("is-visible");
    });

    const tickCursor = () => {
      cx += (tx - cx) * 0.2;
      cy += (ty - cy) * 0.2;
      cursor.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0) translate(-50%, -50%)`;
      requestAnimationFrame(tickCursor);
    };
    requestAnimationFrame(tickCursor);
  }
});
