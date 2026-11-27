document.addEventListener("DOMContentLoaded", () => {
  // Año dinámico en el footer
  const yearEl = document.getElementById("current-year");
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  // Menú móvil
  const navToggle = document.querySelector(".nav-toggle");
  const navMenu = document.getElementById("nav-menu");

  if (navToggle && navMenu) {
    navToggle.addEventListener("click", () => {
      const isOpen = navMenu.classList.toggle("is-open");
      navToggle.setAttribute("aria-expanded", String(isOpen));
      navToggle.setAttribute(
        "aria-label",
        isOpen ? "Cerrar menú de navegación" : "Abrir menú de navegación"
      );
    });

    navMenu.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        navMenu.classList.remove("is-open");
        navToggle.setAttribute("aria-expanded", "false");
        navToggle.setAttribute("aria-label", "Abrir menú de navegación");
      });
    });
  }

  // Desplegable de trayectoria anterior (2014 - 2019)
  const toggleHistoryBtn = document.getElementById("toggle-history");
  const earlierList = document.getElementById("earlier-list");

  if (toggleHistoryBtn && earlierList) {
    toggleHistoryBtn.addEventListener("click", () => {
      const isExpanded = toggleHistoryBtn.getAttribute("aria-expanded") === "true";
      toggleHistoryBtn.setAttribute("aria-expanded", String(!isExpanded));
      earlierList.hidden = isExpanded;

      const labelSpan = toggleHistoryBtn.querySelector("span:first-child");
      const iconSpan = toggleHistoryBtn.querySelector(".toggle-icon");

      if (labelSpan) {
        labelSpan.textContent = isExpanded
          ? "Ver trayectoria anterior (2014 — 2019)"
          : "Ocultar trayectoria anterior";
      }
      if (iconSpan) {
        iconSpan.textContent = isExpanded ? "+" : "−";
      }
    });
  }

  // Copiar correo al portapapeles
  const copyBtn = document.getElementById("copy-email");
  if (copyBtn) {
    copyBtn.addEventListener("click", async () => {
      const email = copyBtn.getAttribute("data-email");
      if (!email) return;

      try {
        await navigator.clipboard.writeText(email);
      } catch {
        const tempInput = document.createElement("input");
        tempInput.value = email;
        document.body.appendChild(tempInput);
        tempInput.select();
        document.execCommand("copy");
        document.body.removeChild(tempInput);
      }

      copyBtn.textContent = "Copiado";
      copyBtn.classList.add("copied");
      setTimeout(() => {
        copyBtn.textContent = "Copiar";
        copyBtn.classList.remove("copied");
      }, 2000);
    });
  }

  // Formulario de contacto con borrador en localStorage y envío real vía FormSubmit
  const contactForm = document.getElementById("contact-form");
  if (contactForm) {
    const DRAFT_KEY = "contacto_borrador_jd";
    const ENDPOINT = "https://formsubmit.co/ajax/juand_w@hotmail.com";

    const fields = {
      nombre: document.getElementById("nombre"),
      contacto: document.getElementById("contacto-medio"),
      asunto: document.getElementById("asunto"),
      descripcion: document.getElementById("descripcion"),
    };
    const draftNote = document.getElementById("draft-note");
    const statusBox = document.getElementById("form-status");
    const submitBtn = document.getElementById("submit-btn");
    const clearBtn = document.getElementById("clear-form-btn");

    const showStatus = (message, type) => {
      if (!statusBox) return;
      statusBox.textContent = message;
      statusBox.className = `form-status is-visible ${type === "success" ? "is-success" : "is-error"}`;
    };

    const hideStatus = () => {
      if (!statusBox) return;
      statusBox.textContent = "";
      statusBox.className = "form-status";
    };

    // Restaurar borrador guardado
    try {
      const saved = localStorage.getItem(DRAFT_KEY);
      if (saved) {
        const data = JSON.parse(saved);
        let hasContent = false;
        Object.keys(fields).forEach((key) => {
          if (fields[key] && typeof data[key] === "string" && data[key].length > 0) {
            fields[key].value = data[key];
            hasContent = true;
          }
        });
        if (hasContent && draftNote) {
          draftNote.textContent = "Se recuperó tu borrador guardado automáticamente.";
        }
      }
    } catch {
      // Ignorar si localStorage no está disponible
    }

    // Guardar cambios en localStorage mientras el usuario escribe
    const saveDraft = () => {
      const data = {
        nombre: fields.nombre ? fields.nombre.value : "",
        contacto: fields.contacto ? fields.contacto.value : "",
        asunto: fields.asunto ? fields.asunto.value : "",
        descripcion: fields.descripcion ? fields.descripcion.value : "",
      };

      const hasAnyValue = Object.values(data).some((val) => val.trim().length > 0);

      try {
        if (hasAnyValue) {
          localStorage.setItem(DRAFT_KEY, JSON.stringify(data));
          if (draftNote) {
            draftNote.textContent = "Borrador guardado en este navegador.";
          }
        } else {
          localStorage.removeItem(DRAFT_KEY);
          if (draftNote) draftNote.textContent = "";
        }
      } catch {
        // Ignorar errores de cuota o modo privado
      }
    };

    Object.values(fields).forEach((input) => {
      if (input) {
        input.addEventListener("input", saveDraft);
      }
    });

    // Limpiar formulario y borrador
    if (clearBtn) {
      clearBtn.addEventListener("click", () => {
        contactForm.reset();
        try {
          localStorage.removeItem(DRAFT_KEY);
        } catch {
          // Ignorar
        }
        if (draftNote) draftNote.textContent = "";
        hideStatus();
      });
    }

    // Envío real del formulario
    contactForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      hideStatus();

      const nombre = fields.nombre.value.trim();
      const contacto = fields.contacto.value.trim();
      const asunto = fields.asunto.value.trim();
      const descripcion = fields.descripcion.value.trim();

      if (!nombre || !contacto || !asunto || !descripcion) {
        showStatus("Por favor completa todos los campos antes de enviar.", "error");
        return;
      }

      if (window.location.protocol === "file:") {
        showStatus(
          "Para enviar correos reales, abre la página desde un servidor web (por ejemplo Live Server en VS Code o GitHub Pages). Tu borrador sigue guardado.",
          "error"
        );
        return;
      }

      submitBtn.disabled = true;
      submitBtn.textContent = "Enviando...";

      try {
        const response = await fetch(ENDPOINT, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({
            _subject: `Contacto web: ${asunto}`,
            _template: "table",
            _captcha: "false",
            Nombre: nombre,
            Asunto: asunto,
            Contacto: contacto,
            Descripción: descripcion,
          }),
        });

        const result = await response.json().catch(() => ({}));

        if (response.ok && (result.success === "true" || result.success === true || response.status === 200)) {
          contactForm.reset();
          try {
            localStorage.removeItem(DRAFT_KEY);
          } catch {
            // Ignorar
          }
          if (draftNote) draftNote.textContent = "";
          showStatus(
            "Mensaje enviado correctamente. Gracias por escribir, te responderé pronto.",
            "success"
          );
        } else {
          throw new Error(result.message || "Error en el envío");
        }
      } catch {
        showStatus(
          "No se pudo enviar el mensaje en este momento. Tu borrador quedó guardado; puedes intentarlo de nuevo o escribirme directo a juand_w@hotmail.com.",
          "error"
        );
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = "Enviar mensaje";
      }
    });
  }

  // Resaltado de sección activa en la navegación (solo en inicio)
  const sections = document.querySelectorAll("main section[id]");
  const navLinks = document.querySelectorAll(".site-nav a[href^='#']");

  if (sections.length > 0 && navLinks.length > 0 && "IntersectionObserver" in window) {
    const navObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = entry.target.getAttribute("id");
            navLinks.forEach((link) => {
              link.classList.toggle("is-active", link.getAttribute("href") === `#${id}`);
            });
          }
        });
      },
      {
        rootMargin: "-30% 0px -55% 0px",
        threshold: 0,
      }
    );

    sections.forEach((section) => navObserver.observe(section));
  }

  // Aparición sutil de bloques al hacer scroll
  const revealElements = document.querySelectorAll(".reveal");
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (prefersReducedMotion || !("IntersectionObserver" in window)) {
    revealElements.forEach((el) => el.classList.add("is-visible"));
  } else {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1 }
    );

    revealElements.forEach((el) => revealObserver.observe(el));
  }
});
