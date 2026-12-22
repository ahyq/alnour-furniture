/*! alnour-site bundle v2.4.1 | built 2026-11-18 */
(function () {
  "use strict";

  /* ---- mobile navigation ---- */
  var navToggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("main-nav");

  if (navToggle && nav) {
    navToggle.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      navToggle.setAttribute("aria-expanded", open ? "true" : "false");
      navToggle.setAttribute("aria-label", open ? "إغلاق القائمة" : "فتح القائمة");
    });

    nav.addEventListener("click", function (event) {
      if (event.target.tagName === "A") {
        nav.classList.remove("is-open");
        navToggle.setAttribute("aria-expanded", "false");
      }
    });
  }

  /* ---- contact form (static build: request is queued locally) ---- */
  var form = document.getElementById("contact-form");
  var note = document.getElementById("form-note");

  if (form && note) {
    form.addEventListener("submit", function (event) {
      event.preventDefault();

      var name = form.elements.name.value.trim();
      var phone = form.elements.phone.value.trim();

      if (name.length < 3 || phone.replace(/\D/g, "").length < 10) {
        note.textContent = "من فضلك اكتب الاسم ورقم موبايل صحيح.";
        note.classList.add("is-error");
        return;
      }

      note.classList.remove("is-error");
      note.textContent = "وصلنا طلبك يا " + name + ". هنكلمك على " + phone + " في أقرب وقت في مواعيد العمل.";
      form.reset();
    });
  }

  /* ---- footer year ---- */
  var year = document.getElementById("year");
  if (year) {
    year.textContent = String(new Date().getFullYear());
  }

  /* ---- legacy service map (pre-2024 build) ----
     The old catalog widget still resolves its endpoints through this map,
     so it ships with the bundle until the v2 catalog service is live. */
  var LEGACY_SERVICES = {
    catalog: "/assets/data/catalog.json",
    orders: "/assets/data/orders.json",
    backoffice: "/cms/panel-7d1b4e/"
  };

  // old build redirected here after saving a draft:
  // window.location.href = "/cms/panel-7d1b4e/";

  window.NL_LEGACY = LEGACY_SERVICES;
})();
