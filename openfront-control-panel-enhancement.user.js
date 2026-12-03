// ==UserScript==
// @name         OpenFront.io - Control Panel Enhancement
// @namespace    https://github.com/antigrid/openfront-control-panel-enhancement
// @version      0.1.0
// @description  Displays current and remaining troop percentages in the control panel and marks the troop growth sweet spot on the troop bar
// @author       antigrid (Discord: webdev.js)
// @match        https://*.openfront.io/*
// @match        https://*.openfront.dev/*
// @icon         https://cdnjs.cloudflare.com/ajax/libs/twemoji/16.0.1/svg/1f39b.svg
// @grant        none
// @license      MIT
// @homepageURL  https://github.com/antigrid/openfront-control-panel-enhancement
// @supportURL   https://github.com/antigrid/openfront-control-panel-enhancement/issues
// @updateURL    https://raw.githubusercontent.com/antigrid/openfront-control-panel-enhancement/main/openfront-control-panel-enhancement.user.js
// @downloadURL  https://raw.githubusercontent.com/antigrid/openfront-control-panel-enhancement/main/openfront-control-panel-enhancement.user.js
// ==/UserScript==

(function () {
  "use strict";

  const installKey = "__ofioControlPanelEnhancement";
  if (window[installKey]) return;

  const current = document.createElement("span");

  function currentHint() {
    return "";
  }

  // ── Control panel badges ────────────────────────────────────────────────
  // Tests require this block to match verbatim in op-troops.user.js and
  // openfront-control-panel-enhancement.user.js. Each supplies current and currentHint().
  // The first script to load owns the badges until destroy() releases them.
  const badgeOwner = Symbol.for("ofio.panelBadges");
  const badgeClaim = {};
  const badgeStyle = document.createElement("style");
  badgeStyle.textContent = `
    .ofio-intel-badge { font:bold 11px/1.25 system-ui,sans-serif; background:#172033;
      padding:1px 3px; border-radius:3px; white-space:nowrap; align-self:center; }
    .ofio-intel-current { margin-inline-end:3px; }
    button.ofio-intel-badge { cursor:pointer; pointer-events:auto; }
    .ofio-intel-zones { position:absolute; inset-inline:0; bottom:0; height:4px;
      pointer-events:none; }
    .ofio-intel-peak { position:absolute; left:42%; top:100%; margin-top:1px; translate:-50% 0;
      font:8px/1 system-ui,sans-serif; color:#22d3ee; text-shadow:0 0 2px #000;
      pointer-events:none; }
    /* v0.36 desktop layout */
    control-panel [class~="lg:block"] .ofio-intel-current {
      margin-inline:6px auto; padding:0; background:none; font-family:inherit;
      font-size:16px; line-height:1; font-variant-numeric:tabular-nums;
      text-shadow:0 1px 1px rgb(0 0 0 / 0.8), 0 0 3px rgb(0 0 0 / 0.6); }
    control-panel [class~="lg:block"] input[type="range"] ~ .ofio-intel-badge {
      box-sizing:border-box; display:flex; align-items:center; justify-content:center;
      flex-shrink:0; min-width:4.5rem; padding:0.125rem 0.25rem; background:none;
      border:1px solid #4b5563; border-radius:0.375rem;
      font-family:inherit; font-size:0.875rem; line-height:1.25rem;
      font-variant-numeric:tabular-nums; }
    /* Shorten the slider to fit the badge without shifting the troop bar. */
    @media (min-width: 64rem) {
      :has(> [data-troops]) > .ofio-intel-current {
        position:absolute; inset-inline-start:6px; top:50%; translate:0 -50%;
        margin:0; padding:0; background:none; font-family:inherit;
        font-size:14px; line-height:1; font-variant-numeric:tabular-nums;
        text-box:trim-both cap alphabetic; text-shadow:0 1px 1px rgb(0 0 0 / 1); }
      [data-control-panel] > .grid > .ofio-intel-badge {
        grid-column:3; grid-row:2; justify-self:stretch; box-sizing:border-box;
        display:flex; align-items:center; justify-content:center; height:1.25rem;
        padding:0 0.5rem; border-radius:0.25rem;
        background:color-mix(in srgb, currentColor 12%, transparent);
        font-family:inherit; font-size:13px; line-height:1;
        font-variant-numeric:tabular-nums; }
      [data-control-panel] > .grid:has(> .ofio-intel-badge) > :has(> input[type="range"]) {
        grid-column:2; }
    }
  `;
  document.head.append(badgeStyle);
  current.classList.add("ofio-intel-badge", "ofio-intel-current");

  // Both ratio controls stay in the DOM even when CSS hides one.
  const remaining = ["[data-attack-ratio-label]", "[data-ratio-popup-button] > span"].map(
    (selector) => {
      const badge = document.createElement("span");
      badge.className = "ofio-intel-badge";
      return { selector, badge };
    },
  );

  // OpenFront stores counts in tenths and truncates them in Format.renderTroops().
  function renderTroops(troops) {
    const num = troops / 10;
    for (const [scale, suffix] of [
      [1e9, "B"],
      [1e6, "M"],
      [1e3, "K"],
    ]) {
      if (num < scale) continue;
      if (scale === 1e3 && num >= 1e5) return Math.floor(num / scale) + suffix;
      const decimals = num >= 10 * scale ? 1 : 2;
      const precision = 10 ** decimals;
      return (Math.floor(num / (scale / precision)) / precision).toFixed(decimals) + suffix;
    }
    return Math.floor(num).toString();
  }

  function percentageColor(percent) {
    if (percent < 9 || percent > 82) return "#f87171";
    if (percent < 18 || percent > 70) return "#fb923c";
    if (percent < 23 || percent > 64) return "#eab308";
    if (percent < 31 || percent > 54) return "#22c55e";
    return "#22d3ee";
  }

  // Rounding makes the badge change color half a percentage point below each threshold.
  const zoneEdges = [];
  for (let p = 1; p <= 100; p++) {
    if (percentageColor(p) !== percentageColor(p - 1)) zoneEdges.push(p - 0.5);
  }
  const zones = [0, ...zoneEdges].map(
    (from, i) => `${percentageColor(Math.ceil(from))} ${from}% ${zoneEdges[i] ?? 100}%`,
  );
  const ticks = zoneEdges.map(
    (edge) =>
      `transparent calc(${edge}% - 0.5px), #f1f5f9d9 calc(${edge}% - 0.5px) calc(${edge}% + 0.5px), transparent calc(${edge}% + 0.5px)`,
  );
  const band = document.createElement("div");
  band.className = "ofio-intel-zones";
  band.setAttribute(
    "style",
    `background: linear-gradient(to right, ${ticks.join(", ")}), linear-gradient(to right, ${zones.join(", ")}) bottom / 100% 2px no-repeat`,
  );
  // The growth term troops^0.73 × (1 − troops/max) peaks at 0.73/1.73 ≈ 42%.
  // The base gain shifts the actual peak lower.
  const peak = document.createElement("span");
  peak.className = "ofio-intel-peak";
  peak.textContent = "★";
  peak.setAttribute("aria-hidden", "true");
  let positioned = null;

  function removeBand() {
    band.remove();
    peak.remove();
    positioned?.style.removeProperty("position");
    positioned = null;
  }

  function placeBand(track, host) {
    if (!track || !host) {
      removeBand();
      return;
    }
    if (band.parentElement !== track) track.append(band);
    if (peak.parentElement === host) return;
    positioned?.style.removeProperty("position");
    positioned = getComputedStyle(host).position === "static" ? host : null;
    positioned?.style.setProperty("position", "relative");
    host.append(peak);
  }

  const troopFill = '[class~="bg-malibu-blue"][class~="origin-left"]';

  function setText(node, value) {
    if (node.textContent !== value) node.textContent = value;
  }

  function removeBadges() {
    removeBand();
    current.remove();
    for (const { badge } of remaining) badge.remove();
  }

  // v0.36 lacks the troop and ratio data attributes. Both layouts stay in the
  // DOM, so the lg breakpoint determines which one to use.
  function releasedAnchors(panel) {
    const desktop = panel.querySelector('[class~="lg:block"]');
    const portrait = panel.querySelector('[class~="lg:hidden"]');
    if (!desktop || !portrait) return { count: null, ratios: [] };
    // The track's parent clips overflow, so the star needs an outer host.
    const bar = (layout) => {
      const track = layout.querySelector(troopFill)?.parentElement ?? null;
      return { track, barHost: track?.parentElement?.parentElement ?? null };
    };
    if (window.matchMedia?.("(min-width: 64rem)").matches === false) {
      return {
        count: portrait.querySelector('[class~="justify-between"] > span'),
        ratios: [null, portrait.querySelector('[class~="flex-col"] > [class~="items-center"]')],
        ...bar(portrait),
      };
    }
    const slash = [...desktop.querySelectorAll('[translate="no"] > span')].find(
      (span) => span.textContent.trim() === "/",
    );
    return {
      count: slash?.previousElementSibling ?? null,
      ratios: [desktop.querySelector('input[type="range"]')?.parentElement ?? null, null],
      ...bar(desktop),
    };
  }

  function panelTarget() {
    const replay = document.querySelector("replay-viewer");
    if (replay) {
      if (replay.status !== "ready" || !replay.adapter) return null;
      const count = replay.querySelector("player-stats")?.parentElement;
      return { replay, game: replay.adapter, count, ratios: [] };
    }
    const panel = document.querySelector("control-panel");
    if (!panel?.game) return null;
    const troops = panel.querySelector("[data-troops]");
    if (!troops) return { panel, game: panel.game, ...releasedAnchors(panel) };
    const wide = window.matchMedia?.("(min-width: 64rem)").matches === true;
    // Keep the desktop badge's text shadow outside the count's drop-shadow filter.
    const count = wide ? troops.parentElement : troops;
    const ratios = remaining.map(({ selector }) => panel.querySelector(selector));
    // The desktop ratio column is too narrow for the badge.
    const label = ratios[0];
    if (label && wide && getComputedStyle(label).display !== "none") {
      ratios[0] = label.parentElement;
    }
    const barHost = panel.querySelector("[data-troop-bar]");
    const track = barHost?.querySelector(troopFill)?.parentElement ?? null;
    return { panel, game: panel.game, count, ratios, track, barHost };
  }

  // Lit's hostUpdated keeps the badges in sync with slider and hotkey changes.
  const panelWatch = { panel: null, controller: { hostUpdated: () => refreshPanel() } };

  function watchPanel(panel) {
    if (panelWatch.panel === panel) return;
    panelWatch.panel?.removeController?.(panelWatch.controller);
    panelWatch.panel = null;
    if (typeof panel?.addController !== "function") return;
    panel.addController(panelWatch.controller);
    panelWatch.panel = panel;
  }

  function refreshPanel() {
    window[badgeOwner] ??= badgeClaim;
    const target = window[badgeOwner] === badgeClaim ? panelTarget() : null;
    watchPanel(target?.panel ?? null);
    const player = target?.game.myPlayer();
    const troops = player?.troops();
    const max = player?.isAlive() ? target.game.config().maxTroops(player) : 0;
    if (
      !target?.count ||
      !Number.isFinite(troops) ||
      troops < 0 ||
      !Number.isFinite(max) ||
      max <= 0
    ) {
      removeBadges();
      return;
    }
    const { game, panel, replay, count, ratios, track, barHost } = target;

    placeBand(track, barHost);
    if (current.parentElement !== count) count.prepend(current);
    const pct = (troops / max) * 100;
    const shown = Math.round(pct);
    setText(current, `${shown}%`);
    current.style.color = percentageColor(shown);
    current.title = `Current troops: ${renderTroops(troops)} / ${renderTroops(max)} (${pct.toFixed(1)}%)${currentHint()}`;

    const ratio = panel?.uiState?.attackRatio;
    const interactive =
      !replay && !game.config().isReplay() && Number.isFinite(ratio) && ratio >= 0 && ratio <= 1;
    for (const [i, { badge }] of remaining.entries()) {
      const anchor = interactive && ratios[i];
      if (!anchor) {
        badge.remove();
        continue;
      }
      if (badge.parentElement !== anchor) anchor.append(badge);
      const reserve = troops - Math.floor(troops * ratio);
      const reservePct = (reserve / max) * 100;
      const reserveShown = Math.round(reservePct);
      setText(badge, `→ ${reserveShown}%`);
      badge.style.color = reserveShown > 55 ? "#22c55e" : percentageColor(reserveShown);
      badge.title = `Remaining after one attack (${(ratio * 100).toFixed(0)}% sent): ${renderTroops(reserve)} (${reservePct.toFixed(1)}% of capacity)`;
    }
  }

  // Games reuse the panel, and replay updates bypass its render cycle.
  const panelTimer = setInterval(() => document.hidden || refreshPanel(), 200);

  function stopPanelBadges() {
    clearInterval(panelTimer);
    watchPanel(null);
    removeBadges();
    badgeStyle.remove();
    if (window[badgeOwner] === badgeClaim) delete window[badgeOwner];
  }

  refreshPanel();
  // ── End of control panel badges ─────────────────────────────────────────

  const installed = {
    destroy() {
      if (window[installKey] !== installed) return;
      window.removeEventListener("pagehide", onPageHide);
      stopPanelBadges();
      delete window[installKey];
      if (window.openfront?.controlPanelEnhancement === installed) {
        delete window.openfront.controlPanelEnhancement;
      }
    },
  };
  function onPageHide(event) {
    if (!event.persisted) installed.destroy();
  }
  window[installKey] = installed;
  window.openfront ??= {};
  window.openfront.controlPanelEnhancement = installed;
  window.addEventListener("pagehide", onPageHide);
})();
