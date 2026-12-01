/* ==========================================================================
   RELAY Project Page — Interactive Visualizations & UI Controller
   Zero-dependency vanilla JS · Audit-verified data from data.js
   ========================================================================== */

(function () {
  "use strict";

  const DATA = window.RELAY_DATA;
  if (!DATA) return;

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  // --------------------------------------------------------------------------
  // Toast helper & Clipboard
  // --------------------------------------------------------------------------
  let toastTimer = null;
  function showToast(msg) {
    const el = $("#toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2200);
  }

  async function copyText(text, label) {
    try {
      await navigator.clipboard.writeText(text);
      showToast(label || "Copied to clipboard");
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
      showToast(label || "Copied to clipboard");
    }
  }

  // --------------------------------------------------------------------------
  // 1. Sticky Morphing Header & Scroll Reveal
  // --------------------------------------------------------------------------
  function initHeaderAndReveal() {
    const header = $("#site-header");
    const darkSections = $$(".dark-trigger");
    const navLinks = $$(".site-header nav a");
    const navToggle = $("#nav-toggle");

    function updateHeaderTone() {
      const y = window.scrollY;
      const probeY = 34;
      let overDark = false;
      for (const sec of darkSections) {
        const r = sec.getBoundingClientRect();
        if (r.top <= probeY && r.bottom >= probeY) {
          overDark = true;
          break;
        }
      }
      header.classList.toggle("is-dark", overDark);
      header.classList.toggle("is-top", overDark && y < 36);
    }

    window.addEventListener("scroll", updateHeaderTone, { passive: true });
    window.addEventListener("resize", updateHeaderTone, { passive: true });
    updateHeaderTone();

    if (navToggle) {
      navToggle.addEventListener("click", () => {
        const open = header.classList.toggle("nav-open");
        navToggle.setAttribute("aria-expanded", String(open));
      });
      navLinks.forEach((a) => {
        a.addEventListener("click", () => {
          header.classList.remove("nav-open");
          navToggle.setAttribute("aria-expanded", "false");
        });
      });
    }

    // Active section highlight
    const sections = navLinks
      .map((a) => ({ link: a, el: $(a.getAttribute("href")) }))
      .filter((x) => x.el);

    if ("IntersectionObserver" in window && sections.length) {
      const navObs = new IntersectionObserver(
        (entries) => {
          entries.forEach((e) => {
            if (e.isIntersecting) {
              const id = "#" + e.target.id;
              navLinks.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === id));
            }
          });
        },
        { rootMargin: "-35% 0px -55% 0px" }
      );
      sections.forEach((s) => navObs.observe(s.el));
    }

    // Scroll reveal — resilient across tall cards, fast scrolls, and deep hash links
    const reveals = $$(".reveal");
    function revealNearViewport() {
      const vh = window.innerHeight || 900;
      reveals.forEach((el) => {
        if (el.classList.contains("in")) return;
        const r = el.getBoundingClientRect();
        if (r.top < vh + 140 && r.bottom > -140) {
          el.classList.add("in");
        }
      });
    }

    if (prefersReducedMotion || !("IntersectionObserver" in window)) {
      reveals.forEach((el) => el.classList.add("in"));
    } else {
      const revObs = new IntersectionObserver(
        (entries) => {
          entries.forEach((e) => {
            if (e.isIntersecting) {
              e.target.classList.add("in");
              revObs.unobserve(e.target);
            }
          });
        },
        { threshold: 0.01, rootMargin: "120px 0px 120px 0px" }
      );
      reveals.forEach((el) => revObs.observe(el));
      window.addEventListener("scroll", revealNearViewport, { passive: true });
      window.addEventListener("hashchange", () => setTimeout(revealNearViewport, 60));
      revealNearViewport();
    }
  }

  // --------------------------------------------------------------------------
  // 2. Hero Ambient Neural-Relay Flow Canvas
  // --------------------------------------------------------------------------
  function initHeroCanvas() {
    const canvas = $("#hero-canvas");
    const hero = $("#top");
    const pauseBtn = $("#hero-pause");
    const pauseIcon = $("#hero-pause-icon");
    if (!canvas || !hero) return;

    const ctx = canvas.getContext("2d");
    let width = 0, height = 0, dpr = 1;
    let userPaused = prefersReducedMotion;
    let heroVisible = true;
    let rafId = null;

    const streams = [];
    const STREAM_COUNT = 16;

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = hero.clientWidth;
      height = hero.clientHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!streams.length) seedStreams();
    }

    function seedStreams() {
      streams.length = 0;
      for (let i = 0; i < STREAM_COUNT; i++) {
        const isStage2 = i % 3 === 0;
        streams.push({
          yFrac: (i + 0.5) / STREAM_COUNT,
          x: Math.random() * width,
          speed: 0.45 + Math.random() * 0.65,
          len: 90 + Math.random() * 140,
          stage2: isStage2,
          phase: Math.random() * Math.PI * 2,
          stopXFrac: isStage2 ? 0.68 + Math.random() * 0.16 : 0.32 + Math.random() * 0.16
        });
      }
    }

    function drawFrame(t) {
      ctx.clearRect(0, 0, width, height);

      // Subtle architectural grid lines representing checkpoints 128, 256, 512
      const checkpoints = [
        { x: width * 0.24, col: "rgba(95, 191, 174, 0.10)" },
        { x: width * 0.44, col: "rgba(95, 191, 174, 0.15)" },
        { x: width * 0.68, col: "rgba(217, 165, 72, 0.15)" }
      ];
      checkpoints.forEach((cp) => {
        ctx.save();
        ctx.strokeStyle = cp.col;
        ctx.setLineDash([4, 8]);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cp.x, 0);
        ctx.lineTo(cp.x, height);
        ctx.stroke();
        ctx.restore();
      });

      const time = (t || 0) * 0.001;
      for (const s of streams) {
        const y = s.yFrac * height + Math.sin(time * 0.8 + s.phase) * 9;
        const stopX = s.stopXFrac * width;

        // Faint horizontal guide track
        ctx.strokeStyle = "rgba(244, 239, 228, 0.035)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();

        // Moving token pulse
        const x1 = Math.max(0, s.x - s.len);
        const x2 = Math.min(stopX, s.x);
        if (x2 > x1) {
          const grad = ctx.createLinearGradient(x1, y, x2, y);
          if (s.stage2) {
            grad.addColorStop(0, "rgba(217, 165, 72, 0)");
            grad.addColorStop(1, "rgba(217, 165, 72, 0.55)");
          } else {
            grad.addColorStop(0, "rgba(95, 191, 174, 0)");
            grad.addColorStop(1, "rgba(95, 191, 174, 0.52)");
          }
          ctx.strokeStyle = grad;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(x1, y);
          ctx.lineTo(x2, y);
          ctx.stroke();

          // Leading node
          ctx.fillStyle = s.stage2 ? "#d9a548" : "#5fbfae";
          ctx.beginPath();
          ctx.arc(x2, y, 2.6, 0, Math.PI * 2);
          ctx.fill();
        }

        // Stop/relay node glow at checkpoint
        const dist = Math.abs(s.x - stopX);
        if (dist < 44) {
          const alpha = (1 - dist / 44) * 0.55;
          ctx.strokeStyle = s.stage2
            ? `rgba(217, 165, 72, ${alpha.toFixed(2)})`
            : `rgba(95, 191, 174, ${alpha.toFixed(2)})`;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(stopX, y, 5 + (1 - dist / 44) * 8, 0, Math.PI * 2);
          ctx.stroke();
        }

        if (!userPaused) {
          s.x += s.speed * 1.4;
          if (s.x - s.len > stopX + 60) {
            s.x = -Math.random() * 140;
          }
        }
      }
    }

    function loop(t) {
      if (!heroVisible || userPaused) {
        rafId = null;
        return;
      }
      drawFrame(t);
      rafId = requestAnimationFrame(loop);
    }

    function updatePauseUI() {
      if (!pauseBtn || !pauseIcon) return;
      pauseBtn.setAttribute("aria-pressed", String(userPaused));
      pauseIcon.innerHTML = userPaused
        ? '<path d="M5 3l8 5-8 5V3z" />'
        : '<rect x="3" y="2.5" width="3.5" height="11" rx="1" /><rect x="9.5" y="2.5" width="3.5" height="11" rx="1" />';
    }

    if (pauseBtn) {
      pauseBtn.addEventListener("click", () => {
        userPaused = !userPaused;
        updatePauseUI();
        if (!userPaused && heroVisible && !rafId) rafId = requestAnimationFrame(loop);
      });
    }

    if ("IntersectionObserver" in window) {
      new IntersectionObserver((entries) => {
        heroVisible = entries[0].isIntersecting;
        if (heroVisible && !userPaused && !rafId) rafId = requestAnimationFrame(loop);
      }).observe(hero);
    }

    window.addEventListener("resize", resize, { passive: true });
    resize();
    updatePauseUI();
    drawFrame(0);
    if (!userPaused) rafId = requestAnimationFrame(loop);
  }

  // --------------------------------------------------------------------------
  // 3. Interactive Live Paradigm & Trajectory Simulator
  // --------------------------------------------------------------------------
  function initSimulator() {
    const cardsRoot = $("#sim-cards");
    const lanesRoot = $("#sim-lanes");
    const slider = $("#sim-slider");
    const clockEl = $("#sim-clock");
    const playBtn = $("#sim-play");
    const stepBtn = $("#sim-step");
    const replayBtn = $("#sim-replay");
    const speedBtn = $("#sim-speed");
    const imgEl = $("#sim-img");
    const cropWrap = $("#sim-crop-wrap");
    const cropImg = $("#sim-crop-img");
    const cropLbl = $("#sim-crop-lbl");
    const dsLbl = $("#sim-dataset-lbl");
    const qLbl = $("#sim-question-lbl");

    if (!cardsRoot || !lanesRoot) return;

    let scenarioIdx = 0;
    let currentTok = 0;
    let playing = !prefersReducedMotion;
    let speedMult = 1;
    let lastTs = 0;
    let simVisible = false;

    function getScenario() {
      return DATA.simulatorScenarios[scenarioIdx];
    }

    function renderScenarioCards() {
      cardsRoot.innerHTML = DATA.simulatorScenarios
        .map(
          (sc, i) => `
        <button type="button" class="sim-card ${i === scenarioIdx ? "on" : ""}" data-idx="${i}" role="tab" aria-selected="${i === scenarioIdx}">
          <img src="${sc.image}" alt="${sc.title}" />
          <div>
            <span class="sim-card-tag tag-${sc.tagTone}">${sc.tag}</span>
            <b>${sc.title}</b>
            <small>${sc.subtitle}</small>
          </div>
        </button>`
        )
        .join("");

      $$(".sim-card", cardsRoot).forEach((btn) => {
        btn.addEventListener("click", () => {
          scenarioIdx = Number(btn.dataset.idx);
          loadScenario(true);
        });
      });
    }

    function loadScenario(autoPlay) {
      const sc = getScenario();
      renderScenarioCards();
      imgEl.src = sc.image;
      imgEl.alt = sc.title;
      dsLbl.textContent = `${sc.dataset} · Ground Truth: (${sc.gt})`;
      qLbl.textContent = sc.question;

      if (sc.cropImage) {
        cropWrap.style.display = "block";
        cropImg.src = sc.cropImage;
        cropLbl.textContent = sc.cropLabel || "Crop";
        cropWrap.classList.remove("active");
      } else {
        cropWrap.style.display = "none";
      }

      slider.max = String(sc.maxScale);
      currentTok = prefersReducedMotion ? sc.maxScale : 0;
      playing = autoPlay && !prefersReducedMotion;
      updatePlayBtn();
      buildLanesDOM();
      renderFrame();
    }

    function buildLanesDOM() {
      const sc = getScenario();
      const order = [
        { key: "latentmas", cls: "" },
        { key: "afterfinish", cls: "" },
        { key: "relay", cls: "lane-relay" }
      ];

      lanesRoot.innerHTML = order
        .map(({ key, cls }) => {
          const lane = sc.lanes[key];
          const segHtml = lane.segments
            .map(
              (seg, sIdx) =>
                `<div class="lane-seg seg-${seg.type}" data-lane="${key}" data-seg="${sIdx}" style="width:0%" title="${seg.label}: ${seg.tokens} tok"></div>`
            )
            .join("");

          const probesHtml = (lane.probes || [])
            .map(
              (p, pIdx) =>
                `<span class="probe-chip st-${p.status}" data-probe="${pIdx}">${p.text}</span>`
            )
            .join("");

          return `
          <div class="sim-lane ${cls}" data-lane-box="${key}">
            <div class="lane-head">
              <div class="lane-title">
                <strong>${lane.name}</strong>
                <small>${lane.meta}</small>
              </div>
              <div class="lane-metrics">
                <span class="lane-tok" data-tok="${key}">0 tok</span>
                <span class="lane-badge badge-running" data-badge="${key}">Running…</span>
                ${lane.savingsPct ? `<span class="lane-badge badge-save" data-save="${key}" style="display:none">${lane.savingsPct}</span>` : ""}
              </div>
            </div>
            <div class="lane-track-wrap">${segHtml}</div>
            ${probesHtml ? `<div class="lane-markers">${probesHtml}</div>` : ""}
            <p class="lane-note">${lane.note}</p>
          </div>`;
        })
        .join("");
    }

    function renderFrame() {
      const sc = getScenario();
      const maxS = sc.maxScale;
      slider.value = String(Math.round(currentTok));
      clockEl.textContent = `${Math.round(currentTok)} / ${maxS} tok`;

      ["latentmas", "afterfinish", "relay"].forEach((key) => {
        const lane = sc.lanes[key];
        const reached = Math.min(currentTok, lane.totalTokens);
        const done = currentTok >= lane.totalTokens;

        const tokEl = $(`[data-tok="${key}"]`, lanesRoot);
        const badgeEl = $(`[data-badge="${key}"]`, lanesRoot);
        const saveEl = $(`[data-save="${key}"]`, lanesRoot);
        if (tokEl) tokEl.textContent = `${Math.round(reached).toLocaleString()} tok`;

        if (badgeEl) {
          if (done) {
            badgeEl.className = `lane-badge ${lane.correct ? "badge-ok" : "badge-bad"}`;
            badgeEl.textContent = lane.correct ? `✓ Correct (${lane.answer})` : `✗ Wrong (${lane.answer})`;
          } else {
            badgeEl.className = "lane-badge badge-running";
            badgeEl.textContent = "Decoding…";
          }
        }
        if (saveEl) {
          saveEl.style.display = done ? "inline-block" : "none";
        }

        // Update each segment width
        let accum = 0;
        lane.segments.forEach((seg, sIdx) => {
          const segEl = $(`[data-lane="${key}"][data-seg="${sIdx}"]`, lanesRoot);
          if (!segEl) return;
          const segFilled = Math.max(0, Math.min(seg.tokens, reached - accum));
          const pct = (segFilled / maxS) * 100;
          segEl.style.width = `${pct.toFixed(2)}%`;
          segEl.textContent = pct > 7.5 ? seg.label : "";
          accum += seg.tokens;
        });

        // Update probes & crop highlight on RELAY lane
        if (key === "relay" && lane.probes) {
          lane.probes.forEach((p, pIdx) => {
            const pEl = $(`[data-probe="${pIdx}"]`, lanesRoot);
            if (pEl) pEl.classList.toggle("fired", currentTok >= p.at);
          });
          if (sc.cropImage && lane.resetAt) {
            cropWrap.classList.toggle("active", currentTok >= lane.resetAt);
          }
        }
      });
    }

    function updatePlayBtn() {
      playBtn.textContent = playing ? "Pause" : currentTok >= getScenario().maxScale ? "Replay" : "Play";
    }

    function tick(ts) {
      if (!lastTs) lastTs = ts;
      const dt = Math.min((ts - lastTs) / 1000, 0.08);
      lastTs = ts;

      if (playing && simVisible) {
        const sc = getScenario();
        const tokPerSec = (sc.maxScale / 6.2) * speedMult;
        currentTok += tokPerSec * dt;
        if (currentTok >= sc.maxScale) {
          currentTok = sc.maxScale;
          playing = false;
          updatePlayBtn();
        }
        renderFrame();
      }
      requestAnimationFrame(tick);
    }

    playBtn.addEventListener("click", () => {
      const sc = getScenario();
      if (currentTok >= sc.maxScale) currentTok = 0;
      playing = !playing;
      updatePlayBtn();
      renderFrame();
    });

    stepBtn.addEventListener("click", () => {
      const sc = getScenario();
      playing = false;
      currentTok = Math.min(sc.maxScale, currentTok + 128);
      updatePlayBtn();
      renderFrame();
    });

    replayBtn.addEventListener("click", () => {
      currentTok = 0;
      playing = true;
      updatePlayBtn();
      renderFrame();
    });

    speedBtn.addEventListener("click", () => {
      speedMult = speedMult === 1 ? 2 : 1;
      speedBtn.textContent = `${speedMult}× Speed`;
      speedBtn.classList.toggle("on", speedMult === 2);
    });

    slider.addEventListener("input", () => {
      playing = false;
      currentTok = Number(slider.value);
      updatePlayBtn();
      renderFrame();
    });

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(
        (entries) => {
          simVisible = entries[0].isIntersecting;
        },
        { threshold: 0.15 }
      ).observe($("#simulator"));
    } else {
      simVisible = true;
    }

    loadScenario(true);
    requestAnimationFrame(tick);
  }

  // --------------------------------------------------------------------------
  // 4. Interactive Verified Case Explorer with Crop Loupe
  // --------------------------------------------------------------------------
  function initCases() {
    const filtersEl = $("#case-filters");
    const stripEl = $("#case-strip");
    const detailEl = $("#case-detail-col");
    const stageEl = $("#case-stage");
    const mainImg = $("#case-main-img");
    const bboxEl = $("#case-bbox");
    const bboxTag = $("#case-bbox-tag");
    const loupeEl = $("#case-loupe");
    const loupeHint = $("#case-loupe-hint");
    const toggleBbox = $("#toggle-bbox");
    const btnOrig = $("#view-orig");
    const btnCrop = $("#view-crop");
    const btnLoupe = $("#view-loupe");

    if (!stripEl || !detailEl) return;

    let activeFilter = "all";
    let activeCaseId = DATA.cases[1].id; // Start on WeMath #490 to immediately showcase crop + box!
    let viewMode = "orig"; // 'orig' | 'crop' | 'loupe'

    function getCase() {
      return DATA.cases.find((c) => c.id === activeCaseId) || DATA.cases[0];
    }

    function renderStrip() {
      stripEl.innerHTML = DATA.cases
        .map((c) => {
          const visible = activeFilter === "all" || c.category === activeFilter;
          return `
          <button type="button" class="case-thumb-btn ${c.id === activeCaseId ? "active" : ""} ${visible ? "" : "hidden"}" data-id="${c.id}">
            <img src="${c.image}" alt="${c.title}" />
            <span>${c.title.split("—")[0].trim()}</span>
            <small>${c.badge}</small>
          </button>`;
        })
        .join("");

      $$(".case-thumb-btn", stripEl).forEach((btn) => {
        btn.addEventListener("click", () => {
          activeCaseId = btn.dataset.id;
          const c = getCase();
          if (viewMode === "crop" && !c.cropImage) viewMode = "orig";
          renderStrip();
          renderCaseDetail();
        });
      });
    }

    function updateVisualMode() {
      const c = getCase();
      const hasCrop = Boolean(c.cropImage && c.box);
      btnCrop.disabled = !hasCrop;
      toggleBbox.disabled = !hasCrop;
      if (!hasCrop && viewMode === "crop") viewMode = "orig";

      btnOrig.classList.toggle("active", viewMode === "orig");
      btnCrop.classList.toggle("active", viewMode === "crop");
      btnLoupe.classList.toggle("active", viewMode === "loupe");

      const imgSrc = viewMode === "crop" && hasCrop ? c.cropImage : c.image;
      mainImg.src = imgSrc;
      mainImg.alt = c.title;

      // Bounding box overlay
      if (hasCrop && viewMode !== "crop" && toggleBbox.checked) {
        const [W, H] = c.imgSize;
        const [x1, y1, x2, y2] = c.box;
        bboxEl.style.display = "block";
        bboxEl.style.left = `${(x1 / W) * 100}%`;
        bboxEl.style.top = `${(y1 / H) * 100}%`;
        bboxEl.style.width = `${((x2 - x1) / W) * 100}%`;
        bboxEl.style.height = `${((y2 - y1) / H) * 100}%`;
        bboxTag.textContent = `Perceiver Crop (${c.zoomFactor})`;
        if (y1 / H < 0.12) {
          bboxTag.style.top = "6px";
          bboxTag.style.left = "6px";
        } else {
          bboxTag.style.top = "-24px";
          bboxTag.style.left = "-2px";
        }
      } else {
        bboxEl.style.display = "none";
      }

      loupeEl.style.display = "none";
      stageEl.style.cursor = viewMode === "loupe" ? "none" : "default";
      loupeHint.textContent =
        viewMode === "loupe"
          ? "Move cursor across the image to magnify fine visual details (2.6× lens)."
          : hasCrop
          ? `Perceiver localized box shown in gold (${c.zoomFactor} zoom). Click "Zoomed Crop" or "Hover Loupe" to inspect.`
          : "Stage 1 case (global visual features suffice — no Stage 2 crop needed). Use 'Hover Loupe' to magnify.";
    }

    function renderCaseDetail() {
      const c = getCase();
      updateVisualMode();

      const optsHtml = c.options
        .map((opt) => {
          const isGt = opt.startsWith(`(${c.gt})`);
          return `<span class="case-opt ${isGt ? "gt" : ""}">${opt}${isGt ? " ✓" : ""}</span>`;
        })
        .join("");

      const roHtml = c.readouts
        .map(
          (r) => `
        <div class="case-ro-pill">
          <small>${r.step}</small>
          <strong>${r.pred} (${r.conf})</strong>
          <span>${r.note}</span>
        </div>`
        )
        .join("");

      detailEl.innerHTML = `
        <div>
          <div class="case-header-meta">
            <span class="sim-card-tag tag-${c.badgeTone}">${c.badge}</span>
            <span class="case-backbone">${c.backbone}</span>
          </div>
          <h3 class="case-title">${c.title}</h3>
        </div>

        <div class="case-qbox">
          <p>${c.question}</p>
          <div class="case-opts">${optsHtml}</div>
        </div>

        <div class="case-readout-row">${roHtml}</div>

        <div class="case-compare-grid">
          <div class="case-outcome-card tone-${c.baselineCard.tone}">
            <div class="case-outcome-head">
              <strong>${c.baselineCard.title}</strong>
              <em>${c.baselineCard.verdict}</em>
            </div>
            <div class="case-outcome-tok">${c.baselineCard.tokens}</div>
            <p>${c.baselineCard.body}</p>
          </div>

          <div class="case-outcome-card tone-${c.relayCard.tone}">
            <div class="case-outcome-head">
              <strong>${c.relayCard.title}</strong>
              <em>${c.relayCard.verdict}</em>
            </div>
            <div class="case-outcome-tok">${c.relayCard.tokens}</div>
            <p>${c.relayCard.body}</p>
          </div>
        </div>
      `;
    }

    // Filter buttons
    $$("button", filtersEl).forEach((btn) => {
      btn.addEventListener("click", () => {
        activeFilter = btn.dataset.filter;
        $$("button", filtersEl).forEach((b) => b.setAttribute("aria-selected", String(b === btn)));
        const matches = DATA.cases.filter((c) => activeFilter === "all" || c.category === activeFilter);
        if (matches.length && !matches.some((m) => m.id === activeCaseId)) {
          activeCaseId = matches[0].id;
        }
        renderStrip();
        renderCaseDetail();
      });
    });

    btnOrig.addEventListener("click", () => { viewMode = "orig"; updateVisualMode(); });
    btnCrop.addEventListener("click", () => { viewMode = "crop"; updateVisualMode(); });
    btnLoupe.addEventListener("click", () => { viewMode = "loupe"; updateVisualMode(); });
    toggleBbox.addEventListener("change", updateVisualMode);

    // Interactive Loupe pointer tracking
    const ZOOM = 2.6;
    function moveLoupe(clientX, clientY) {
      if (viewMode !== "loupe") return;
      const imgRect = mainImg.getBoundingClientRect();
      const stageRect = stageEl.getBoundingClientRect();
      if (
        clientX < imgRect.left || clientX > imgRect.right ||
        clientY < imgRect.top || clientY > imgRect.bottom
      ) {
        loupeEl.style.display = "none";
        return;
      }
      const rx = clientX - imgRect.left;
      const ry = clientY - imgRect.top;
      const lw = 156;
      const lh = 156;
      loupeEl.style.display = "block";
      loupeEl.style.left = `${clientX - stageRect.left - lw / 2}px`;
      loupeEl.style.top = `${clientY - stageRect.top - lh / 2}px`;
      loupeEl.style.backgroundImage = `url("${mainImg.src}")`;
      loupeEl.style.backgroundSize = `${imgRect.width * ZOOM}px ${imgRect.height * ZOOM}px`;
      loupeEl.style.backgroundPosition = `${-(rx * ZOOM - lw / 2)}px ${-(ry * ZOOM - lh / 2)}px`;
    }

    stageEl.addEventListener("mousemove", (e) => moveLoupe(e.clientX, e.clientY));
    stageEl.addEventListener("mouseleave", () => { loupeEl.style.display = "none"; });
    stageEl.addEventListener(
      "touchmove",
      (e) => {
        if (viewMode === "loupe" && e.touches[0]) {
          e.preventDefault();
          moveLoupe(e.touches[0].clientX, e.touches[0].clientY);
        }
      },
      { passive: false }
    );
    stageEl.addEventListener("touchend", () => { loupeEl.style.display = "none"; });

    renderStrip();
    renderCaseDetail();
  }

  // --------------------------------------------------------------------------
  // 5. Method Inspector, Lightbox & Stage-1 Sensitivity Explorer
  // --------------------------------------------------------------------------
  function initMethodAndSensitivity() {
    const pillsEl = $("#method-pills");
    const detailEl = $("#method-detail");
    const lightbox = $("#lightbox");
    const openLb = $("#open-lightbox");
    const closeLb = $("#lightbox-close");
    const figImg = $("#method-fig-img");

    if (pillsEl && detailEl) {
      let activeNodeId = DATA.methodNodes[0].id;

      function renderMethodNode() {
        pillsEl.innerHTML = DATA.methodNodes
          .map(
            (n) =>
              `<button type="button" class="${n.id === activeNodeId ? "active" : ""}" data-nid="${n.id}" role="tab" aria-selected="${n.id === activeNodeId}">${n.title.split("(")[0].trim()}</button>`
          )
          .join("");
        $$("button", pillsEl).forEach((b) => {
          b.addEventListener("click", () => {
            activeNodeId = b.dataset.nid;
            renderMethodNode();
          });
        });

        const n = DATA.methodNodes.find((x) => x.id === activeNodeId) || DATA.methodNodes[0];
        detailEl.innerHTML = `
          <div class="method-stage-label">${n.stage}</div>
          <h3>${n.title}</h3>
          <div class="method-formula">${n.formula}</div>
          <span class="method-cost-badge">${n.cost}</span>
          <p>${n.summary}</p>
          <p class="method-why"><strong>Why it matters:</strong> ${n.why}</p>
        `;
      }
      renderMethodNode();
    }

    // Lightbox for method_flow.png
    function toggleLb(open) {
      if (!lightbox) return;
      lightbox.classList.toggle("open", open);
    }
    if (openLb) openLb.addEventListener("click", () => toggleLb(true));
    if (figImg) figImg.addEventListener("click", () => toggleLb(true));
    if (closeLb) closeLb.addEventListener("click", () => toggleLb(false));
    if (lightbox) {
      lightbox.addEventListener("click", (e) => {
        if (e.target === lightbox) toggleLb(false);
      });
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") toggleLb(false);
      });
    }

    // Stage-1 Sensitivity Interactive Dual Charts
    const togglesEl = $("#sens-toggles");
    const slider = $("#tau-slider");
    const tauDisplay = $("#tau-display");
    const kpisEl = $("#sens-kpis");
    const accSvg = $("#sens-acc-svg");
    const tokSvg = $("#sens-tok-svg");
    if (!togglesEl || !slider || !accSvg || !tokSvg) return;

    const S = DATA.sensitivityDev8B;
    const enabledPairs = { "128_256": true, "128_512": true, "256_512": true };
    let tauIdx = 9; // 0.9982 locked

    function renderToggles() {
      togglesEl.innerHTML = Object.entries(S.pairs)
        .map(
          ([k, p]) => `
        <button type="button" class="pair-toggle ${enabledPairs[k] ? "active" : ""}" data-pair="${k}">
          <i style="background:${p.color}"></i>${p.label}
        </button>`
        )
        .join("");
      $$(".pair-toggle", togglesEl).forEach((btn) => {
        btn.addEventListener("click", () => {
          const k = btn.dataset.pair;
          const activeCount = Object.values(enabledPairs).filter(Boolean).length;
          if (enabledPairs[k] && activeCount === 1) return; // keep at least 1 active
          enabledPairs[k] = !enabledPairs[k];
          renderToggles();
          renderSensitivity();
        });
      });
    }

    function drawLineChart(svg, metricKey, yMin, yMax, refVal, unit) {
      const W = 540, H = 245;
      const pad = { l: 48, r: 18, t: 18, b: 36 };
      const cw = W - pad.l - pad.r;
      const ch = H - pad.t - pad.b;
      const n = S.taus.length;

      const xPos = (i) => pad.l + (i / (n - 1)) * cw;
      const yPos = (v) => pad.t + (1 - (v - yMin) / (yMax - yMin)) * ch;

      let out = "";

      // Shaded plateau region [0.99 (idx 7), 0.9982 (idx 9)]
      const px1 = xPos(7);
      const px2 = xPos(9);
      out += `<rect x="${px1}" y="${pad.t}" width="${px2 - px1}" height="${ch}" fill="rgba(56,143,128,0.10)" rx="4" />`;
      out += `<text x="${(px1 + px2) / 2}" y="${H - pad.b - 8}" text-anchor="middle" font-size="9.5" font-family="JetBrains Mono,monospace" fill="#2c7a6c" font-weight="700">Plateau</text>`;

      // Y gridlines
      const yTicks = 4;
      for (let i = 0; i <= yTicks; i++) {
        const val = yMin + (i / yTicks) * (yMax - yMin);
        const y = yPos(val);
        out += `<line x1="${pad.l}" y1="${y}" x2="${W - pad.r}" y2="${y}" stroke="#e7ecef" stroke-width="1" />`;
        const lbl = metricKey === "acc" ? `${val.toFixed(1)}%` : `${Math.round(val)}`;
        out += `<text x="${pad.l - 8}" y="${y + 4}" text-anchor="end" font-size="10.5" font-family="JetBrains Mono,monospace" fill="#7a878c">${lbl}</text>`;
      }

      // X ticks (selected readable indices)
      [0, 3, 5, 7, 9, 11].forEach((idx) => {
        const x = xPos(idx);
        const tVal = S.taus[idx];
        const lbl = tVal === 0 ? "0.0" : String(tVal);
        out += `<text x="${x}" y="${H - 12}" text-anchor="middle" font-size="10" font-family="JetBrains Mono,monospace" fill="${idx === 9 ? "#2c7a6c" : "#7a878c"}" font-weight="${idx === 9 ? "700" : "400"}">${lbl}</text>`;
      });

      // Reference no-early-stop dashed line
      const ry = yPos(refVal);
      out += `<line x1="${pad.l}" y1="${ry}" x2="${W - pad.r}" y2="${ry}" stroke="#7a878c" stroke-width="1.2" stroke-dasharray="5 4" />`;

      // Active cursor vertical line
      const cx = xPos(tauIdx);
      out += `<line x1="${cx}" y1="${pad.t}" x2="${cx}" y2="${H - pad.b}" stroke="#13232b" stroke-width="1.2" stroke-dasharray="3 3" opacity="0.45" />`;

      // Plot enabled curves
      Object.entries(S.pairs).forEach(([k, pair]) => {
        if (!enabledPairs[k]) return;
        const d = pair.points
          .map((pt, i) => `${i === 0 ? "M" : "L"}${xPos(i).toFixed(1)},${yPos(pt[metricKey]).toFixed(1)}`)
          .join(" ");
        out += `<path d="${d}" fill="none" stroke="${pair.color}" stroke-width="${k === "128_256" ? "2.8" : "2"}" stroke-linecap="round" stroke-linejoin="round" />`;

        pair.points.forEach((pt, i) => {
          const x = xPos(i);
          const y = yPos(pt[metricKey]);
          const isCur = i === tauIdx;
          out += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${isCur ? 5.5 : 2.8}" fill="${isCur ? pair.color : "#fff"}" stroke="${pair.color}" stroke-width="${isCur ? 2.2 : 1.7}" />`;
          if (isCur && k === "128_256") {
            const label = metricKey === "acc" ? `${pt.acc.toFixed(2)}%` : `${pt.tok.toFixed(1)}${unit}`;
            const alignX = i > 7 ? x - 12 : x + 12;
            const anchor = i > 7 ? "end" : "start";
            const ty = Math.min(H - pad.b - 24, y + 18);
            const bw = label.length * 7.2 + 12;
            const bx = anchor === "end" ? alignX - bw + 4 : alignX - 4;
            out += `<rect x="${bx.toFixed(1)}" y="${(ty - 11.5).toFixed(1)}" width="${bw.toFixed(1)}" height="16" rx="4" fill="#ffffff" stroke="${pair.color}" stroke-width="1" opacity="0.96" />`;
            out += `<text x="${alignX.toFixed(1)}" y="${ty.toFixed(1)}" text-anchor="${anchor}" font-size="10.5" font-family="JetBrains Mono,monospace" font-weight="700" fill="${pair.color}">${label}</text>`;
          }
        });
      });

      svg.innerHTML = out;
    }

    function renderSensitivity() {
      const tau = S.taus[tauIdx];
      tauDisplay.textContent =
        tau === 0.9982 ? "0.9982 (Locked TRPS)" : tau === 0 ? "0.00 (Consistency Only)" : String(tau);

      const primaryKey = enabledPairs["128_256"]
        ? "128_256"
        : Object.keys(enabledPairs).find((k) => enabledPairs[k]);
      const pt = S.pairs[primaryKey].points[tauIdx];
      const deltaAcc = pt.acc - S.noStopAcc;
      const savedPct = ((S.noStopTok - pt.tok) / S.noStopTok) * 100;

      kpisEl.innerHTML = `
        <div class="sens-kpi">
          <small>Dev Acc. ${S.pairs[primaryKey].label.split("—")[0].trim()}</small>
          <strong>${pt.acc.toFixed(2)}%</strong>
          <span>${deltaAcc >= 0 ? "+" : ""}${deltaAcc.toFixed(2)} pp vs No Stop</span>
        </div>
        <div class="sens-kpi">
          <small>Mean Decoding Tokens</small>
          <strong>${pt.tok.toFixed(1)}</strong>
          <span>${savedPct >= 0 ? "−" : "+"}${Math.abs(savedPct).toFixed(1)}% vs 690.8</span>
        </div>
        <div class="sens-kpi">
          <small>Stage 1 Early-Stop Rate</small>
          <strong>${pt.stopPct.toFixed(1)}%</strong>
          <span>of 1,101 Dev runs</span>
        </div>
      `;

      drawLineChart(accSvg, "acc", 72.5, 75.3, S.noStopAcc, "%");
      drawLineChart(tokSvg, "tok", 320, 720, S.noStopTok, "");
    }

    slider.addEventListener("input", () => {
      tauIdx = Number(slider.value);
      renderSensitivity();
    });

    renderToggles();
    renderSensitivity();
  }

  // --------------------------------------------------------------------------
  // 6. Interactive Pareto Frontier & Sortable Benchmark Leaderboard
  // --------------------------------------------------------------------------
  function initBenchmarks() {
    const tabsEl = $("#suite-tabs");
    const titleEl = $("#pareto-title");
    const subEl = $("#pareto-subtitle");
    const svgEl = $("#pareto-svg");
    const tipEl = $("#pareto-tooltip");
    const scopeEl = $("#pareto-scope");
    const theadEl = $("#lb-thead");
    const tbodyEl = $("#lb-tbody");

    if (!tabsEl || !svgEl || !tbodyEl) return;

    const suiteKeys = Object.keys(DATA.benchmarks);
    let activeSuite = "qwen8b";
    let sortKey = "default";
    let sortDir = "desc";
    let hoveredMethod = null;

    const groupColors = {
      ours: "#388f80",
      "ours-alt": "#5fbfae",
      baseline: "#d55e00",
      mas: "#7a878c",
      "mas-up": "#5b717c",
      single: "#2866a8",
      ensemble: "#d9a548",
      trigger: "#c48c2d",
      ablation: "#9aa7ad"
    };

    function renderTabs() {
      tabsEl.innerHTML = suiteKeys
        .map((k) => {
          const s = DATA.benchmarks[k];
          return `<button type="button" class="suite-tab ${k === activeSuite ? "active" : ""}" data-suite="${k}" role="tab" aria-selected="${k === activeSuite}">${s.label}</button>`;
        })
        .join("");
      $$(".suite-tab", tabsEl).forEach((btn) => {
        btn.addEventListener("click", () => {
          activeSuite = btn.dataset.suite;
          sortKey = "default";
          hoveredMethod = null;
          renderTabs();
          renderSuite();
        });
      });
    }

    function showTooltip(row, clientX, clientY) {
      const s = DATA.benchmarks[activeSuite];
      const wrapRect = svgEl.parentElement.getBoundingClientRect();
      const cols = s.columns;
      const details = [
        row.c1 != null ? `${cols[0]}: ${row.c1.toFixed(1)}%` : null,
        row.c2 != null ? `${cols[1]}: ${row.c2.toFixed(1)}%` : null,
        row.c3 != null ? `${cols[2]}: ${row.c3.toFixed(1)}%` : null
      ]
        .filter(Boolean)
        .join(" · ");

      tipEl.innerHTML = `
        <strong>${row.method}</strong>
        <div class="tt-mono">${cols[3]}: ${row.acc.toFixed(1)}% &nbsp;|&nbsp; ${row.tok.toLocaleString()} tok (${row.ratio})</div>
        ${details ? `<div style="margin-top:4px;opacity:0.85">${details}</div>` : ""}
        <div style="margin-top:5px;font-size:11.5px;color:rgba(239,231,214,0.72)">${row.note}</div>
      `;

      let left = clientX - wrapRect.left + 14;
      let top = clientY - wrapRect.top - 16;
      if (left + 280 > wrapRect.width) left = Math.max(8, clientX - wrapRect.left - 294);
      if (top < 8) top = 12;
      tipEl.style.left = `${left}px`;
      tipEl.style.top = `${top}px`;
      tipEl.classList.add("show");
    }

    function hideTooltip() {
      tipEl.classList.remove("show");
    }

    function renderPareto() {
      const s = DATA.benchmarks[activeSuite];
      titleEl.textContent = `${s.label} — Accuracy vs. Token Cost`;
      subEl.textContent = s.sublabel;
      scopeEl.innerHTML = `<strong>Scope &amp; Verification Note:</strong> ${s.scopeNote}`;

      const W = 960, H = 390;
      const pad = { l: 64, r: 44, t: 28, b: 54 };
      const cw = W - pad.l - pad.r;
      const ch = H - pad.t - pad.b;

      const xPos = (v) => pad.l + ((v - s.xMin) / (s.xMax - s.xMin)) * cw;
      const yPos = (v) => pad.t + (1 - (v - s.yMin) / (s.yMax - s.yMin)) * ch;

      let out = `
        <defs>
          <marker id="arrow-teal" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0,1 L9,5 L0,9 z" fill="#388f80" />
          </marker>
        </defs>`;

      // "Better" corner subtle highlight (top-left = higher accuracy, fewer tokens)
      out += `<rect x="${pad.l}" y="${pad.t}" width="${cw * 0.24}" height="${ch * 0.34}" fill="rgba(56,143,128,0.05)" rx="10" />`;
      out += `<text x="${pad.l + 10}" y="${pad.t + 16}" font-size="10.5" font-family="JetBrains Mono,monospace" font-weight="600" fill="#388f80" opacity="0.85">↖ Better (Acc ↑, Tok ↓)</text>`;

      // Grid lines Y
      const ySteps = 5;
      for (let i = 0; i <= ySteps; i++) {
        const val = s.yMin + (i / ySteps) * (s.yMax - s.yMin);
        const y = yPos(val);
        out += `<line x1="${pad.l}" y1="${y}" x2="${W - pad.r}" y2="${y}" stroke="#e7ecef" stroke-width="1" />`;
        out += `<text x="${pad.l - 10}" y="${y + 4}" text-anchor="end" font-size="11.5" font-family="JetBrains Mono,monospace" fill="#7a878c">${val.toFixed(1)}%</text>`;
      }

      // Grid lines X
      const xSteps = 5;
      for (let i = 0; i <= xSteps; i++) {
        const val = s.xMin + (i / xSteps) * (s.xMax - s.xMin);
        const x = xPos(val);
        out += `<line x1="${x}" y1="${pad.t}" x2="${x}" y2="${H - pad.b}" stroke="#eff2f5" stroke-width="1" />`;
        const lbl = val >= 1000 ? `${(val / 1000).toFixed(1)}k` : `${Math.round(val)}`;
        out += `<text x="${x}" y="${H - pad.b + 20}" text-anchor="middle" font-size="11.5" font-family="JetBrains Mono,monospace" fill="#7a878c">${lbl}</text>`;
      }

      // Axis labels
      out += `<text x="${pad.l + cw / 2}" y="${H - 10}" text-anchor="middle" font-size="12.5" font-weight="700" fill="#44555d">${s.xLabel}</text>`;
      out += `<text x="18" y="${pad.t + ch / 2}" text-anchor="middle" font-size="12.5" font-weight="700" fill="#44555d" transform="rotate(-90 18 ${pad.t + ch / 2})">${s.columns[3]} Accuracy (%)</text>`;

      // Improvement arrow from primary baseline to RELAY
      const baseRow = s.rows.find((r) => r.method === s.baselineName);
      const oursRow = s.rows.find((r) => r.method === s.oursName);
      if (baseRow && oursRow) {
        const bx = xPos(baseRow.tok), by = yPos(baseRow.acc);
        const ox = xPos(oursRow.tok), oy = yPos(oursRow.acc);
        const dx = ox - bx, dy = oy - by;
        const len = Math.hypot(dx, dy) || 1;
        const sx = bx + (dx / len) * 12;
        const sy = by + (dy / len) * 12;
        const ex = ox - (dx / len) * 16;
        const ey = oy - (dy / len) * 16;
        out += `<line x1="${sx.toFixed(1)}" y1="${sy.toFixed(1)}" x2="${ex.toFixed(1)}" y2="${ey.toFixed(1)}" stroke="#388f80" stroke-width="2" stroke-dasharray="6 4" marker-end="url(#arrow-teal)" opacity="0.85" />`;
      }

      // Points & clean non-overlapping labels (with custom callout for RELAY)
      const labelHints = {
        "RELAY (Ours, w/ TRPS)": { dx: -18, dy: -22, anchor: "end", pill: true },
        "RELAY (Dev-Calibrated)": { dx: 16, dy: -20, anchor: "start", pill: true },
        "Reset + Perceiver Crops (RELAY)": { dx: 16, dy: -16, anchor: "start", pill: true },
        "RELAY (Stage 1 Alone)": { dx: 16, dy: -16, anchor: "start", pill: true },
        "Stage 1 Early Stop Only": { dx: 12, dy: -2, anchor: "start" },
        "CoT + Guard (Solver Ref.)": { dx: 10, dy: -18, anchor: "start" },
        "RELAY (Heuristic 1024, w/o TRPS)": { dx: 12, dy: 5, anchor: "start" },
        "LatentMAS (4-Agent, +Cap Readout)": { dx: 12, dy: 14, anchor: "start" },
        "Single VLM (Default)": { dx: -16, dy: 4, anchor: "end" },
        "Cut @512 w/o Verifier": { dx: 12, dy: 4, anchor: "start" },
        "After-Finish Trigger (Conf. Proxy)": { dx: 12, dy: -6, anchor: "start" },
        "LatentMAS (2-Agent, P–J)": { dx: 12, dy: 4, anchor: "start" },
        "LatentMAS (4-Agent)": { dx: 12, dy: 5, anchor: "start" },
        "TextMAS (4-Agent)": { dx: 12, dy: 4, anchor: "start" },
        "TextMAS (4-Agent, +Cap Readout)": { dx: -12, dy: -12, anchor: "end" },
        "Self-Consistency (SC@3)": { dx: -12, dy: 4, anchor: "end" },
        "No Reset + Perceiver Crops": { dx: 12, dy: 4, anchor: "start" },
        "Reset + Random Crops": { dx: 12, dy: 4, anchor: "start" },
        "Single CoT + Guard (Default View)": { dx: -12, dy: 16, anchor: "end" },
        "LatentMAS (2-Agent P–J)": { dx: -12, dy: -12, anchor: "end" },
        "Single LLM (Default)": { dx: 12, dy: 12, anchor: "start" },
        "Single LLM + Guard": { dx: 12, dy: -8, anchor: "start" }
      };

      const placedBoxes = [];
      s.rows.forEach((row, idx) => {
        const x = xPos(row.tok);
        const y = yPos(row.acc);
        const col = groupColors[row.group] || "#6d838c";
        const isOurs = row.group === "ours";
        const r = isOurs ? 9.5 : row.group === "baseline" ? 7.5 : 6;

        out += `<g class="pareto-pt" data-ridx="${idx}" style="cursor:pointer" tabindex="0">`;
        if (isOurs) {
          out += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="16" fill="rgba(56,143,128,0.16)" />`;
        }
        out += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="${col}" stroke="#ffffff" stroke-width="2" />`;

        const shortName = row.method
          .replace(" (Ours, w/ TRPS)", " (Ours)")
          .replace(" (Heuristic 1024, w/o TRPS)", " (Heuristic)")
          .replace(" (4-Agent, +Cap Readout)", " +Cap")
          .replace(" (Conf. Proxy)", " (Proxy)")
          .replace(" (Solver Ref.)", "")
          .replace(" (Default View)", "")
          .replace(" (2-Agent P–J)", " (P–J)")
          .replace(" (2-Agent, P–J)", " (P–J)");

        const hint = labelHints[row.method] || {
          dx: x > W - 220 ? -12 : 12,
          dy: isOurs ? -16 : 4,
          anchor: x > W - 220 ? "end" : "start"
        };

        let lx = x + hint.dx;
        let ly = y + hint.dy;
        const anchor = hint.anchor;
        const estW = shortName.length * 6.4 + 12;
        const boxX = anchor === "end" ? lx - estW : lx;

        // Clamp horizontally inside plot
        if (boxX < pad.l + 4) lx = pad.l + 4 + (anchor === "end" ? estW : 0);
        if (boxX + estW > W - pad.r) lx = W - pad.r - (anchor === "end" ? 0 : estW);

        // Collision avoidance against previously placed label boxes
        for (let iter = 0; iter < 5; iter++) {
          const bx0 = anchor === "end" ? lx - estW : lx;
          const bx1 = bx0 + estW;
          let bumped = false;
          for (const pb of placedBoxes) {
            const xOverlap = bx0 < pb.x1 + 4 && bx1 > pb.x0 - 4;
            const yOverlap = Math.abs(ly - pb.y) < 15;
            if (xOverlap && yOverlap) {
              ly += ly <= pb.y ? -15 : 15;
              bumped = true;
            }
          }
          if (!bumped) break;
        }
        ly = Math.max(pad.t + 16, Math.min(H - pad.b - 8, ly));
        const finalX0 = anchor === "end" ? lx - estW : lx;
        placedBoxes.push({ x0: finalX0, x1: finalX0 + estW, y: ly });

        if (hint.pill) {
          const pw = shortName.length * 7.2 + 18;
          const px = anchor === "end" ? lx - pw + 4 : lx - 6;
          out += `<line x1="${x.toFixed(1)}" y1="${y.toFixed(1)}" x2="${(anchor === "end" ? px + pw : px).toFixed(1)}" y2="${(ly - 4).toFixed(1)}" stroke="#388f80" stroke-width="1.3" opacity="0.7" />`;
          out += `<rect x="${px.toFixed(1)}" y="${(ly - 15).toFixed(1)}" width="${pw.toFixed(1)}" height="21" rx="6" fill="#e8f6f0" stroke="#388f80" stroke-width="1.2" />`;
          out += `<text x="${(px + pw / 2).toFixed(1)}" y="${(ly - 1).toFixed(1)}" text-anchor="middle" font-size="11.5" font-weight="800" fill="#114b42">${shortName}</text>`;
        } else {
          out += `<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="${anchor}" font-size="10.8" font-weight="600" fill="#2e414a">${shortName}</text>`;
        }
        out += `</g>`;
      });

      svgEl.innerHTML = out;

      $$(".pareto-pt", svgEl).forEach((g) => {
        const idx = Number(g.dataset.ridx);
        const row = s.rows[idx];
        g.addEventListener("mousemove", (e) => showTooltip(row, e.clientX, e.clientY));
        g.addEventListener("mouseenter", (e) => {
          hoveredMethod = row.method;
          showTooltip(row, e.clientX, e.clientY);
          highlightTableRow(row.method);
        });
        g.addEventListener("mouseleave", () => {
          hoveredMethod = null;
          hideTooltip();
          highlightTableRow(null);
        });
        g.addEventListener("focus", () => {
          const rect = g.getBoundingClientRect();
          showTooltip(row, rect.left + 10, rect.top);
          highlightTableRow(row.method);
        });
        g.addEventListener("blur", () => {
          hideTooltip();
          highlightTableRow(null);
        });
      });
    }

    function highlightTableRow(methodName) {
      $$("tr", tbodyEl).forEach((tr) => {
        const match = methodName && tr.dataset.method === methodName;
        tr.style.outline = match ? "2px solid #388f80" : "";
        tr.style.outlineOffset = match ? "-2px" : "";
      });
    }

    function renderTable() {
      const s = DATA.benchmarks[activeSuite];
      const cols = s.columns;

      const headers = [
        { key: "method", label: "Method", sortable: false },
        { key: "agents", label: "Agents", sortable: false },
        { key: "c1", label: `${cols[0]} (%)`, sortable: true },
        { key: "c2", label: `${cols[1]} (%)`, sortable: true },
        { key: "c3", label: `${cols[2]} (%)`, sortable: true },
        { key: "acc", label: `${cols[3]} (%)`, sortable: true },
        { key: "tok", label: activeSuite === "highres" ? "Proc. Tok" : "Avg. Tokens", sortable: true },
        { key: "ratio", label: "Cost vs. MAS Base", sortable: false }
      ];

      theadEl.innerHTML = `<tr>${headers
        .map((h) => {
          const isActive = sortKey === h.key;
          const ind = isActive ? (sortDir === "desc" ? "▼" : "▲") : "⇅";
          return `<th class="${h.sortable ? "sortable" : ""} ${isActive ? "sort-active" : ""}" data-sort="${h.key}">${h.label}${h.sortable ? `<span class="sort-ind">${ind}</span>` : ""}</th>`;
        })
        .join("")}</tr>`;

      $$("th.sortable", theadEl).forEach((th) => {
        th.addEventListener("click", () => {
          const k = th.dataset.sort;
          if (sortKey === k) {
            sortDir = sortDir === "desc" ? "asc" : "desc";
          } else {
            sortKey = k;
            sortDir = k === "tok" ? "asc" : "desc";
          }
          renderTable();
        });
      });

      const rows = [...s.rows];
      if (sortKey !== "default") {
        rows.sort((a, b) => {
          const va = a[sortKey] == null ? -1e9 : a[sortKey];
          const vb = b[sortKey] == null ? -1e9 : b[sortKey];
          return sortDir === "desc" ? vb - va : va - vb;
        });
      }

      const maxAcc = Math.max(...s.rows.map((r) => r.acc));
      const minTok = Math.min(...s.rows.map((r) => r.tok));

      tbodyEl.innerHTML = rows
        .map((r) => {
          const isOurs = r.group === "ours";
          const pillCls = r.ratio.includes("−") || r.ratio.startsWith("0.39") || r.ratio.startsWith("0.38")
            ? "pill-good"
            : r.ratio.includes("+") || r.ratio.startsWith("1.08")
            ? "pill-warn"
            : "pill-neutral";

          return `
          <tr class="${isOurs ? "row-ours" : ""}" data-method="${r.method}">
            <td>
              ${r.method}
              <span class="lb-method-note">${r.note}</span>
            </td>
            <td class="lb-num">${r.agents}</td>
            <td class="lb-num">${r.c1 != null ? r.c1.toFixed(1) : "—"}</td>
            <td class="lb-num">${r.c2 != null ? r.c2.toFixed(1) : "—"}</td>
            <td class="lb-num">${r.c3 != null ? r.c3.toFixed(1) : "—"}</td>
            <td class="lb-num ${r.acc === maxAcc ? "best" : ""}">${r.acc.toFixed(1)}</td>
            <td class="lb-num ${r.tok === minTok ? "best" : ""}">${r.tok.toLocaleString()}</td>
            <td><span class="lb-pill ${pillCls}">${r.ratio}</span></td>
          </tr>`;
        })
        .join("");

      if (hoveredMethod) highlightTableRow(hoveredMethod);
    }

    function renderSuite() {
      renderPareto();
      renderTable();
    }

    renderTabs();
    renderSuite();
  }

  // --------------------------------------------------------------------------
  // 7. B200 Latency, Execution Paths & Ablation Study
  // --------------------------------------------------------------------------
  function initEfficiency() {
    // 7a. B200 Latency
    const bbPills = $("#lat-backbone-pills");
    const dsPills = $("#lat-ds-pills");
    const latBars = $("#lat-bars");
    const latNote = $("#lat-note");

    if (bbPills && dsPills && latBars) {
      let bb = "8B";
      let ds = "All";

      function renderLatency() {
        const block = DATA.latencyB200[bb];
        const rows = block.datasets[ds];
        const maxSec = Math.max(...rows.map((r) => r.sec));

        latBars.innerHTML = rows
          .map((r) => {
            const pct = (r.sec / maxSec) * 100;
            return `
            <div class="lat-row ${r.isOurs ? "is-ours" : ""}">
              <div class="lat-row-top">
                <strong>${r.method}</strong>
                <span><b>${r.sec.toFixed(2)} s/q</b> · ${r.tok.toLocaleString()} tok · ${r.speedup}</span>
              </div>
              <div class="lat-track">
                <div class="lat-fill" style="width:${pct.toFixed(1)}%"></div>
              </div>
            </div>`;
          })
          .join("");
        latNote.textContent = block.note;
      }

      $$("button", bbPills).forEach((b) => {
        b.addEventListener("click", () => {
          bb = b.dataset.bb;
          $$("button", bbPills).forEach((x) => x.classList.toggle("active", x === b));
          renderLatency();
        });
      });
      $$("button", dsPills).forEach((b) => {
        b.addEventListener("click", () => {
          ds = b.dataset.ds;
          $$("button", dsPills).forEach((x) => x.classList.toggle("active", x === b));
          renderLatency();
        });
      });
      renderLatency();
    }

    // 7b. Execution Path Breakdown
    const routeList = $("#route-list");
    const routeDetail = $("#route-detail");
    if (routeList && routeDetail) {
      let activeRouteIdx = 3; // Qwen3-VL-8B (All)

      function renderRoutes() {
        routeList.innerHTML = DATA.routingPaths
          .map((rp, i) => {
            const s2Tot = (rp.qc + rp.rs).toFixed(1);
            return `
            <div class="route-item ${i === activeRouteIdx ? "active" : ""}" data-ridx="${i}" role="button" tabindex="0">
              <div class="route-item-head">
                <span>${rp.label}</span>
                <small>Stage 2: ${s2Tot}%</small>
              </div>
              <div class="route-bar">
                ${rp.s1 > 0 ? `<div class="route-seg rs-s1" style="width:${rp.s1}%">${rp.s1 >= 12 ? rp.s1.toFixed(0) + "%" : ""}</div>` : ""}
                ${rp.nat > 0 ? `<div class="route-seg rs-nat" style="width:${rp.nat}%">${rp.nat >= 14 ? rp.nat.toFixed(0) + "%" : ""}</div>` : ""}
                ${rp.qc > 0 ? `<div class="route-seg rs-qc" style="width:${rp.qc}%">${rp.qc >= 7.5 ? rp.qc.toFixed(0) + "%" : ""}</div>` : ""}
                ${rp.rs > 0 ? `<div class="route-seg rs-rs" style="width:${rp.rs}%">${rp.rs >= 9 ? rp.rs.toFixed(0) + "%" : ""}</div>` : ""}
              </div>
            </div>`;
          })
          .join("");

        const active = DATA.routingPaths[activeRouteIdx];
        routeDetail.innerHTML = `<strong>${active.label}</strong>${active.detail}`;

        $$(".route-item", routeList).forEach((el) => {
          const select = () => {
            activeRouteIdx = Number(el.dataset.ridx);
            renderRoutes();
          };
          el.addEventListener("click", select);
          el.addEventListener("keydown", (e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              select();
            }
          });
        });
      }
      renderRoutes();
    }

    // 7c. Filterable Ablation Study
    const ablPills = $("#abl-filter-pills");
    const ablList = $("#abl-list");
    if (ablPills && ablList) {
      let grp = "all";

      function renderAblations() {
        const items = DATA.ablations.filter((a) => grp === "all" || a.group === "base" || a.group === grp);
        const maxRatio = 1.82;
        ablList.innerHTML = items
          .map((a) => {
            const isBase = a.group === "base";
            const dCls = a.delta.startsWith("−") ? "neg" : a.delta.startsWith("+") ? "pos" : "";
            const w = Math.min(100, (a.ratio / maxRatio) * 100);
            return `
            <div class="abl-row ${isBase ? "is-base" : ""}">
              <div class="abl-name">
                <strong>${a.name}</strong>
                <small>${a.note}</small>
              </div>
              <div class="abl-val">${a.acc.toFixed(1)}%</div>
              <div class="abl-delta ${dCls}">${a.delta}</div>
              <div class="abl-bar-track">
                <div class="abl-bar-fill ${a.ratio > 1.2 ? "high" : ""}" style="width:${w.toFixed(1)}%"></div>
              </div>
              <div class="abl-val abl-ratio-cell">${a.ratio.toFixed(2)}×</div>
            </div>`;
          })
          .join("");
      }

      $$("button", ablPills).forEach((b) => {
        b.addEventListener("click", () => {
          grp = b.dataset.grp;
          $$("button", ablPills).forEach((x) => x.classList.toggle("active", x === b));
          renderAblations();
        });
      });
      renderAblations();
    }
  }

  // --------------------------------------------------------------------------
  // 8. Copyable BibTeX Citation
  // --------------------------------------------------------------------------
  function initCodeAndCitation() {
    const bibEl = $("#bib-content");
    const copyBibBtn = $("#copy-bib");

    if (bibEl) bibEl.textContent = DATA.bibtex;

    if (copyBibBtn) {
      copyBibBtn.addEventListener("click", () => {
        copyText(DATA.bibtex, "BibTeX copied to clipboard");
      });
    }
  }

  // --------------------------------------------------------------------------
  // Boot
  // --------------------------------------------------------------------------
  document.addEventListener("DOMContentLoaded", () => {
    initHeaderAndReveal();
    initHeroCanvas();
    initSimulator();
    initCases();
    initMethodAndSensitivity();
    initBenchmarks();
    initEfficiency();
    initCodeAndCitation();
  });
})();
