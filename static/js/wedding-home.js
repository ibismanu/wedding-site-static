(() => {
  const toggle = document.querySelector('.wedding-menu-toggle');
  const menu = document.querySelector('#wedding-menu');
  const navbar = document.querySelector('#main-navbar');
  const page = document.querySelector('.wedding-page');
  const gallery = page?.querySelector('.wedding-gallery');
  const lightbox = page?.querySelector('.wedding-lightbox');
  const galleryTrack = gallery?.querySelector('.wedding-gallery-track');
  const galleryPrevious = gallery?.querySelector('.wedding-gallery-previous');
  const galleryNext = gallery?.querySelector('.wedding-gallery-next');

  if (galleryTrack && galleryPrevious && galleryNext) {
    const updateGalleryControls = () => {
      const firstItem = galleryTrack.querySelector('.wedding-gallery-item');
      const lastItem = galleryTrack.lastElementChild;
      if (!firstItem || !lastItem) {
        galleryPrevious.disabled = true;
        galleryNext.disabled = true;
        return;
      }

      const trackBounds = galleryTrack.getBoundingClientRect();
      galleryPrevious.disabled =
        firstItem.getBoundingClientRect().left >= trackBounds.left - 1;
      galleryNext.disabled =
        lastItem.getBoundingClientRect().right <= trackBounds.right + 1;
    };

    const scrollGallery = (direction) => {
      const firstItem = galleryTrack.querySelector('.wedding-gallery-item');
      if (!firstItem) {
        return;
      }
      const gap = parseFloat(getComputedStyle(galleryTrack).columnGap) || 0;
      galleryTrack.scrollBy({
        left: direction * (firstItem.getBoundingClientRect().width + gap),
        behavior: 'smooth',
      });
    };

    galleryPrevious.addEventListener('click', () => scrollGallery(-1));
    galleryNext.addEventListener('click', () => scrollGallery(1));
    galleryTrack.addEventListener('scroll', updateGalleryControls, { passive: true });
    window.addEventListener('resize', updateGalleryControls);
    updateGalleryControls();
  }

  if (gallery && lightbox instanceof HTMLDialogElement) {
    const thumbnails = [...gallery.querySelectorAll('.wedding-gallery-item img')];
    const lightboxImage = lightbox.querySelector('.wedding-lightbox-image');
    const closeButton = lightbox.querySelector('.wedding-lightbox-close');
    const previousButton = lightbox.querySelector('.wedding-lightbox-previous');
    const nextButton = lightbox.querySelector('.wedding-lightbox-next');
    let currentIndex = 0;
    let activeThumbnail = null;

    const showImage = (index) => {
      currentIndex = (index + thumbnails.length) % thumbnails.length;
      const thumbnail = thumbnails[currentIndex];
      lightboxImage.src = thumbnail.currentSrc || thumbnail.src;
      lightboxImage.alt = thumbnail.alt;
    };

    gallery.querySelectorAll('.wedding-gallery-item').forEach((button, index) => {
      button.addEventListener('click', () => {
        activeThumbnail = button;
        showImage(index);
        lightbox.showModal();
        closeButton.focus();
      });
    });

    closeButton.addEventListener('click', () => lightbox.close());
    previousButton.addEventListener('click', () => showImage(currentIndex - 1));
    nextButton.addEventListener('click', () => showImage(currentIndex + 1));

    lightbox.addEventListener('click', (event) => {
      if (event.target === lightbox) {
        lightbox.close();
      }
    });

    lightbox.addEventListener('close', () => {
      activeThumbnail?.focus();
      activeThumbnail = null;
    });

    lightbox.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        lightbox.close();
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        showImage(currentIndex - 1);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        showImage(currentIndex + 1);
      }
    });
  }

  if (toggle && menu) {
    const closeMenu = () => {
      menu.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-label', 'Apri il menu');
    };

    toggle.addEventListener('click', () => {
      const isOpen = toggle.getAttribute('aria-expanded') === 'true';
      menu.classList.toggle('is-open', !isOpen);
      toggle.setAttribute('aria-expanded', String(!isOpen));
      toggle.setAttribute('aria-label', isOpen ? 'Apri il menu' : 'Chiudi il menu');
    });

    menu.addEventListener('click', (event) => {
      if (event.target instanceof HTMLAnchorElement) {
        closeMenu();
      }
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && menu.classList.contains('is-open')) {
        closeMenu();
        toggle.focus();
      }
    });
  }

  if (navbar) {
    const updateNavbar = () => {
      navbar.classList.toggle('is-scrolled', window.scrollY > 40);
    };
    updateNavbar();
    window.addEventListener('scroll', updateNavbar, { passive: true });
  }

  const sections = page ? [...page.querySelectorAll(':scope > section[id]')] : [];
  let pendingHashTarget = null;

  // Sections are position: sticky, so their measured position is where they
  // are currently stuck, not their place in the document flow. Temporarily
  // disable sticky (synchronously, so nothing is painted) to measure it.
  const naturalDocumentTop = (section) => {
    const previous = sections.map((element) => element.style.position);
    sections.forEach((element) => { element.style.position = 'relative'; });
    let top = 0;
    for (let element = section; element; element = element.offsetParent) {
      top += element.offsetTop;
    }
    sections.forEach((element, index) => { element.style.position = previous[index]; });
    return top;
  };

  const scrollToSection = (section, behavior) => {
    const documentTop = naturalDocumentTop(section);

    const scrollPadding = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    window.scrollTo({
      top: Math.max(0, documentTop - scrollPadding),
      behavior,
    });
  };

  const initialHashTarget = sections.find((section) => `#${section.id}` === window.location.hash);
  if (initialHashTarget) {
    pendingHashTarget = initialHashTarget;
    const scrollToInitialTarget = () => {
      window.requestAnimationFrame(() => scrollToSection(initialHashTarget, 'instant'));
    };
    if (document.readyState === 'complete') {
      scrollToInitialTarget();
    } else {
      window.addEventListener('load', scrollToInitialTarget, { once: true });
    }
  }

  window.addEventListener('popstate', () => {
    const target = sections.find((section) => `#${section.id}` === window.location.hash);
    if (target) {
      pendingHashTarget = target;
      scrollToSection(target, 'smooth');
    }
  });

  document.addEventListener('click', (event) => {
    if (!(event.target instanceof Element) || event.button !== 0 ||
        event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }

    const link = event.target.closest('a[href]');
    if (!link) {
      return;
    }

    const destination = new URL(link.href, window.location.href);
    if (destination.origin !== window.location.origin ||
        destination.pathname !== window.location.pathname ||
        destination.search !== window.location.search) {
      return;
    }

    const target = sections.find((section) => `#${section.id}` === destination.hash);
    if (!target) {
      return;
    }

    event.preventDefault();
    pendingHashTarget = target;
    const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    const destinationUrl = `${destination.pathname}${destination.search}${destination.hash}`;
    if (currentUrl !== destinationUrl) {
      window.history.pushState(window.history.state, '', destinationUrl);
    }
    scrollToSection(target, 'smooth');
  });

  if (page && 'IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });

    page.classList.add('motion-ready');
    page.querySelectorAll('[data-scroll-reveal]').forEach((section) => {
      revealObserver.observe(section);
    });

    const hero = page.querySelector('.wedding-hero');
    if (hero) {
      hero.classList.add('is-visible');
    }

    const sectionObserver = new IntersectionObserver(() => {
      const center = window.innerHeight / 2;
      const activeSection = [...sections].reverse().find((section) => {
        const bounds = section.getBoundingClientRect();
        return bounds.top <= center && bounds.bottom > center;
      });
      if (!activeSection || (pendingHashTarget && activeSection !== pendingHashTarget)) {
        return;
      }

      pendingHashTarget = null;
      const hash = `#${activeSection.id}`;
      if (window.location.hash !== hash) {
        window.history.replaceState(window.history.state, '', `${window.location.pathname}${window.location.search}${hash}`);
      }
    }, { rootMargin: '-45% 0px -45% 0px', threshold: 0 });

    sections.forEach((section) => {
      sectionObserver.observe(section);
    });
  }
})();
