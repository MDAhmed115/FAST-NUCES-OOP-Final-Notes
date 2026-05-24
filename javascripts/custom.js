(function () {
  const paletteClasses = [
    "palette-indigo",
    "palette-teal",
    "palette-amber",
    "palette-rose",
    "palette-violet",
    "palette-orange",
    "palette-lime",
    "palette-cyan",
    "palette-sky",
  ];

  function applyPagePalette() {
    const body = document.body;
    if (!body) {
      return;
    }

    paletteClasses.forEach((className) => body.classList.remove(className));

    const pathname = window.location.pathname.replace(/\/+$/, "").toLowerCase();
    let hash = 0;

    for (let index = 0; index < pathname.length; index += 1) {
      hash = (hash * 31 + pathname.charCodeAt(index)) >>> 0;
    }

    const palette = paletteClasses[hash % paletteClasses.length];
    body.classList.add(palette);
  }

  function getHeadingLevel(heading) {
    return Number.parseInt(heading.tagName.slice(1), 10);
  }

  function wrapSections() {
    const content = document.querySelector(".md-typeset");
    if (!content) {
      return [];
    }

    const headings = Array.from(content.querySelectorAll("h2, h3, h4"));
    const wrappedSections = [];

    for (let index = headings.length - 1; index >= 0; index -= 1) {
      const heading = headings[index];

      if (heading.closest(".section-card")) {
        continue;
      }

      const headingLevel = getHeadingLevel(heading);
      const section = document.createElement("section");
      section.className = `section-card section-card--h${headingLevel}`;

      heading.parentNode.insertBefore(section, heading);
      section.appendChild(heading);

      let sibling = section.nextSibling;
      while (sibling) {
        const nextSibling = sibling.nextSibling;

        if (sibling.nodeType === Node.ELEMENT_NODE && /^H[1-6]$/.test(sibling.tagName)) {
          const siblingLevel = getHeadingLevel(sibling);
          if (siblingLevel <= headingLevel) {
            break;
          }
        }

        section.appendChild(sibling);
        sibling = nextSibling;
      }

      wrappedSections.push(section);
    }

    return wrappedSections;
  }

  function setupTocScrollSpy() {
    const toc = document.querySelector(".md-sidebar--secondary [data-md-component='toc']");
    const content = document.querySelector(".md-typeset");

    if (!toc || !content) {
      return;
    }

    const tocLinks = Array.from(toc.querySelectorAll("a.md-nav__link[href^='#']"));
    if (!tocLinks.length) {
      return;
    }

    const headings = tocLinks
      .map((link) => {
        const id = decodeURIComponent(link.getAttribute("href").slice(1));
        const heading = document.getElementById(id);
        return heading ? { heading, link } : null;
      })
      .filter(Boolean);

    if (!headings.length) {
      return;
    }

    function setActive(activeLink) {
      tocLinks.forEach((link) => {
        link.classList.remove("toc-link-current");
        link.removeAttribute("aria-current");
      });

      activeLink.classList.add("toc-link-current");
      activeLink.setAttribute("aria-current", "location");
      activeLink.scrollIntoView({ block: "nearest", inline: "nearest" });
    }

    function updateActiveLink() {
      const offset = 96;
      let current = headings[0];

      headings.forEach((entry) => {
        if (entry.heading.getBoundingClientRect().top <= offset) {
          current = entry;
        }
      });

      setActive(current.link);
    }

    if (window.__oopTocScrollSpy) {
      window.removeEventListener("scroll", window.__oopTocScrollSpy);
      window.removeEventListener("resize", window.__oopTocScrollSpy);
    }
    window.__oopTocScrollSpy = updateActiveLink;
    window.addEventListener("scroll", updateActiveLink, { passive: true });
    window.addEventListener("resize", updateActiveLink);
    updateActiveLink();
  }

  function revealWhenPageIsComplete(callback) {
    const reveal = () => {
      requestAnimationFrame(() => {
        document.body.classList.add("page-loaded");
        document.body.classList.remove("page-loading");
        callback();
      });
    };

    if (document.readyState === "complete") {
      reveal();
    } else {
      window.addEventListener("load", reveal, { once: true });
    }
  }

  function boot() {
    document.body.classList.remove("page-loaded");
    document.body.classList.add("page-loading");

    applyPagePalette();
    const sections = wrapSections();

    sections.forEach((section, index) => {
      section.style.setProperty("--section-order", String(index));
    });

    requestAnimationFrame(() => {
      revealWhenPageIsComplete(() => {
        setupTocScrollSpy();
      });
    });
  }

  if (typeof document$ !== "undefined" && document$ && typeof document$.subscribe === "function") {
    document$.subscribe(boot);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
