import { createHash } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const root = fileURLToPath(new URL('..', import.meta.url));
const desktopOutput = path.join(root, 'src/assets/demo-desktop.webp');
const mobileOutput = path.join(root, 'src/assets/demo-mobile.webp');

const COMMON_STYLE = `
  * { box-sizing: border-box; margin: 0; padding: 0; }
  :root {
    --bg: #f6f7fb;
    --surface: #ffffff;
    --surface-soft: #f1f4fa;
    --border: #e4e8f2;
    --ink: #111827;
    --muted: #64748b;
    --accent: #2563eb;
    --accent-soft: #dbeafe;
    --teal: #0d9488;
    --teal-soft: #ccfbf1;
    --amber: #d97706;
    --amber-soft: #fef3c7;
    --violet: #6366f1;
    --violet-soft: #e0e7ff;
  }
  html, body {
    width: 100%;
    height: 100%;
    overflow: hidden;
    background: var(--bg);
    color: var(--ink);
    font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "Inter", "Segoe UI", system-ui, sans-serif;
    -webkit-font-smoothing: antialiased;
    text-rendering: geometricPrecision;
  }
  .mono {
    font-family: ui-monospace, "SF Mono", "JetBrains Mono", Menlo, Consolas, monospace;
    font-variant-numeric: tabular-nums;
  }
  .pill {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 3px 9px;
    border-radius: 999px;
    font-size: 11px;
    font-weight: 600;
    letter-spacing: -0.01em;
  }
  .pill-green { background: var(--teal-soft); color: #0f766e; }
  .pill-blue { background: var(--accent-soft); color: #1d4ed8; }
  .pill-amber { background: var(--amber-soft); color: #b45309; }
  .pill-violet { background: var(--violet-soft); color: #4338ca; }
  .dot {
    width: 6px;
    height: 6px;
    border-radius: 999px;
    background: currentColor;
  }
`;

