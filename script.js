(() => {
  "use strict";

  /**
   * Single source of truth for the slider.
   *
   * To add/remove a project, edit this array only. Tabs, dots, photos and all
   * project details are rendered from this data.
   */
  const SLIDES = Object.freeze([
    Object.freeze({
      id: "admiral",
      title: "Rostov-on-Don, Admiral",
      image: "./assets/images/Rostov-on-Don-Admiral.webp",
      imageAlt:
        "Two woven armchairs and a small table in front of a large window.",
      details: Object.freeze({
        city: "Rostov-on-Don\nLCD admiral",
        area: "81 m2",
        time: "3.5 months",
        cost: "Upon request",
      }),
    }),
    Object.freeze({
      id: "thieves",
      title: "Sochi Thieves",
      image: "./assets/images/Sochi-Thieves.webp",
      imageAlt:
        "Dining area with a textured grey wall, TV and a wooden table.",
      details: Object.freeze({
        city: "Sochi\nThieves",
        area: "105 m2",
        time: "4 months",
        cost: "Upon request",
      }),
    }),
    Object.freeze({
      id: "patriotic",
      title: "Rostov-on-Don Patriotic",
      image: "./assets/images/Rostov-on-Don-Patriotic.webp",
      imageAlt:
        "Living room with white shelving, a TV and a low coffee table.",
      details: Object.freeze({
        city: "Rostov-on-Don\nPatriotic",
        area: "93 m2",
        time: "3 months",
        cost: "Upon request",
      }),
    }),
  ]);

  /** Returns a valid slide index, including for negative numbers. */
  const getWrappedIndex = (index, total) => ((index % total) + total) % total;

  let sliderInstanceCount = 0;

  function initSlider(root) {
    if (!(root instanceof HTMLElement) || root.dataset.sliderReady === "true") {
      return;
    }

    const tabsContainer = root.querySelector("[data-slider-tabs]");
    const dotsContainer = root.querySelector("[data-slider-dots]");
    const stage = root.querySelector("[data-slider-stage]");
    const prevButton = root.querySelector("[data-slider-prev]");
    const nextButton = root.querySelector("[data-slider-next]");
    const status = root.querySelector("[data-slider-status]");
    const detailFields = root.querySelectorAll("[data-slide-field]");

    if (
      !tabsContainer ||
      !dotsContainer ||
      !stage ||
      !prevButton ||
      !nextButton ||
      SLIDES.length === 0
    ) {
      return;
    }

    /* Give every slider its own stage id if the markup is reused more than once. */
    sliderInstanceCount += 1;
    stage.id = `project-stage-${sliderInstanceCount}`;

    const tabs = [];
    const dots = [];
    const photos = [];
    let currentIndex = 0;

    /* Build tabs, dots and photos once, from SLIDES. */
    SLIDES.forEach((slide, index) => {
      const tab = document.createElement("button");
      tab.type = "button";
      tab.className = "project-tabs__item";
      tab.dataset.slideIndex = String(index);
      tab.setAttribute("aria-controls", stage.id);
      tab.textContent = slide.title;
      tab.addEventListener("click", () => showSlide(index));

      tabs.push(tab);
      tabsContainer.append(tab);

      const dot = document.createElement("button");
      dot.type = "button";
      dot.className = "slider-dot";
      dot.dataset.slideIndex = String(index);
      dot.setAttribute("aria-controls", stage.id);
      dot.setAttribute(
        "aria-label",
        `Show project ${index + 1} of ${SLIDES.length}: ${slide.title}`,
      );
      dot.addEventListener("click", () => showSlide(index));

      dots.push(dot);
      dotsContainer.append(dot);

      const photo = document.createElement("img");
      photo.className = "project-slide";
      photo.src = slide.image;
      photo.alt = slide.imageAlt;
      photo.width = 679;
      photo.height = 483;
      photo.decoding = "async";
      photo.loading = "eager";
      photo.draggable = false;
      photo.dataset.slideIndex = String(index);
      if (index === 0) {
        photo.setAttribute("fetchpriority", "high");
      }

      photos.push(photo);
      stage.append(photo);
    });

    /**
     * Universal slide switch. Every control (arrows, dots, tabs, keyboard and
     * swipe) ends up here, so the photo, facts, active controls and ARIA state
     * can never get out of sync.
     */
    function showSlide(index) {
      const nextIndex = getWrappedIndex(index, SLIDES.length);
      const slide = SLIDES[nextIndex];

      currentIndex = nextIndex;
      root.dataset.activeSlide = slide.id;

      photos.forEach((photo, i) => {
        const isActive = i === currentIndex;
        photo.classList.toggle("is-active", isActive);
        photo.setAttribute("aria-hidden", String(!isActive));
      });

      tabs.forEach((tab, i) => {
        const isActive = i === currentIndex;
        tab.classList.toggle("is-active", isActive);
        if (isActive) {
          tab.setAttribute("aria-current", "true");
        } else {
          tab.removeAttribute("aria-current");
        }
      });

      dots.forEach((dot, i) => {
        const isActive = i === currentIndex;
        dot.classList.toggle("is-active", isActive);
        if (isActive) {
          dot.setAttribute("aria-current", "true");
        } else {
          dot.removeAttribute("aria-current");
        }
      });

      detailFields.forEach((field) => {
        const value = slide.details[field.dataset.slideField];
        field.textContent = value ?? "";
      });

      if (status) {
        status.textContent = `Project ${currentIndex + 1} of ${
          SLIDES.length
        }: ${slide.title}.`;
      }
    }

    prevButton.addEventListener("click", () => showSlide(currentIndex - 1));
    nextButton.addEventListener("click", () => showSlide(currentIndex + 1));

    /* Arrow keys, Home and End work while focus is inside the slider. */
    root.addEventListener("keydown", (event) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) {
        return;
      }

      if (event.key === "ArrowLeft") {
        event.preventDefault();
        showSlide(currentIndex - 1);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        showSlide(currentIndex + 1);
      } else if (event.key === "Home") {
        event.preventDefault();
        showSlide(0);
      } else if (event.key === "End") {
        event.preventDefault();
        showSlide(SLIDES.length - 1);
      }
    });

    /* Horizontal swipe on the photo. Vertical page scrolling stays intact. */
    let pointerStart = null;

    stage.addEventListener("pointerdown", (event) => {
      if (event.pointerType === "mouse" && event.button !== 0) {
        return;
      }
      pointerStart = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
      };
    });

    stage.addEventListener("pointerup", (event) => {
      if (!pointerStart || pointerStart.id !== event.pointerId) {
        return;
      }

      const deltaX = event.clientX - pointerStart.x;
      const deltaY = event.clientY - pointerStart.y;
      pointerStart = null;

      if (Math.abs(deltaX) < 45 || Math.abs(deltaX) <= Math.abs(deltaY)) {
        return;
      }

      showSlide(currentIndex + (deltaX < 0 ? 1 : -1));
    });

    stage.addEventListener("pointercancel", () => {
      pointerStart = null;
    });

    root.dataset.sliderReady = "true";
    showSlide(0);
  }

  function initAllSliders() {
    document.querySelectorAll("[data-projects-slider]").forEach(initSlider);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAllSliders, { once: true });
  } else {
    initAllSliders();
  }
})();
