/* =========================================================
   Acrílicos 3D Studio — Interactividad del Sitio
   ========================================================= */

document.addEventListener("DOMContentLoaded", () => {
  const config = window.STUDIO_CONFIG;
  const products = window.PRODUCT_LINES || [];
  const projects = window.PORTFOLIO_PROJECTS || [];
  const videos = window.SHOWCASE_VIDEOS || [];

  // Footer year
  const yearEl = document.getElementById("currentYear");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  // Sticky Header state
  const header = document.getElementById("header");
  const handleScroll = () => {
    if (!header) return;
    header.classList.toggle("is-scrolled", window.scrollY > 24);
  };
  handleScroll();
  window.addEventListener("scroll", handleScroll, { passive: true });

  // Mobile Menu
  const menuToggle = document.getElementById("menuToggle");
  const mainNav = document.getElementById("mainNav");
  if (menuToggle && mainNav) {
    menuToggle.addEventListener("click", () => {
      const open = mainNav.classList.toggle("is-open");
      menuToggle.setAttribute("aria-expanded", String(open));
    });

    mainNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        mainNav.classList.remove("is-open");
        menuToggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  // Render Product Lines
  const productsGrid = document.getElementById("productsGrid");
  if (productsGrid) {
    productsGrid.innerHTML = products
      .map(
        (p) => `
      <article class="product-card reveal ${p.wide ? "product-card--wide" : ""}">
        <div class="product-media">
          <span class="product-badge">${p.badge}</span>
          <img src="${p.image}" alt="${p.title} - Acrílicos 3D Studio" loading="lazy" />
        </div>
        <div class="product-body">
          <h3>${p.title}</h3>
          <p>${p.description}</p>
          <ul class="product-list">
            ${p.items.map((item) => `<li>${item}</li>`).join("")}
          </ul>
          <button type="button" class="product-cta" data-quote-product="${p.quoteValue}">
            Cotizar ${p.title.toLowerCase()}
            <span aria-hidden="true">→</span>
          </button>
        </div>
      </article>
    `
      )
      .join("");

    productsGrid.querySelectorAll("[data-quote-product]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const val = btn.getAttribute("data-quote-product");
        preselectQuote(val, null);
      });
    });
  }

  // Portfolio State & Rendering
  let activeFilter = "todos";
  let showAllPortfolio = false;
  let currentFiltered = [...projects];
  let currentLightboxIndex = 0;
  let selectedReference = "";

  const portfolioGrid = document.getElementById("portfolioGrid");
  const filterBtns = document.querySelectorAll("#portfolioFilters .filter-btn");
  const togglePortfolioBtn = document.getElementById("togglePortfolioBtn");
  const portfolioMoreWrap = document.getElementById("portfolioMoreWrap");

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
      <button type="button" class="portfolio-item" data-index="${idx}" aria-label="Ver ${item.title}">
        <img src="${item.src}" alt="${item.title}" loading="lazy" />
        <div class="portfolio-overlay">
          <span class="portfolio-cat">${item.categoryLabel}</span>
          <h3>${item.title}</h3>
        </div>
      </button>
    `
      )
      .join("");

    portfolioGrid.querySelectorAll(".portfolio-item").forEach((card) => {
      card.addEventListener("click", () => {
        openLightbox(Number(card.getAttribute("data-index")));
      });
    });

    if (portfolioMoreWrap && togglePortfolioBtn) {
      if (activeFilter !== "todos" || currentFiltered.length <= 12) {
        portfolioMoreWrap.hidden = true;
      } else {
        portfolioMoreWrap.hidden = false;
        togglePortfolioBtn.textContent = showAllPortfolio
          ? "Mostrar menos proyectos"
          : `Ver los ${currentFiltered.length} proyectos`;
      }
    }
  };

  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeFilter = btn.getAttribute("data-filter") || "todos";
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

  // Render Videos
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
          <span class="tag-mini">${v.badge}</span>
          <h3>${v.title}</h3>
          <p>${v.desc}</p>
        </div>
      </article>
    `
      )
      .join("");
  }

  // Lightbox Logic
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
      currentLightboxIndex =
        (currentLightboxIndex - 1 + currentFiltered.length) % currentFiltered.length;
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

  // Quote Form Preselection & Reference Banner
  const qProduct = document.getElementById("qProduct");
  const quoteReferenceBanner = document.getElementById("quoteReferenceBanner");
  const quoteReferenceText = document.getElementById("quoteReferenceText");
  const clearReferenceBtn = document.getElementById("clearReferenceBtn");

  const mapCategoryToProduct = (cat) => {
    switch (cat) {
      case "letras3d":
        return "Letras 3D";
      case "paletas":
        return "Paleta luminosa";
      case "especiales":
        return "Aviso tipo neón LED";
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

  if (lightboxQuoteBtn) {
    lightboxQuoteBtn.addEventListener("click", () => {
      const item = currentFiltered[currentLightboxIndex];
      closeLightbox();
      if (item) {
        preselectQuote(mapCategoryToProduct(item.category), item.title);
      }
    });
  }

  if (clearReferenceBtn && quoteReferenceBanner) {
    clearReferenceBtn.addEventListener("click", () => {
      selectedReference = "";
      quoteReferenceBanner.hidden = true;
    });
  }

  // Quote Form Submission (WhatsApp + Email)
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
        formError.textContent = "Por favor escribe tu nombre o el nombre de tu negocio para preparar la cotización.";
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
      `• Tipo de negocio: ${businessType}`,
      `• Producto: ${product}`,
      `• Iluminación: ${lighting}`,
      `• Medidas aproximadas: ${dimensions}`,
      `• Ciudad: ${city}`
    ];

    if (selectedReference) {
      lines.push(`• Referencia del portafolio: ${selectedReference}`);
    }
    if (details) {
      lines.push(`• Detalles adicionales: ${details}`);
    }

    return lines.join("\n");
  };

  if (quoteForm) {
    quoteForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const message = buildQuoteMessage();
      if (!message) return;
      const url = `https://wa.me/${config.whatsappNumber}?text=${encodeURIComponent(message)}`;
      window.open(url, "_blank", "noopener,noreferrer");
    });
  }

  if (sendEmailQuoteBtn) {
    sendEmailQuoteBtn.addEventListener("click", () => {
      const message = buildQuoteMessage();
      if (!message) return;
      const subject = "Solicitud de cotización — Acrílicos 3D Studio";
      window.location.href = `mailto:${config.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;
    });
  }

  // Scroll Reveal Observer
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
      { threshold: 0.12, rootMargin: "0px 0px -30px 0px" }
    );
    revealEls.forEach((el) => observer.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("is-visible"));
  }
});