const DESKTOP_HTML = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<style>
  ${COMMON_STYLE}
  .shell {
    display: grid;
    grid-template-columns: 204px 1fr;
    width: 1024px;
    height: 584px;
    background: var(--bg);
  }
  .sidebar {
    background: #fcfdff;
    border-right: 1px solid var(--border);
    padding: 18px 14px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }
  .brand {
    display: flex;
    align-items: center;
    gap: 9px;
    padding: 4px 6px 16px;
  }
  .brand-mark {
    width: 28px;
    height: 28px;
    border-radius: 8px;
    background: linear-gradient(135deg, #2563eb 0%, #6366f1 100%);
    display: grid;
    place-items: center;
    box-shadow: 0 4px 10px rgba(37, 99, 235, 0.25);
  }
  .brand-name { font-size: 14px; font-weight: 700; letter-spacing: -0.02em; }
  .brand-sub { font-size: 10px; color: var(--muted); }
  .nav-group { display: flex; flex-direction: column; gap: 3px; }
  .nav-label {
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: #94a3b8;
    padding: 10px 8px 4px;
  }
  .nav-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 7px 9px;
    border-radius: 8px;
    font-size: 12.5px;
    font-weight: 500;
    color: #475569;
  }
  .nav-item.active {
    background: #eff4ff;
    color: #1d4ed8;
    font-weight: 600;
  }
  .nav-left { display: flex; align-items: center; gap: 8px; }
  .nav-badge {
    font-size: 10px;
    font-weight: 700;
    padding: 1px 6px;
    border-radius: 999px;
    background: #e2e8f0;
    color: #334155;
  }
  .nav-item.active .nav-badge { background: #dbeafe; color: #1d4ed8; }
  .storage-card {
    background: linear-gradient(145deg, #0f172a 0%, #1e293b 100%);
    color: #f8fafc;
    border-radius: 12px;
    padding: 12px;
  }
  .storage-title { font-size: 11.5px; font-weight: 600; margin-bottom: 4px; }
  .storage-sub { font-size: 10.5px; color: #94a3b8; line-height: 1.4; margin-bottom: 10px; }
  .bar-track { height: 5px; border-radius: 99px; background: rgba(255,255,255,0.14); overflow: hidden; }
  .bar-fill { width: 72%; height: 100%; border-radius: 99px; background: linear-gradient(90deg, #38bdf8, #818cf8); }

  .main {
    padding: 18px 22px;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  .topbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  .heading h1 { font-size: 18px; font-weight: 700; letter-spacing: -0.025em; }
  .heading p { font-size: 11.5px; color: var(--muted); margin-top: 2px; }
  .actions { display: flex; align-items: center; gap: 8px; }
  .btn {
    padding: 6px 12px;
    border-radius: 8px;
    font-size: 12px;
    font-weight: 600;
    border: 1px solid var(--border);
    background: var(--surface);
    color: #334155;
  }
  .btn-primary {
    background: linear-gradient(135deg, #2563eb, #4f46e5);
    color: #fff;
    border-color: transparent;
    box-shadow: 0 4px 12px rgba(37, 99, 235, 0.24);
  }

  .kpi-row {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 12px;
  }
  .card {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 13px;
    padding: 14px 15px;
    box-shadow: 0 1px 2px rgba(15, 23, 42, 0.03);
  }
  .kpi-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; }
  .kpi-title { font-size: 11.5px; font-weight: 600; color: var(--muted); }
  .kpi-val { font-size: 22px; font-weight: 700; letter-spacing: -0.03em; line-height: 1.1; }
  .kpi-foot { display: flex; align-items: flex-end; justify-content: space-between; margin-top: 4px; }
  .kpi-sub { font-size: 10.5px; color: var(--muted); }

  .content-grid {
    display: grid;
    grid-template-columns: 1.48fr 1fr;
    gap: 12px;
    flex: 1;
    min-height: 0;
  }
  .chart-card {
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }
  .section-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 10px;
  }
  .section-title { font-size: 13px; font-weight: 700; letter-spacing: -0.015em; }
  .section-sub { font-size: 11px; color: var(--muted); margin-top: 1px; }
  .legend { display: flex; gap: 12px; font-size: 11px; color: var(--muted); }
  .legend span { display: inline-flex; align-items: center; gap: 5px; }
  .swatch { width: 8px; height: 8px; border-radius: 3px; display: inline-block; }

  .right-col { display: flex; flex-direction: column; gap: 12px; }
  .release-list { display: flex; flex-direction: column; gap: 8px; }
  .release-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 8px 10px;
    border-radius: 10px;
    background: var(--surface-soft);
  }
  .release-name { font-size: 12px; font-weight: 600; color: var(--ink); }
  .release-meta { font-size: 10.5px; color: var(--muted); margin-top: 1px; }

  .spotlight {
    background: linear-gradient(135deg, #eef2ff 0%, #ecfeff 100%);
    border: 1px solid #dbe4ff;
    border-radius: 13px;
    padding: 13px 15px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }
  .spotlight h3 { font-size: 12.5px; font-weight: 700; color: #1e3a8a; }
  .spotlight p { font-size: 11px; color: #475569; margin-top: 3px; line-height: 1.4; }
  .ring-wrap { flex-shrink: 0; position: relative; width: 54px; height: 54px; display: grid; place-items: center; }
  .ring-text { position: absolute; font-size: 11px; font-weight: 700; color: #1d4ed8; }
</style>
</head>
<body>
<div class="shell">
  <aside class="sidebar">
    <div>
      <div class="brand">
        <div class="brand-mark">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M8 1.5L9.9 6.1L14.5 8L9.9 9.9L8 14.5L6.1 9.9L1.5 8L6.1 6.1L8 1.5Z" fill="#fff"/>
          </svg>
        </div>
        <div>
          <div class="brand-name">Northstar</div>
          <div class="brand-sub">Workspace v2.4</div>
        </div>
      </div>
      <div class="nav-group">
        <div class="nav-label">Workspace</div>
        <div class="nav-item active"><span class="nav-left"><span>Overview</span></span><span class="nav-badge">Live</span></div>
        <div class="nav-item"><span class="nav-left"><span>Releases</span></span><span class="nav-badge">12</span></div>
        <div class="nav-item"><span class="nav-left"><span>Benchmarks</span></span></div>
        <div class="nav-item"><span class="nav-left"><span>Changelogs</span></span></div>
        <div class="nav-label">Operations</div>
        <div class="nav-item"><span class="nav-left"><span>Build Matrix</span></span><span class="nav-badge">6</span></div>
        <div class="nav-item"><span class="nav-left"><span>Checksums</span></span></div>
        <div class="nav-item"><span class="nav-left"><span>Preferences</span></span></div>
      </div>
    </div>
    <div class="storage-card">
      <div class="storage-title">Local Cache · 100% Offline</div>
      <div class="storage-sub">All project artifacts and exports remain on this machine.</div>
      <div class="bar-track"><div class="bar-fill"></div></div>
    </div>
  </aside>

  <main class="main">
    <header class="topbar">
      <div class="heading">
        <h1>Release Readiness Overview</h1>
        <p>Q4 Sprint 14 · Local verification pipeline &amp; frame quality metrics</p>
      </div>
      <div class="actions">
        <span class="pill pill-green"><span class="dot"></span>All Checks Passing</span>
        <span class="btn">Last 30 Days</span>
        <span class="btn btn-primary">New Snapshot</span>
      </div>
    </header>

    <section class="kpi-row">
      <div class="card">
        <div class="kpi-top">
          <span class="kpi-title">Build Pass Rate</span>
          <span class="pill pill-green">+2.4%</span>
        </div>
        <div class="kpi-val mono">99.6%</div>
        <div class="kpi-foot">
          <span class="kpi-sub">412 of 414 runs green</span>
          <svg width="78" height="24" viewBox="0 0 78 24" fill="none">
            <path d="M2 19L15 16L27 17L39 11L51 12L63 6L76 4" stroke="#0d9488" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </div>
      </div>
      <div class="card">
        <div class="kpi-top">
          <span class="kpi-title">Median Export Speed</span>
          <span class="pill pill-blue">-18%</span>
        </div>
        <div class="kpi-val mono">148 ms</div>
        <div class="kpi-foot">
          <span class="kpi-sub">WebP · AVIF · 2x PNG</span>
          <svg width="78" height="24" viewBox="0 0 78 24" fill="none">
            <path d="M2 6L16 9L28 11L40 10L53 15L65 17L76 19" stroke="#2563eb" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </div>
      </div>
      <div class="card">
        <div class="kpi-top">
          <span class="kpi-title">Assets Verified</span>
          <span class="pill pill-violet">6 targets</span>
        </div>
        <div class="kpi-val mono">1,532</div>
        <div class="kpi-foot">
          <span class="kpi-sub">0 regressions · local only</span>
          <svg width="78" height="24" viewBox="0 0 78 24" fill="none">
            <path d="M2 18L14 15L26 14L38 12L50 9L63 7L76 3" stroke="#6366f1" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </div>
      </div>
    </section>

    <section class="content-grid">
      <div class="card chart-card">
        <div class="section-head">
          <div>
            <div class="section-title">Frame Render Throughput</div>
            <div class="section-sub">Hardware-accelerated canvas frames per build cycle</div>
          </div>
          <div class="legend">
            <span><i class="swatch" style="background:#2563eb"></i>Desktop</span>
            <span><i class="swatch" style="background:#0d9488"></i>Web</span>
          </div>
        </div>
        <svg viewBox="0 0 460 286" width="100%" height="286" fill="none">
          <defs>
            <linearGradient id="areaBlue" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#2563eb" stop-opacity="0.22"/>
              <stop offset="100%" stop-color="#2563eb" stop-opacity="0.01"/>
            </linearGradient>
            <linearGradient id="areaTeal" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#0d9488" stop-opacity="0.16"/>
              <stop offset="100%" stop-color="#0d9488" stop-opacity="0.01"/>
            </linearGradient>
          </defs>
          <g stroke="#e6ebf5" stroke-width="1">
            <line x1="28" y1="24" x2="448" y2="24"/>
            <line x1="28" y1="84" x2="448" y2="84"/>
            <line x1="28" y1="144" x2="448" y2="144"/>
            <line x1="28" y1="204" x2="448" y2="204"/>
            <line x1="28" y1="260" x2="448" y2="260"/>
          </g>
          <g fill="#94a3b8" font-size="10" font-family="ui-monospace, monospace">
            <text x="4" y="28">120</text>
            <text x="8" y="88">90</text>
            <text x="8" y="148">60</text>
            <text x="8" y="208">30</text>
            <text x="28" y="279">Nov 10</text>
            <text x="128" y="279">Nov 17</text>
            <text x="234" y="279">Nov 24</text>
            <text x="340" y="279">Dec 01</text>
            <text x="414" y="279">Dec 07</text>
          </g>
          <path d="M28 214 C84 190, 114 150, 168 142 C222 134, 258 92, 314 78 C368 64, 402 48, 448 36 L448 260 L28 260 Z" fill="url(#areaBlue)"/>
          <path d="M28 232 C84 214, 118 192, 168 182 C222 172, 260 148, 314 138 C368 128, 404 116, 448 102 L448 260 L28 260 Z" fill="url(#areaTeal)"/>
          <path d="M28 214 C84 190, 114 150, 168 142 C222 134, 258 92, 314 78 C368 64, 402 48, 448 36" stroke="#2563eb" stroke-width="2.6" stroke-linecap="round"/>
          <path d="M28 232 C84 214, 118 192, 168 182 C222 172, 260 148, 314 138 C368 128, 404 116, 448 102" stroke="#0d9488" stroke-width="2.2" stroke-linecap="round"/>
          <line x1="314" y1="24" x2="314" y2="260" stroke="#2563eb" stroke-dasharray="3 3" stroke-opacity="0.45"/>
          <circle cx="314" cy="78" r="5" fill="#fff" stroke="#2563eb" stroke-width="2.6"/>
          <circle cx="314" cy="138" r="4" fill="#fff" stroke="#0d9488" stroke-width="2.2"/>
          <g transform="translate(216 28)">
            <rect width="90" height="40" rx="8" fill="#0f172a"/>
            <text x="10" y="16" fill="#94a3b8" font-size="9.5" font-weight="600">Dec 01 Peak</text>
            <text x="10" y="31" fill="#ffffff" font-size="12" font-weight="700" font-family="ui-monospace, monospace">104 fps</text>
          </g>
        </svg>
      </div>

      <div class="right-col">
        <div class="card" style="flex:1">
          <div class="section-head">
            <div>
              <div class="section-title">Recent Milestones</div>
              <div class="section-sub">Signed local builds</div>
            </div>
            <span class="pill pill-blue">v2.4</span>
          </div>
          <div class="release-list">
            <div class="release-row">
              <div>
                <div class="release-name">Universal Desktop Shell</div>
                <div class="release-meta mono">arm64 + x86_64 · 14m ago</div>
              </div>
              <span class="pill pill-green">Verified</span>
            </div>
            <div class="release-row">
              <div>
                <div class="release-name">Offline Codec Pipeline</div>
                <div class="release-meta mono">AVIF / WebP / PNG · 2h ago</div>
              </div>
              <span class="pill pill-green">Verified</span>
            </div>
            <div class="release-row">
              <div>
                <div class="release-name">Privacy Redaction Layer</div>
                <div class="release-meta mono">Blur · Stripe · 1d ago</div>
              </div>
              <span class="pill pill-violet">Shipped</span>
            </div>
            <div class="release-row">
              <div>
                <div class="release-name">3D Perspective Studio</div>
                <div class="release-meta mono">8 presets · 3d ago</div>
              </div>
              <span class="pill pill-amber">Updated</span>
            </div>
          </div>
        </div>

        <div class="spotlight">
          <div>
            <h3>Zero-Upload Architecture</h3>
            <p>Every export, redaction pass, and project archive stays strictly on your device.</p>
          </div>
          <div class="ring-wrap">
            <svg width="54" height="54" viewBox="0 0 54 54">
              <circle cx="27" cy="27" r="21" fill="none" stroke="#dbeafe" stroke-width="5"/>
              <circle cx="27" cy="27" r="21" fill="none" stroke="#2563eb" stroke-width="5" stroke-dasharray="131.9" stroke-dashoffset="0" stroke-linecap="round" transform="rotate(-90 27 27)"/>
            </svg>
            <span class="ring-text mono">100%</span>
          </div>
        </div>
      </div>
    </section>
  </main>
</div>
</body>
</html>`;

const MOBILE_HTML = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<style>
  ${COMMON_STYLE}
  .phone {
    width: 330px;
    height: 717px;
    background: var(--bg);
    padding: 18px 16px 16px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 12px;
  }
  .status-bar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 11px;
    font-weight: 700;
    color: var(--ink);
    padding: 0 2px;
  }
  .header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-top: 2px;
  }
  .brand-row { display: flex; align-items: center; gap: 9px; }
  .brand-mark {
    width: 30px;
    height: 30px;
    border-radius: 9px;
    background: linear-gradient(135deg, #2563eb 0%, #6366f1 100%);
    display: grid;
    place-items: center;
    box-shadow: 0 4px 10px rgba(37, 99, 235, 0.24);
  }
  .title { font-size: 15px; font-weight: 700; letter-spacing: -0.02em; }
  .sub { font-size: 10.5px; color: var(--muted); }

  .hero {
    background: linear-gradient(145deg, #1e3a8a 0%, #2563eb 55%, #4f46e5 100%);
    color: #fff;
    border-radius: 16px;
    padding: 15px;
    box-shadow: 0 8px 20px rgba(37, 99, 235, 0.22);
  }
  .hero-top { display: flex; justify-content: space-between; align-items: center; }
  .hero-kicker { font-size: 10.5px; color: rgba(255,255,255,0.78); font-weight: 600; }
  .hero-chip {
    font-size: 10px;
    font-weight: 700;
    padding: 2px 8px;
    border-radius: 999px;
    background: rgba(255,255,255,0.18);
  }
  .hero-val { font-size: 28px; font-weight: 700; letter-spacing: -0.03em; margin: 6px 0 2px; }
  .hero-desc { font-size: 11px; color: rgba(255,255,255,0.82); margin-bottom: 10px; }

  .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  .tile {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 13px;
    padding: 12px;
  }
  .tile-label { font-size: 10.5px; color: var(--muted); font-weight: 600; }
  .tile-val { font-size: 18px; font-weight: 700; letter-spacing: -0.025em; margin-top: 4px; }
  .tile-delta { margin-top: 6px; }

  .list-card {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 14px;
    padding: 13px;
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .list-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 2px; }
  .list-title { font-size: 12.5px; font-weight: 700; }
  .item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 8px 10px;
    border-radius: 10px;
    background: var(--surface-soft);
  }
  .item-name { font-size: 11.5px; font-weight: 600; }
  .item-meta { font-size: 10px; color: var(--muted); margin-top: 1px; }

  .tabbar {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 14px;
    padding: 9px 14px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 10.5px;
    font-weight: 600;
    color: var(--muted);
  }
  .tab-active { color: #1d4ed8; font-weight: 700; }
</style>
</head>
<body>
<div class="phone">
  <div>
    <div class="status-bar mono">
      <span>09:41</span>
      <span>100%</span>
    </div>
    <div class="header" style="margin-top:10px">
      <div class="brand-row">
        <div class="brand-mark">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M8 1.5L9.9 6.1L14.5 8L9.9 9.9L8 14.5L6.1 9.9L1.5 8L6.1 6.1L8 1.5Z" fill="#fff"/>
          </svg>
        </div>
        <div>
          <div class="title">Northstar</div>
          <div class="sub">Local Release Monitor</div>
        </div>
      </div>
      <span class="pill pill-green"><span class="dot"></span>Ready</span>
    </div>
  </div>

  <div class="hero">
    <div class="hero-top">
      <span class="hero-kicker">Sprint 14 · Quality Score</span>
      <span class="hero-chip">Offline</span>
    </div>
    <div class="hero-val mono">99.6%</div>
    <div class="hero-desc">412 verified builds across 6 targets</div>
    <svg viewBox="0 0 268 58" width="100%" height="58" fill="none">
      <defs>
        <linearGradient id="mFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0.34"/>
          <stop offset="100%" stop-color="#ffffff" stop-opacity="0.02"/>
        </linearGradient>
      </defs>
      <path d="M2 46 C42 38, 68 30, 102 28 C138 26, 168 18, 204 14 C232 10, 250 8, 266 5 L266 56 L2 56 Z" fill="url(#mFill)"/>
      <path d="M2 46 C42 38, 68 30, 102 28 C138 26, 168 18, 204 14 C232 10, 250 8, 266 5" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round"/>
      <circle cx="204" cy="14" r="4" fill="#38bdf8" stroke="#ffffff" stroke-width="2"/>
    </svg>
  </div>

  <div class="grid-2">
    <div class="tile">
      <div class="tile-label">Export Speed</div>
      <div class="tile-val mono">148 ms</div>
      <div class="tile-delta"><span class="pill pill-blue">-18% faster</span></div>
    </div>
    <div class="tile">
      <div class="tile-label">Public Uploads</div>
      <div class="tile-val mono">0 B</div>
      <div class="tile-delta"><span class="pill pill-green">Local only</span></div>
    </div>
  </div>

  <div class="list-card">
    <div class="list-head">
      <span class="list-title">Recent Snapshots</span>
      <span class="pill pill-violet">v2.4</span>
    </div>
    <div class="item">
      <div>
        <div class="item-name">Universal Desktop</div>
        <div class="item-meta mono">arm64 + x86_64</div>
      </div>
      <span class="pill pill-green">OK</span>
    </div>
    <div class="item">
      <div>
        <div class="item-name">Offline Encoders</div>
        <div class="item-meta mono">AVIF · WebP · PNG</div>
      </div>
      <span class="pill pill-green">OK</span>
    </div>
    <div class="item">
      <div>
        <div class="item-name">Privacy Masks</div>
        <div class="item-meta mono">Blur · Mosaic · Solid</div>
      </div>
      <span class="pill pill-blue">New</span>
    </div>
    <div class="item">
      <div>
        <div class="item-name">Scene Templates</div>
        <div class="item-meta mono">18 curated presets</div>
      </div>
      <span class="pill pill-amber">Sync</span>
    </div>
  </div>

  <nav class="tabbar">
    <span class="tab-active">Overview</span>
    <span>Releases</span>
    <span>Metrics</span>
    <span>Settings</span>
  </nav>
</div>
</body>
</html>`;

const renderWebp = async (browser, { html, width, height, scale, quality }) => {
    const context = await browser.newContext({
        viewport: { width, height },
        deviceScaleFactor: scale,
    });
    try {
        const page = await context.newPage();
        await page.setContent(html, { waitUntil: 'load' });
        const pngBuffer = await page.screenshot({ type: 'png' });
        const expectedWidth = width * scale;
        const expectedHeight = height * scale;
        const base64Webp = await page.evaluate(async ({ pngBase64, expectedW, expectedH, q }) => {
            const binary = atob(pngBase64);
            const bytes = new Uint8Array(binary.length);
            for (let index = 0; index < binary.length; index += 1) {
                bytes[index] = binary.charCodeAt(index);
            }
            const bitmap = await globalThis.createImageBitmap(new Blob([bytes], { type: 'image/png' }));
            if (bitmap.width !== expectedW || bitmap.height !== expectedH) {
                throw new Error(`unexpected-demo-dimensions:${bitmap.width}x${bitmap.height}`);
            }
            const canvas = new globalThis.OffscreenCanvas(bitmap.width, bitmap.height);
            const ctx = canvas.getContext('2d');
            ctx.drawImage(bitmap, 0, 0);
            bitmap.close();
            const webpBlob = await canvas.convertToBlob({ type: 'image/webp', quality: q });
            const webpBytes = new Uint8Array(await webpBlob.arrayBuffer());
            let out = '';
            for (let offset = 0; offset < webpBytes.length; offset += 0x8000) {
                out += String.fromCharCode(...webpBytes.subarray(offset, offset + 0x8000));
            }
            return btoa(out);
        }, {
            pngBase64: pngBuffer.toString('base64'),
            expectedW: expectedWidth,
            expectedH: expectedHeight,
            q: quality,
        });
        const webpBuffer = Buffer.from(base64Webp, 'base64');
        if (webpBuffer.subarray(0, 4).toString('ascii') !== 'RIFF'
            || webpBuffer.subarray(8, 12).toString('ascii') !== 'WEBP') {
            throw new Error('generated-demo-not-webp');
        }
        return {
            buffer: webpBuffer,
            width: expectedWidth,
            height: expectedHeight,
            sha256: createHash('sha256').update(webpBuffer).digest('hex'),
        };
    } finally {
        await context.close();
    }
};

const browser = await chromium.launch();
try {
    const desktop = await renderWebp(browser, {
        html: DESKTOP_HTML,
        width: 1024,
        height: 584,
        scale: 2,
        quality: 0.9,
    });
    const mobile = await renderWebp(browser, {
        html: MOBILE_HTML,
        width: 330,
        height: 717,
        scale: 2,
        quality: 0.9,
    });
    await writeFile(desktopOutput, desktop.buffer);
    await writeFile(mobileOutput, mobile.buffer);
    process.stdout.write(`${JSON.stringify({
        desktop: {
            path: 'src/assets/demo-desktop.webp',
            width: desktop.width,
            height: desktop.height,
            bytes: desktop.buffer.byteLength,
            sha256: desktop.sha256,
        },
        mobile: {
            path: 'src/assets/demo-mobile.webp',
            width: mobile.width,
            height: mobile.height,
            bytes: mobile.buffer.byteLength,
            sha256: mobile.sha256,
        },
    }, null, 2)}\n`);
} finally {
    await browser.close();
}
