/* =========================================================
   MOVEN — Store logic
   ========================================================= */
(function () {
  "use strict";

  const C = window.MOVEN_CONFIG;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const fmt = (n) => Number(n).toLocaleString("en-US");
  const DRAFT_KEY = "moven_order_draft";

  /* ---------- Prices on page ---------- */
  $$("[data-price]").forEach((el) => (el.textContent = fmt(C.price)));
  $$("[data-old-price]").forEach((el) => {
    if (C.oldPrice && C.oldPrice > C.price) {
      el.textContent = fmt(C.oldPrice) + " ج.م";
      el.hidden = false;
    }
  });
  const hasDiscount = !!(C.oldPrice && C.oldPrice > C.price);
  $$("[data-old-num]").forEach((el) => (el.textContent = hasDiscount ? fmt(C.oldPrice) : ""));
  $$("[data-save]").forEach((el) => (el.textContent = hasDiscount ? fmt(C.oldPrice - C.price) : ""));
  $$("[data-discount]").forEach((el) => (el.hidden = !hasDiscount));
  $("[data-year]").textContent = new Date().getFullYear();

  /* ---------- Reviews ---------- */
  const reviewsSection = $("[data-reviews-section]");
  if (!C.showReviews || !C.reviews || !C.reviews.length) {
    reviewsSection.remove();
    const link = $("[data-reviews-link]");
    if (link) link.remove();
  } else {
    const star = (on) => `<svg class="ico ${on ? "" : "off"}"><use href="#i-star"/></svg>`;
    $("[data-reviews]").innerHTML = C.reviews
      .map(
        (r) => `
      <article class="review reveal">
        <div class="review__stars" aria-label="${r.stars} من 5">${[1, 2, 3, 4, 5].map((i) => star(i <= r.stars)).join("")}</div>
        <p>${esc(r.text)}</p>
        <div class="review__who">
          <span class="review__avatar">${esc(r.name.trim().charAt(0))}</span>
          <div><b>${esc(r.name)}</b><span>${esc(r.city || "")}</span></div>
        </div>
      </article>`
      )
      .join("");
  }

  /* ---------- Social / WhatsApp in footer ---------- */
  const social = [];
  if (C.whatsapp) social.push(["https://wa.me/" + C.whatsapp, "i-whatsapp", "واتساب"]);
  if (C.social.instagram) social.push([C.social.instagram, "i-instagram", "Instagram"]);
  if (C.social.facebook) social.push([C.social.facebook, "i-facebook", "Facebook"]);
  if (C.social.tiktok) social.push([C.social.tiktok, "i-tiktok", "TikTok"]);
  $("[data-social]").innerHTML = social
    .map(([href, icon, label]) => `<a href="${href}" target="_blank" rel="noopener"><svg class="ico"><use href="#${icon}"/></svg>${label}</a>`)
    .join("");

  /* ---------- Header shadow + sticky mobile CTA ---------- */
  const header = $(".header");
  const sticky = $("[data-sticky]");
  const heroBuy = $(".hero__buy");
  const onScroll = () => {
    header.classList.toggle("scrolled", window.scrollY > 8);
    const pastHero = heroBuy.getBoundingClientRect().bottom < 0;
    const nearEnd = window.innerHeight + window.scrollY > document.body.scrollHeight - 420;
    const show = pastHero && !nearEnd;
    sticky.classList.toggle("show", show);
    sticky.setAttribute("aria-hidden", show ? "false" : "true");
    $("button", sticky).tabIndex = show ? 0 : -1;
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- Reveal on scroll ---------- */
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && (e.target.classList.add("in"), io.unobserve(e.target))),
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );
    $$(".reveal").forEach((el) => io.observe(el));
  } else {
    $$(".reveal").forEach((el) => el.classList.add("in"));
  }

  /* ---------- Hero slideshow (01 / 02) ---------- */
  const slides = $$("[data-slides] picture");
  const dots = $$("[data-dots] button");
  let slide = 0, slideTimer;
  const goSlide = (i) => {
    slide = (i + slides.length) % slides.length;
    slides.forEach((s, k) => s.classList.toggle("is-active", k === slide));
    dots.forEach((d, k) => d.classList.toggle("is-active", k === slide));
  };
  const autoSlide = () => {
    clearInterval(slideTimer);
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      slideTimer = setInterval(() => goSlide(slide + 1), 5500);
  };
  dots.forEach((d, k) => d.addEventListener("click", () => { goSlide(k); autoSlide(); }));
  if (slides.length > 1) autoSlide();

  /* ---------- Buy box thumbnails ---------- */
  const mainImg = $("[data-main]");
  $$("[data-thumbs] button").forEach((b) =>
    b.addEventListener("click", () => {
      $$("[data-thumbs] button").forEach((x) => x.classList.toggle("is-active", x === b));
      mainImg.style.opacity = 0;
      setTimeout(() => { mainImg.src = b.dataset.src; mainImg.style.opacity = 1; }, 180);
    })
  );

  /* ---------- Gallery strip: نسخة تانية من الصور عشان الحركة تبقى متصلة من غير قطع ---------- */
  const strip = $("[data-track]");
  if (strip) {
    Array.from(strip.children).forEach((fig) => {
      const c = fig.cloneNode(true);
      c.setAttribute("aria-hidden", "true");
      strip.appendChild(c);
    });
  }

  /* ---------- Lightbox ---------- */
  const lb = $("[data-lightbox]");
  $$("[data-gallery] img").forEach((img) =>
    img.addEventListener("click", () => {
      $("img", lb).src = img.dataset.full || img.src;
      $("img", lb).alt = img.alt;
      lb.hidden = false;
      document.body.classList.add("locked");
    })
  );
  const closeLb = () => {
    lb.hidden = true;
    document.body.classList.remove("locked");
  };
  lb.addEventListener("click", (e) => (e.target === lb || e.target.closest("[data-lb-close]")) && closeLb());

  /* =========================================================
     ORDER MODAL
     ========================================================= */
  const modal = $("[data-modal]");
  const form = $("[data-form]");
  const done = $("[data-done]");
  const submitBtn = $("[data-submit]");
  const formError = $("[data-form-error]");
  const govSelect = $("[data-gov]");
  let qty = 1;
  let lastFocus = null;
  let sending = false;

  // المحافظات
  Object.keys(C.shipping).forEach((g) => {
    const o = document.createElement("option");
    o.value = g;
    o.textContent = g;
    govSelect.appendChild(o);
  });

  function openModal() {
    lastFocus = document.activeElement;
    form.hidden = false;
    done.hidden = true;
    formError.hidden = true;
    modal.hidden = false;
    document.body.classList.add("locked");
    restoreDraft();
    updateSummary();
    setTimeout(() => {
      // على الموبايل منفتحش الكيبورد فجأة، على اللاب نركّز على أول خانة
      if (window.matchMedia("(min-width: 700px)").matches) form.elements.name.focus();
      else $(".modal__x", modal).focus({ preventScroll: true });
    }, 60);
    track("InitiateCheckout", { value: C.price * qty, currency: "EGP" });
  }

  function closeModal() {
    if (sending) return;
    modal.hidden = true;
    document.body.classList.remove("locked");
    if (lastFocus) lastFocus.focus({ preventScroll: true });
  }

  $$("[data-order]").forEach((b) => b.addEventListener("click", openModal));
  modal.addEventListener("click", (e) => e.target.closest("[data-close]") && closeModal());
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (!lb.hidden) closeLb();
      else if (!modal.hidden) closeModal();
    }
    // حبس التركيز جوه النافذة
    if (e.key === "Tab" && !modal.hidden) {
      const f = $$("button, input, select, textarea, a[href]", $(".modal__box"))
        .filter((el) => !el.disabled && el.offsetParent !== null && el.tabIndex !== -1);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  /* ---------- Quantity ---------- */
  $$("[data-qty]").forEach((b) =>
    b.addEventListener("click", () => {
      qty = Math.min(C.maxQty, Math.max(1, qty + Number(b.dataset.qty)));
      updateSummary();
      saveDraft();
    })
  );

  /* ---------- Summary ---------- */
  function totals() {
    const gov = govSelect.value;
    const ship = gov ? Number(C.shipping[gov] || 0) : null;
    const sub = C.price * qty;
    return { sub, ship, total: sub + (ship || 0) };
  }

  function updateSummary() {
    const t = totals();
    $("[data-qty-val]").textContent = qty;
    $("[data-sum-qty]").textContent = qty;
    $("[data-sum-sub]").textContent = fmt(t.sub);
    $("[data-sum-ship]").innerHTML =
      t.ship === null ? '<span style="color:var(--muted)">اختار المحافظة</span>' : t.ship === 0 ? "مجاني" : `<b>${fmt(t.ship)}</b> ج.م`;
    $("[data-sum-total]").textContent = fmt(t.total);
    if (hasDiscount) $("[data-sum-save]").textContent = fmt((C.oldPrice - C.price) * qty);
    $('[data-qty="-1"]').disabled = qty <= 1;
    $('[data-qty="1"]').disabled = qty >= C.maxQty;
  }

  govSelect.addEventListener("change", updateSummary);

  /* ---------- Validation ---------- */
  // يحوّل الأرقام العربي (٠١٢) لإنجليزي ويشيل المسافات و +20
  function normPhone(v) {
    let s = String(v || "")
      .replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d))
      .replace(/[۰-۹]/g, (d) => "۰۱۲۳۴۵۶۷۸۹".indexOf(d))
      .replace(/[^\d+]/g, "");
    if (s.startsWith("+20")) s = "0" + s.slice(3);
    else if (s.startsWith("0020")) s = "0" + s.slice(4);
    else if (s.startsWith("20") && s.length === 12) s = "0" + s.slice(2);
    return s;
  }
  const PHONE_RE = /^01[0125]\d{8}$/;

  const rules = {
    name: (v) => (v.trim().length < 3 ? "اكتب اسمك بالكامل" : v.trim().split(/\s+/).length < 2 ? "اكتب الاسم الأول واسم العيلة" : ""),
    phone: (v) => (!v.trim() ? "رقم الموبايل مطلوب" : !PHONE_RE.test(normPhone(v)) ? "اكتب رقم موبايل مصري صحيح (11 رقم ويبدأ بـ 01)" : ""),
    phone2: (v) => (v.trim() && !PHONE_RE.test(normPhone(v)) ? "الرقم ده مش صحيح" : ""),
    governorate: (v) => (!v ? "اختار المحافظة" : ""),
    city: (v) => (v.trim().length < 2 ? "اكتب المدينة أو المنطقة" : ""),
    address: (v) => (v.trim().length < 8 ? "اكتب العنوان بالتفصيل عشان المندوب يوصلك" : ""),
  };

  function check(name) {
    const el = form.elements[name];
    const msg = rules[name](el.value);
    const field = el.closest(".field");
    field.classList.toggle("invalid", !!msg);
    $(".err", field).textContent = msg;
    return !msg;
  }

  Object.keys(rules).forEach((n) => {
    const el = form.elements[n];
    el.addEventListener("blur", () => el.value && check(n));
    el.addEventListener("input", () => {
      if (el.closest(".field").classList.contains("invalid")) check(n);
      saveDraft();
    });
  });
  form.elements.notes.addEventListener("input", saveDraft);

  /* ---------- Draft (لو قفل الفورم ورجع، بياناته متضيعش) ---------- */
  function saveDraft() {
    try {
      const d = { qty };
      ["name", "phone", "phone2", "governorate", "city", "address", "notes"].forEach((k) => (d[k] = form.elements[k].value));
      localStorage.setItem(DRAFT_KEY, JSON.stringify(d));
    } catch (_) {}
  }
  function restoreDraft() {
    try {
      const d = JSON.parse(localStorage.getItem(DRAFT_KEY) || "null");
      if (!d) return;
      ["name", "phone", "phone2", "governorate", "city", "address", "notes"].forEach((k) => {
        if (d[k] && !form.elements[k].value) form.elements[k].value = d[k];
      });
      if (d.qty) qty = Math.min(C.maxQty, Math.max(1, d.qty));
    } catch (_) {}
  }

  /* ---------- Submit ---------- */
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (sending) return;
    formError.hidden = true;

    const ok = Object.keys(rules).map(check).every(Boolean);
    if (!ok) {
      const firstBad = $(".field.invalid input, .field.invalid select, .field.invalid textarea", form);
      if (firstBad) {
        firstBad.scrollIntoView({ behavior: "smooth", block: "center" });
        firstBad.focus({ preventScroll: true });
      }
      return;
    }

    const t = totals();
    const f = form.elements;
    const order = {
      name: f.name.value.trim(),
      phone: normPhone(f.phone.value),
      phone2: f.phone2.value.trim() ? normPhone(f.phone2.value) : "",
      governorate: f.governorate.value,
      city: f.city.value.trim(),
      address: f.address.value.trim(),
      notes: f.notes.value.trim(),
      qty,
      unitPrice: C.price,
      subtotal: t.sub,
      shipping: t.ship || 0,
      total: t.total,
      website: f.website.value, // honeypot
      source: location.href,
      userAgent: navigator.userAgent,
    };

    setSending(true);
    try {
      const res = await sendOrder(order);
      showDone(order, res.orderId);
      localStorage.removeItem(DRAFT_KEY);
      form.reset();
      qty = 1;
      track("Purchase", { value: order.total, currency: "EGP" });
    } catch (err) {
      console.error(err);
      showError(order);
    } finally {
      setSending(false);
    }
  });

  function setSending(on) {
    sending = on;
    submitBtn.classList.toggle("loading", on);
    $(".btn__label", submitBtn).textContent = on ? "جاري إرسال الطلب…" : "تأكيد الطلب";
  }

  async function sendOrder(order) {
    // وضع تجريبي: لو مفيش رابط شيت، نحفظ في المتصفح
    if (!C.sheetUrl) {
      console.warn("[Moven] sheetUrl فاضي في config.js — الطلب اتحفظ في المتصفح بس (وضع تجريبي).");
      await new Promise((r) => setTimeout(r, 900));
      const list = JSON.parse(localStorage.getItem("moven_demo_orders") || "[]");
      const orderId = "MV-" + (1001 + list.length);
      list.push({ orderId, date: new Date().toISOString(), ...order });
      localStorage.setItem("moven_demo_orders", JSON.stringify(list));
      return { ok: true, orderId };
    }

    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 25000);
    try {
      // text/plain عشان الطلب يروح لـ Google Apps Script من غير مشاكل CORS
      const r = await fetch(C.sheetUrl, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(order),
        signal: ctrl.signal,
      });
      const data = await r.json();
      if (!data.ok) throw new Error(data.error || "Sheet error");
      return data;
    } finally {
      clearTimeout(timer);
    }
  }

  function showDone(order, id) {
    $("[data-done-id]").textContent = id || "—";
    $("[data-done-name]").textContent = order.name.split(" ")[0];
    $("[data-done-phone]").textContent = order.phone;
    $("[data-done-total]").textContent = fmt(order.total);
    form.hidden = true;
    done.hidden = false;
    $("button", done).focus({ preventScroll: true });
  }

  function showError(order) {
    let html = "حصلت مشكلة في إرسال الطلب. اتأكد من النت وجرب تاني.";
    if (C.whatsapp) {
      const msg =
        `طلب باكدج Moven\n` +
        `الاسم: ${order.name}\nالموبايل: ${order.phone}${order.phone2 ? " / " + order.phone2 : ""}\n` +
        `المحافظة: ${order.governorate} - ${order.city}\nالعنوان: ${order.address}\n` +
        `الكمية: ${order.qty}\nالإجمالي: ${order.total} ج.م` +
        (order.notes ? `\nملاحظات: ${order.notes}` : "");
      html += ` أو <a href="https://wa.me/${C.whatsapp}?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">ابعت طلبك على واتساب</a>.`;
    }
    formError.innerHTML = html;
    formError.hidden = false;
  }

  /* ---------- Meta Pixel (اختياري) ---------- */
  function track(ev, params) {
    if (window.fbq) window.fbq("track", ev, params);
  }
  if (C.metaPixelId) {
    /* eslint-disable */
    !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
    /* eslint-enable */
    window.fbq("init", C.metaPixelId);
    window.fbq("track", "PageView");
  }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
})();
