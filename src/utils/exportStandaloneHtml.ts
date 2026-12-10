import { DayData, PunchState, ResetTemplate, TrackerConfig } from '../types';

export function buildStandaloneHtml(
  initialConfig?: TrackerConfig,
  initialDays?: DayData[],
  initialPunchState?: PunchState | null,
  initialResetTemplate?: ResetTemplate | null
): string {
  const safeConfigJson = JSON.stringify(
    initialConfig ?? {
      baseWeeklyTarget: 40,
      overtimeTarget: 0,
      timeDisplayFormat: 'decimal',
    }
  ).replace(/<\//g, '<\\/');

  const safeDaysJson = JSON.stringify(initialDays ?? null).replace(/<\//g, '<\\/');
  const safePunchJson = JSON.stringify(initialPunchState ?? null).replace(/<\//g, '<\\/');
  const safeResetJson = JSON.stringify(initialResetTemplate ?? null).replace(/<\//g, '<\\/');

  return `<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>CHRONO // GRID – Sci-Fi Arbeitszeitrechner</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;700&family=Orbitron:wght@400;600;700;800&family=Rajdhani:wght@500;600;700&display=swap" rel="stylesheet" />
  <style>
    :root {
      --bg-dark: #070913;
      --text-main: #e2e8f0;
      --text-dim: #94a3b8;
      --text-muted: #64748b;
      --cyan: #22d3ee;
      --blue: #60a5fa;
      --emerald: #34d399;
      --amber: #fbbf24;
      --orange: #fb923c;
      --purple: #c084fc;
      --pink: #f472b6;
      --rose: #fb7185;
      --neon-green: #00ff88;
      --neon-magenta: #ff007f;
    }

    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }

    body {
      font-family: 'Rajdhani', system-ui, -apple-system, sans-serif;
      background-color: var(--bg-dark);
      color: var(--text-main);
      min-height: 100vh;
      padding: max(1.25rem, env(safe-area-inset-top)) 0.85rem calc(6.75rem + env(safe-area-inset-bottom));
      overflow-x: hidden;
      -webkit-font-smoothing: antialiased;
    }

    /* Ambient Glows & Subtle Grid */
    .ambient-orb {
      position: fixed;
      border-radius: 9999px;
      pointer-events: none;
      z-index: -2;
    }
    .orb-1 {
      top: -110px;
      left: -110px;
      width: 500px;
      height: 500px;
      background: radial-gradient(circle, rgba(6, 182, 212, 0.22), transparent 70%);
      filter: blur(80px);
    }
    .orb-2 {
      bottom: -130px;
      right: -100px;
      width: 580px;
      height: 580px;
      background: radial-gradient(circle, rgba(168, 85, 247, 0.2), transparent 70%);
      filter: blur(90px);
    }
    .orb-3 {
      top: 45%;
      left: 35%;
      width: 420px;
      height: 420px;
      background: radial-gradient(circle, rgba(244, 63, 94, 0.1), transparent 70%);
      filter: blur(100px);
    }
    .cyber-grid {
      position: fixed;
      inset: 0;
      pointer-events: none;
      z-index: -1;
      opacity: 0.03;
      background-image:
        linear-gradient(#00f2fe 1px, transparent 1px),
        linear-gradient(90deg, #00f2fe 1px, transparent 1px);
      background-size: 40px 40px;
    }

    .container {
      max-width: 1024px;
      margin: 0 auto;
    }

    /* Glass Panels */
    .glass-panel {
      background: rgba(13, 20, 38, 0.68);
      backdrop-filter: blur(24px);
      -webkit-backdrop-filter: blur(24px);
      border: 1px solid rgba(34, 211, 238, 0.24);
      border-radius: 16px;
      padding: 1.4rem;
      box-shadow: 0 8px 32px rgba(0, 0, 0, 0.5), inset 0 0 14px rgba(255, 255, 255, 0.03);
      position: relative;
      margin-bottom: 1.5rem;
    }
    .glass-panel::before {
      content: '';
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      height: 1px;
      background: linear-gradient(90deg, transparent, rgba(34, 211, 238, 0.7), transparent);
      border-radius: 9999px;
      pointer-events: none;
    }

    /* Per-Weekday Glassmorphism Themes */
    .day-card {
      backdrop-filter: blur(24px);
      -webkit-backdrop-filter: blur(24px);
      border-radius: 16px;
      padding: 1.25rem;
      position: relative;
      margin-bottom: 1.25rem;
      transition: border-color 0.2s ease, box-shadow 0.2s ease, opacity 0.2s ease;
    }
    .day-card::before {
      content: '';
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      height: 1px;
      border-radius: 9999px;
      pointer-events: none;
    }
    .day-card.is-vacation {
      opacity: 0.55;
    }

    .day-mo {
      --accent: #22d3ee;
      --accent-soft: #cffafe;
      --accent-rgb: 34, 211, 238;
      background: linear-gradient(135deg, rgba(6, 182, 212, 0.12) 0%, rgba(11, 19, 36, 0.76) 55%);
      border: 1px solid rgba(34, 211, 238, 0.30);
      box-shadow: 0 8px 32px rgba(0, 0, 0, 0.45), inset 0 0 18px rgba(34, 211, 238, 0.05);
    }
    .day-di {
      --accent: #60a5fa;
      --accent-soft: #dbeafe;
      --accent-rgb: 96, 165, 250;
      background: linear-gradient(135deg, rgba(59, 130, 246, 0.13) 0%, rgba(12, 18, 38, 0.76) 55%);
      border: 1px solid rgba(96, 165, 250, 0.30);
      box-shadow: 0 8px 32px rgba(0, 0, 0, 0.45), inset 0 0 18px rgba(96, 165, 250, 0.05);
    }
    .day-mi {
      --accent: #34d399;
      --accent-soft: #d1fae5;
      --accent-rgb: 52, 211, 153;
      background: linear-gradient(135deg, rgba(16, 185, 129, 0.12) 0%, rgba(10, 22, 32, 0.76) 55%);
      border: 1px solid rgba(52, 211, 153, 0.30);
      box-shadow: 0 8px 32px rgba(0, 0, 0, 0.45), inset 0 0 18px rgba(52, 211, 153, 0.05);
    }
    .day-do {
      --accent: #fbbf24;
      --accent-soft: #fef3c7;
      --accent-rgb: 251, 191, 36;
      background: linear-gradient(135deg, rgba(245, 158, 11, 0.12) 0%, rgba(22, 18, 28, 0.76) 55%);
      border: 1px solid rgba(251, 191, 36, 0.30);
      box-shadow: 0 8px 32px rgba(0, 0, 0, 0.45), inset 0 0 18px rgba(251, 191, 36, 0.05);
    }
    .day-fr {
      --accent: #fb923c;
      --accent-soft: #ffedd5;
      --accent-rgb: 251, 146, 60;
      background: linear-gradient(135deg, rgba(249, 115, 22, 0.13) 0%, rgba(24, 15, 28, 0.76) 55%);
      border: 1px solid rgba(251, 146, 60, 0.30);
      box-shadow: 0 8px 32px rgba(0, 0, 0, 0.45), inset 0 0 18px rgba(251, 146, 60, 0.05);
    }
    .day-sa {
      --accent: #c084fc;
      --accent-soft: #f3e8ff;
      --accent-rgb: 192, 132, 252;
      background: linear-gradient(135deg, rgba(168, 85, 247, 0.13) 0%, rgba(18, 14, 34, 0.76) 55%);
      border: 1px solid rgba(192, 132, 252, 0.30);
      box-shadow: 0 8px 32px rgba(0, 0, 0, 0.45), inset 0 0 18px rgba(192, 132, 252, 0.05);
    }
    .day-so {
      --accent: #f472b6;
      --accent-soft: #fce7f3;
      --accent-rgb: 244, 114, 182;
      background: linear-gradient(135deg, rgba(236, 72, 153, 0.13) 0%, rgba(24, 13, 30, 0.76) 55%);
      border: 1px solid rgba(244, 114, 182, 0.30);
      box-shadow: 0 8px 32px rgba(0, 0, 0, 0.45), inset 0 0 18px rgba(244, 114, 182, 0.05);
    }

    .day-card::before {
      background: linear-gradient(90deg, transparent, rgba(var(--accent-rgb), 0.8), transparent);
    }
    .day-card:hover:not(.is-vacation) {
      border-color: rgba(var(--accent-rgb), 0.55);
      box-shadow: 0 8px 32px rgba(0, 0, 0, 0.5), 0 0 24px rgba(var(--accent-rgb), 0.14);
    }

    /* Header */
    header {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
      padding-bottom: 1.1rem;
      margin-bottom: 1.35rem;
      border-bottom: 1px solid rgba(34, 211, 238, 0.2);
    }
    .header-top-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 0.75rem;
      width: 100%;
    }
    .brand-title {
      font-family: 'Orbitron', sans-serif;
      font-size: 1.65rem;
      font-weight: 800;
      letter-spacing: 2.2px;
      background: linear-gradient(90deg, #ffffff 0%, #a5f3fc 50%, #22d3ee 100%);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }
    .brand-sub {
      font-size: 0.78rem;
      color: rgba(34, 211, 238, 0.88);
      letter-spacing: 1.8px;
      text-transform: uppercase;
      font-weight: 600;
      margin-top: 0.15rem;
    }
    .header-actions {
      display: flex;
      flex-wrap: wrap;
      justify-content: flex-end;
      gap: 0.5rem;
    }
    .mobile-quick-actions {
      display: none;
      align-items: center;
      gap: 0.45rem;
      flex-shrink: 0;
    }
    .mobile-menu-grid {
      display: none;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 0.5rem;
      padding: 0.7rem;
      border-radius: 14px;
      background: rgba(10, 16, 32, 0.84);
      border: 1px solid rgba(34, 211, 238, 0.24);
      backdrop-filter: blur(16px);
      -webkit-backdrop-filter: blur(16px);
    }
    .mobile-menu-grid.open {
      display: grid;
    }
    .mobile-menu-grid .btn {
      min-height: 44px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      text-align: center;
      padding: 0.55rem 0.65rem;
      font-size: 0.7rem;
    }
    .swipe-viewport {
      will-change: transform;
      transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1);
    }
    .swipe-viewport.is-dragging {
      transition: none;
    }
    .btn {
      font-family: 'Orbitron', sans-serif;
      font-size: 0.72rem;
      letter-spacing: 0.8px;
      padding: 0.5rem 0.85rem;
      border-radius: 8px;
      cursor: pointer;
      border: 1px solid rgba(34, 211, 238, 0.35);
      background: rgba(255, 255, 255, 0.04);
      color: #a5f3fc;
      transition: all 0.2s ease;
      white-space: nowrap;
    }
    .btn:hover {
      background: rgba(34, 211, 238, 0.16);
      border-color: #22d3ee;
      color: #ffffff;
    }
    .btn-emerald {
      border-color: rgba(52, 211, 153, 0.4);
      background: rgba(16, 185, 129, 0.12);
      color: #a7f3d0;
    }
    .btn-emerald:hover {
      background: rgba(16, 185, 129, 0.24);
      border-color: #34d399;
      color: #ffffff;
    }
    .btn-purple {
      border-color: rgba(192, 132, 252, 0.4);
      background: rgba(168, 85, 247, 0.12);
      color: #e9d5ff;
    }
    .btn-purple:hover {
      background: rgba(168, 85, 247, 0.24);
      border-color: #c084fc;
      color: #ffffff;
    }
    .btn-amber {
      border-color: rgba(251, 191, 36, 0.4);
      background: rgba(245, 158, 11, 0.12);
      color: #fde68a;
    }
    .btn-amber:hover {
      background: rgba(245, 158, 11, 0.24);
      border-color: #fbbf24;
      color: #ffffff;
    }
    .btn-danger {
      border-color: rgba(148, 163, 184, 0.35);
      color: #cbd5e1;
    }
    .btn-danger:hover {
      background: rgba(244, 63, 94, 0.18);
      border-color: rgba(251, 113, 133, 0.6);
      color: #fda4af;
    }

    /* Config Grid */
    .config-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 1.25rem;
    }
    .field {
      display: flex;
      flex-direction: column;
      gap: 0.4rem;
      min-width: 0;
    }
    .field-label-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 0.5rem;
    }
    .field label {
      font-size: 0.76rem;
      text-transform: uppercase;
      letter-spacing: 1.4px;
      color: var(--text-dim);
      font-weight: 700;
    }
    .presets {
      display: flex;
      gap: 0.25rem;
    }
    .preset-btn {
      font-family: 'Orbitron', sans-serif;
      font-size: 0.64rem;
      padding: 0.15rem 0.4rem;
      border-radius: 4px;
      border: 1px solid transparent;
      background: rgba(255, 255, 255, 0.03);
      color: #64748b;
      cursor: pointer;
      transition: all 0.15s ease;
    }
    .preset-btn:hover { color: #e2e8f0; }
    .preset-btn.active {
      color: #67e8f9;
      background: rgba(6, 182, 212, 0.2);
      border-color: rgba(34, 211, 238, 0.45);
    }

    input[type="number"], input[type="time"], .time-text-input {
      width: 100%;
      background: rgba(5, 10, 24, 0.72);
      border: 1px solid rgba(34, 211, 238, 0.32);
      border-radius: 8px;
      color: #ffffff;
      padding: 0.55rem 0.75rem;
      font-size: 0.98rem;
      font-family: 'Orbitron', sans-serif;
      font-variant-numeric: tabular-nums;
      outline: none;
      transition: border-color 0.2s ease, box-shadow 0.2s ease, background 0.2s ease;
    }
    input[type="number"]:focus, input[type="time"]:focus, .time-text-input:focus {
      border-color: #22d3ee;
      box-shadow: 0 0 14px rgba(34, 211, 238, 0.35);
    }
    .time-input-wrap {
      position: relative;
      display: flex;
      align-items: center;
      width: 100%;
    }
    .time-text-input {
      padding-right: 2.2rem;
    }
    .time-text-input.is-compact {
      padding-right: 1.75rem;
    }
    .time-text-input.is-invalid {
      border-color: rgba(244, 63, 94, 0.85) !important;
      box-shadow: 0 0 12px rgba(244, 63, 94, 0.35) !important;
    }
    .time-picker-native {
      position: absolute;
      width: 1px;
      height: 1px;
      opacity: 0;
      pointer-events: none;
      overflow: hidden;
    }
    .time-picker-btn {
      position: absolute;
      right: 0.35rem;
      width: 1.75rem;
      height: 1.75rem;
      border-radius: 6px;
      border: none;
      background: transparent;
      color: #94a3b8;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      transition: color 0.15s ease;
    }
    .time-picker-btn.is-compact {
      right: 0.2rem;
      width: 1.45rem;
      height: 1.45rem;
    }
    .time-picker-btn:hover:not(:disabled) {
      color: #67e8f9;
    }
    .time-picker-btn:disabled {
      opacity: 0.3;
      cursor: not-allowed;
    }
    .time-picker-btn svg {
      width: 14px;
      height: 14px;
      stroke: currentColor;
      fill: none;
      stroke-width: 2;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    .time-picker-btn.is-compact svg {
      width: 12px;
      height: 12px;
    }

    .overtime-row {
      display: flex;
      gap: 0.45rem;
      align-items: center;
    }
    .step-btn {
      width: 40px;
      height: 41px;
      border-radius: 8px;
      border: 1px solid rgba(34, 211, 238, 0.25);
      background: rgba(255, 255, 255, 0.04);
      color: #cbd5e1;
      font-family: 'Orbitron', sans-serif;
      font-size: 1rem;
      cursor: pointer;
      flex-shrink: 0;
      transition: all 0.15s ease;
    }
    .step-btn:hover {
      background: rgba(255, 255, 255, 0.1);
      color: #fff;
    }

    .effective-box {
      height: 41px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 0.85rem;
      border-radius: 8px;
      background: rgba(5, 10, 24, 0.8);
      border: 1px solid rgba(34, 211, 238, 0.4);
      font-family: 'Orbitron', sans-serif;
      font-weight: 700;
      color: #67e8f9;
      font-variant-numeric: tabular-nums;
    }
    .effective-sub {
      font-family: 'Rajdhani', sans-serif;
      font-size: 0.75rem;
      color: #fb7185;
      text-transform: uppercase;
      letter-spacing: 0.6px;
    }

    /* Progress Bar */
    .progress-wrap {
      margin-top: 1.2rem;
      padding-top: 1rem;
      border-top: 1px solid rgba(255, 255, 255, 0.06);
    }
    .progress-head {
      display: flex;
      justify-content: space-between;
      font-size: 0.78rem;
      color: var(--text-dim);
      margin-bottom: 0.4rem;
      text-transform: uppercase;
      letter-spacing: 1.2px;
    }
    .progress-pct {
      font-family: 'Orbitron', sans-serif;
      color: #67e8f9;
      font-weight: 700;
    }
    .progress-track {
      height: 8px;
      border-radius: 9999px;
      background: rgba(15, 23, 42, 0.85);
      border: 1px solid rgba(255, 255, 255, 0.06);
      overflow: hidden;
    }
    .progress-fill {
      height: 100%;
      width: 0%;
      background: linear-gradient(90deg, #06b6d4, #2dd4bf, #34d399);
      box-shadow: 0 0 10px rgba(34, 211, 238, 0.7);
      transition: width 0.25s ease;
    }

    /* Stats */
    .stats-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 0.9rem;
      margin-top: 1.25rem;
    }
    .stat-card {
      background: rgba(255, 255, 255, 0.025);
      border: 1px solid rgba(255, 255, 255, 0.06);
      border-radius: 12px;
      padding: 0.9rem;
      text-align: center;
    }
    .stat-label {
      font-size: 0.74rem;
      text-transform: uppercase;
      letter-spacing: 1.3px;
      color: var(--text-dim);
      font-weight: 700;
    }
    .stat-value {
      font-family: 'Orbitron', sans-serif;
      font-size: 1.45rem;
      font-weight: 700;
      margin-top: 0.25rem;
      font-variant-numeric: tabular-nums;
    }
    .stat-note {
      font-size: 0.75rem;
      color: var(--text-muted);
      margin-top: 0.2rem;
    }
    .val-cyan { color: #67e8f9; text-shadow: 0 0 10px rgba(34, 211, 238, 0.35); }
    .val-purple { color: #d8b4fe; text-shadow: 0 0 10px rgba(192, 132, 252, 0.35); }
    .val-green { color: var(--neon-green); text-shadow: 0 0 10px rgba(0, 255, 136, 0.35); }
    .val-magenta { color: var(--neon-magenta); text-shadow: 0 0 10px rgba(255, 0, 127, 0.35); }

    /* Section Header */
    .section-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 0.9rem;
      padding: 0 0.25rem;
    }
    .section-title {
      font-family: 'Orbitron', sans-serif;
      font-size: 0.8rem;
      letter-spacing: 1.6px;
      text-transform: uppercase;
      color: var(--text-dim);
      font-weight: 600;
    }
    .section-meta {
      font-size: 0.82rem;
      color: rgba(34, 211, 238, 0.78);
    }

    /* Day Card Contents */
    .day-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 0.75rem;
      padding-bottom: 0.8rem;
      margin-bottom: 1rem;
      border-bottom: 1px solid rgba(var(--accent-rgb), 0.16);
    }
    .day-title-group {
      display: flex;
      align-items: center;
      gap: 0.7rem;
      flex-wrap: wrap;
    }
    .day-short {
      font-family: 'Orbitron', sans-serif;
      font-size: 0.72rem;
      font-weight: 700;
      letter-spacing: 1.5px;
      text-transform: uppercase;
      padding: 0.22rem 0.5rem;
      border-radius: 6px;
      color: var(--accent);
      background: rgba(var(--accent-rgb), 0.15);
      border: 1px solid rgba(var(--accent-rgb), 0.4);
    }
    .day-name {
      font-family: 'Orbitron', sans-serif;
      font-size: 1.18rem;
      font-weight: 700;
      letter-spacing: 1px;
      color: var(--accent-soft);
    }
    .day-status {
      font-size: 0.78rem;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 1px;
      color: var(--text-dim);
    }
    .day-status.is-accent { color: var(--accent); }
    .day-status.is-rose { color: #fda4af; }
    .day-status.is-emerald { color: #6ee7b7; }

    .vacation-toggle {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      cursor: pointer;
      user-select: none;
      font-size: 0.9rem;
      font-weight: 600;
      color: #cbd5e1;
    }
    .vacation-toggle input[type="checkbox"] {
      appearance: none;
      width: 17px;
      height: 17px;
      border-radius: 4px;
      border: 1px solid rgba(251, 113, 133, 0.65);
      background: transparent;
      cursor: pointer;
      position: relative;
      transition: all 0.15s ease;
    }
    .vacation-toggle input[type="checkbox"]:checked {
      background: #f43f5e;
      border-color: #fb7185;
      box-shadow: 0 0 10px rgba(244, 63, 94, 0.7);
    }
    .vacation-toggle input[type="checkbox"]:checked::after {
      content: '✓';
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      color: #ffffff;
      font-size: 11px;
      font-weight: 900;
    }

    .core-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 1.2rem;
      align-items: end;
      margin-bottom: 1rem;
    }
    .day-card .time-text-input {
      border-color: rgba(var(--accent-rgb), 0.35);
    }
    .day-card .time-text-input:focus {
      border-color: var(--accent);
      box-shadow: 0 0 14px rgba(var(--accent-rgb), 0.35);
    }
    .day-card .time-text-input:disabled {
      opacity: 0.4;
      cursor: not-allowed;
    }
    .day-card input.is-suggested {
      color: #64748b;
      background: rgba(8, 12, 25, 0.45);
      border: 1px dashed rgba(var(--accent-rgb), 0.32);
      font-style: italic;
    }
    .day-card input.is-suggested:focus {
      color: #ffffff;
      border-style: solid;
      border-color: var(--accent);
      font-style: normal;
    }

    .auto-hint {
      font-family: 'Orbitron', sans-serif;
      font-size: 0.62rem;
      color: rgba(var(--accent-rgb), 0.8);
      letter-spacing: 0.8px;
    }
    .btn-reset-auto {
      font-family: 'Orbitron', sans-serif;
      font-size: 0.66rem;
      padding: 0.14rem 0.45rem;
      border-radius: 4px;
      cursor: pointer;
      color: var(--accent-soft);
      background: rgba(var(--accent-rgb), 0.16);
      border: 1px solid rgba(var(--accent-rgb), 0.42);
      transition: all 0.15s ease;
    }
    .btn-reset-auto:hover {
      background: rgba(var(--accent-rgb), 0.28);
      color: #ffffff;
    }

    .net-wrap {
      text-align: right;
    }
    .net-value {
      font-family: 'Orbitron', sans-serif;
      font-size: 1.25rem;
      font-weight: 700;
      color: var(--accent);
      font-variant-numeric: tabular-nums;
    }
    .net-value.is-rose { color: #fb7185; font-size: 0.92rem; }
    .net-sub {
      font-size: 0.76rem;
      color: var(--text-dim);
      margin-top: 0.1rem;
    }

    /* Working Time Window Section */
    .window-box {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 0.75rem;
      background: rgba(0, 0, 0, 0.25);
      border: 1px solid rgba(255, 255, 255, 0.06);
      border-radius: 12px;
      padding: 0.65rem 0.95rem;
      margin-bottom: 0.75rem;
      transition: border-color 0.2s ease;
    }
    .window-box.invalid {
      border-color: rgba(244, 63, 94, 0.55);
      box-shadow: 0 0 12px rgba(244, 63, 94, 0.16);
    }
    .window-left {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.45rem;
    }
    .window-title {
      font-size: 0.76rem;
      text-transform: uppercase;
      letter-spacing: 1.3px;
      color: #cbd5e1;
      font-weight: 700;
    }
    .window-note {
      font-size: 0.78rem;
      color: var(--text-dim);
      font-weight: 600;
    }
    .window-note.warn { color: #fcd34d; }
    .window-note.err { color: #fb7185; }
    .window-inputs {
      display: flex;
      align-items: center;
      gap: 0.45rem;
    }
    .window-inputs .time-input-wrap {
      width: 112px;
    }
    .window-inputs .time-text-input {
      padding: 0.28rem 1.75rem 0.28rem 0.55rem;
      font-size: 0.8rem;
      background: rgba(5, 10, 24, 0.8);
      border-color: rgba(255, 255, 255, 0.15);
    }

    /* Breaks Section */
    .breaks-box {
      background: rgba(0, 0, 0, 0.3);
      border: 1px solid rgba(255, 255, 255, 0.06);
      border-radius: 12px;
      padding: 0.8rem 0.95rem;
    }
    .breaks-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 0.5rem;
      margin-bottom: 0.65rem;
    }
    .breaks-title {
      font-size: 0.76rem;
      text-transform: uppercase;
      letter-spacing: 1.3px;
      color: #cbd5e1;
      font-weight: 700;
    }
    .breaks-deducted {
      font-size: 0.78rem;
      color: var(--accent);
      font-weight: 600;
      margin-left: 0.4rem;
    }
    .btn-add-break {
      font-family: 'Orbitron', sans-serif;
      font-size: 0.68rem;
      padding: 0.3rem 0.65rem;
      border-radius: 7px;
      cursor: pointer;
      color: var(--accent-soft);
      background: rgba(var(--accent-rgb), 0.15);
      border: 1px solid rgba(var(--accent-rgb), 0.42);
      transition: all 0.15s ease;
    }
    .btn-add-break:hover:not(:disabled) {
      background: rgba(var(--accent-rgb), 0.28);
      color: #ffffff;
    }
    .btn-add-break:disabled {
      opacity: 0.3;
      cursor: not-allowed;
    }
    .breaks-list {
      display: flex;
      flex-wrap: wrap;
      gap: 0.6rem;
    }
    .break-chip {
      display: flex;
      align-items: center;
      gap: 0.4rem;
      background: rgba(9, 15, 32, 0.9);
      border: 1px solid rgba(var(--accent-rgb), 0.26);
      border-radius: 8px;
      padding: 0.32rem 0.55rem;
    }
    .break-chip.invalid {
      border-color: rgba(244, 63, 94, 0.55);
    }
    .break-idx {
      font-size: 0.72rem;
      font-weight: 700;
      color: var(--text-dim);
    }
    .break-chip .time-input-wrap {
      width: 106px;
    }
    .break-chip .time-text-input {
      padding: 0.22rem 1.7rem 0.22rem 0.48rem;
      font-size: 0.78rem;
      background: rgba(0, 0, 0, 0.5);
      border-color: rgba(255, 255, 255, 0.12);
    }
    .break-sep {
      font-size: 0.76rem;
      color: var(--text-dim);
    }
    .break-dur {
      font-family: 'Orbitron', sans-serif;
      font-size: 0.68rem;
      padding: 0.15rem 0.4rem;
      border-radius: 4px;
      color: var(--accent);
      background: rgba(var(--accent-rgb), 0.12);
    }
    .break-dur.invalid {
      color: #fb7185;
      background: rgba(244, 63, 94, 0.15);
    }
    .btn-del-break {
      background: transparent;
      border: none;
      color: #94a3b8;
      font-size: 0.95rem;
      cursor: pointer;
      padding: 0 0.25rem;
      transition: color 0.15s ease;
    }
    .btn-del-break:hover:not(:disabled) {
      color: #fb7185;
    }
    .btn-del-break:disabled {
      opacity: 0.3;
      cursor: not-allowed;
    }
    .empty-breaks {
      font-size: 0.82rem;
      color: var(--text-muted);
      font-style: italic;
    }

    /* Footer */
    footer {
      margin-top: 2rem;
      padding-top: 1.25rem;
      border-top: 1px solid rgba(255, 255, 255, 0.06);
      text-align: center;
      font-size: 0.8rem;
      color: var(--text-muted);
    }

    /* Modal */
    .modal-backdrop {
      position: fixed;
      inset: 0;
      z-index: 50;
      background: rgba(0, 0, 0, 0.78);
      backdrop-filter: blur(8px);
      display: none;
      align-items: center;
      justify-content: center;
      padding: 1rem;
    }
    .modal-backdrop.open {
      display: flex;
    }
    .modal-box {
      width: 100%;
      max-width: 620px;
      background: #090f20;
      border: 1px solid rgba(34, 211, 238, 0.35);
      border-radius: 16px;
      padding: 1.4rem;
      box-shadow: 0 0 40px rgba(34, 211, 238, 0.18);
    }
    .modal-box.danger {
      max-width: 440px;
      border-color: rgba(244, 63, 94, 0.45);
      box-shadow: 0 0 36px rgba(244, 63, 94, 0.2);
    }
    .modal-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding-bottom: 0.8rem;
      margin-bottom: 0.9rem;
      border-bottom: 1px solid rgba(255, 255, 255, 0.08);
    }
    .modal-title {
      font-family: 'Orbitron', sans-serif;
      font-size: 1rem;
      font-weight: 700;
      color: #ffffff;
    }
    .modal-close {
      background: transparent;
      border: none;
      color: #94a3b8;
      font-size: 1.2rem;
      cursor: pointer;
    }
    .modal-close:hover { color: #ffffff; }
    .report-pre {
      width: 100%;
      max-height: 300px;
      overflow: auto;
      background: rgba(0, 0, 0, 0.6);
      border: 1px solid rgba(34, 211, 238, 0.22);
      border-radius: 10px;
      padding: 0.9rem;
      font-family: 'JetBrains Mono', monospace;
      font-size: 0.76rem;
      color: #a5f3fc;
      white-space: pre;
      margin-bottom: 1rem;
    }
    .modal-text {
      font-size: 0.95rem;
      color: #cbd5e1;
      line-height: 1.5;
      margin-bottom: 1.25rem;
    }
    .modal-actions {
      display: flex;
      justify-content: flex-end;
      gap: 0.6rem;
    }
    .btn-primary {
      background: #22d3ee;
      color: #020617;
      border-color: #22d3ee;
      font-weight: 700;
    }
    .btn-primary:hover {
      background: #67e8f9;
      color: #020617;
    }
    .btn-confirm-danger {
      background: #e11d48;
      color: #ffffff;
      border-color: #f43f5e;
      font-weight: 700;
    }
    .btn-confirm-danger:hover {
      background: #f43f5e;
      color: #ffffff;
    }
    .clockin-compare {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 0.75rem;
      padding: 0.9rem;
      margin-bottom: 1.2rem;
      border-radius: 12px;
      background: rgba(2, 6, 23, 0.72);
      border: 1px solid rgba(255, 255, 255, 0.08);
    }
    .clockin-compare-col + .clockin-compare-col {
      border-left: 1px solid rgba(255, 255, 255, 0.08);
      padding-left: 0.75rem;
    }
    .clockin-compare-label {
      font-size: 0.72rem;
      text-transform: uppercase;
      letter-spacing: 1px;
      color: var(--text-dim);
      font-weight: 600;
    }
    .clockin-compare-val {
      font-family: 'Orbitron', sans-serif;
      font-size: 1.15rem;
      font-weight: 700;
      margin-top: 0.2rem;
      font-variant-numeric: tabular-nums;
    }
    .clockin-compare-val.is-old { color: #67e8f9; }
    .clockin-compare-val.is-new { color: #6ee7b7; }
    .clockin-modal-stack {
      display: flex;
      flex-direction: column;
      gap: 0.6rem;
    }
    .clockin-modal-stack .btn {
      width: 100%;
      min-height: 46px;
      text-align: center;
      font-size: 0.78rem;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
    .btn-clockin-overwrite {
      background: #34d399;
      color: #020617;
      border-color: #6ee7b7;
      font-weight: 700;
      box-shadow: 0 0 18px rgba(16, 185, 129, 0.3);
    }
    .btn-clockin-overwrite:hover {
      background: #6ee7b7;
      color: #020617;
    }
    .btn-clockin-keep {
      background: rgba(34, 211, 238, 0.14);
      color: #cffafe;
      border-color: rgba(34, 211, 238, 0.45);
      font-weight: 700;
    }
    .btn-clockin-keep:hover {
      background: rgba(34, 211, 238, 0.24);
      color: #ffffff;
    }
    .btn-clockin-cancel {
      background: transparent;
      border-color: transparent;
      color: #94a3b8;
      min-height: 40px !important;
    }
    .btn-clockin-cancel:hover {
      background: rgba(255, 255, 255, 0.06);
      border-color: transparent;
      color: #ffffff;
    }

    /* Toast Notification (above bottom taskbar) */
    .toast {
      position: fixed;
      right: 1.25rem;
      bottom: 5.75rem;
      z-index: 60;
      max-width: 420px;
      padding: 0.75rem 1rem;
      border-radius: 12px;
      background: rgba(9, 24, 34, 0.96);
      border: 1px solid rgba(52, 211, 153, 0.5);
      color: #d1fae5;
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5), 0 0 22px rgba(16, 185, 129, 0.22);
      font-size: 0.9rem;
      font-weight: 600;
      letter-spacing: 0.4px;
      word-break: break-word;
      opacity: 0;
      transform: translateY(10px);
      pointer-events: none;
      transition: opacity 0.2s ease, transform 0.2s ease;
    }
    .toast.show {
      opacity: 1;
      transform: translateY(0);
      pointer-events: auto;
    }
    .toast.error {
      background: rgba(34, 10, 20, 0.96);
      border-color: rgba(244, 63, 94, 0.55);
      color: #ffe4e6;
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5), 0 0 22px rgba(244, 63, 94, 0.25);
    }

    /* Reset Template Notice & Modal Sub-actions */
    .reset-template-notice {
      margin-bottom: 1.1rem;
      padding: 0.75rem 0.9rem;
      border-radius: 10px;
      background: rgba(245, 158, 11, 0.1);
      border: 1px solid rgba(251, 191, 36, 0.35);
      color: #fef3c7;
      font-size: 0.84rem;
      line-height: 1.45;
    }
    .reset-template-title {
      font-family: 'Orbitron', sans-serif;
      font-size: 0.68rem;
      font-weight: 700;
      letter-spacing: 1px;
      text-transform: uppercase;
      color: #fcd34d;
      margin-bottom: 0.2rem;
    }
    .modal-sub-actions {
      margin-top: 1.1rem;
      padding-top: 0.9rem;
      border-top: 1px solid rgba(255, 255, 255, 0.08);
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 0.65rem;
      font-size: 0.82rem;
    }
    .modal-link-btn {
      background: transparent;
      border: none;
      cursor: pointer;
      font-family: 'Rajdhani', sans-serif;
      font-size: 0.84rem;
      font-weight: 700;
      transition: color 0.15s ease;
    }
    .modal-link-amber { color: #fcd34d; }
    .modal-link-amber:hover { color: #fef3c7; }
    .modal-link-dim { color: #94a3b8; }
    .modal-link-dim:hover { color: #ffffff; }
    .modal-link-rose { color: #fb7185; }
    .modal-link-rose:hover { color: #fda4af; }
    .modal-sub-right {
      display: flex;
      align-items: center;
      gap: 0.85rem;
    }

    /* Always-Visible Mobile-App Bottom Taskbar */
    .bottom-taskbar {
      position: fixed;
      left: 0;
      right: 0;
      bottom: 0;
      z-index: 45;
      background: rgba(7, 11, 24, 0.9);
      backdrop-filter: blur(22px);
      -webkit-backdrop-filter: blur(22px);
      border-top: 1px solid rgba(34, 211, 238, 0.26);
      box-shadow: 0 -10px 34px rgba(0, 0, 0, 0.65);
    }
    .bottom-taskbar::before {
      content: '';
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      height: 1px;
      background: linear-gradient(90deg, transparent, rgba(34, 211, 238, 0.6), transparent);
      pointer-events: none;
    }
    .bottom-taskbar-inner {
      max-width: 512px;
      margin: 0 auto;
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 0.5rem;
      padding: 0.5rem 0.75rem calc(0.6rem + env(safe-area-inset-bottom, 0px));
    }
    .taskbar-btn {
      position: relative;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 0.25rem;
      min-height: 52px;
      padding: 0.45rem 0.75rem;
      border-radius: 12px;
      border: 1px solid transparent;
      background: transparent;
      color: #94a3b8;
      cursor: pointer;
      transition: all 0.2s ease;
    }
    .taskbar-btn:hover {
      color: #f1f5f9;
      background: rgba(255, 255, 255, 0.04);
    }
    .taskbar-btn.active {
      color: #a5f3fc;
      background: rgba(34, 211, 238, 0.14);
      border-color: rgba(34, 211, 238, 0.4);
      box-shadow: 0 0 18px rgba(34, 211, 238, 0.18);
    }
    .taskbar-btn.active::before {
      content: '';
      position: absolute;
      top: 0;
      left: 50%;
      transform: translateX(-50%);
      width: 40px;
      height: 2px;
      border-radius: 9999px;
      background: #22d3ee;
      box-shadow: 0 0 8px #22d3ee;
    }
    .taskbar-icon {
      width: 20px;
      height: 20px;
      stroke: currentColor;
      fill: none;
      stroke-width: 2;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    .taskbar-label {
      font-family: 'Orbitron', sans-serif;
      font-size: 0.68rem;
      font-weight: 700;
      letter-spacing: 1px;
      white-space: nowrap;
    }

    /* Dashboard View */
    .dash-stack {
      display: flex;
      flex-direction: column;
      gap: 1.5rem;
    }
    .dash-hero {
      padding: 1.65rem;
      margin-bottom: 0;
    }
    .dash-hero-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 1.25rem;
    }
    .dash-context {
      font-size: 0.78rem;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 1.6px;
      color: var(--text-dim);
      margin-bottom: 0.35rem;
    }
    .dash-context-accent {
      color: var(--accent);
    }
    .dash-clock {
      font-family: 'Orbitron', sans-serif;
      font-size: 2.8rem;
      font-weight: 800;
      letter-spacing: 2px;
      color: #ffffff;
      font-variant-numeric: tabular-nums;
      line-height: 1.1;
    }
    .dash-status {
      margin-top: 0.45rem;
      font-size: 0.94rem;
      font-weight: 600;
      letter-spacing: 0.5px;
      color: #cbd5e1;
    }
    .dash-status.tone-cyan { color: #67e8f9; }
    .dash-status.tone-emerald { color: #6ee7b7; }
    .dash-status.tone-amber { color: #fcd34d; }
    .dash-status.tone-rose { color: #fda4af; }

    .stamp-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 0.75rem;
      align-items: center;
    }
    .btn-stamp {
      font-family: 'Orbitron', sans-serif;
      font-size: 0.84rem;
      font-weight: 700;
      letter-spacing: 1px;
      padding: 0.85rem 1.45rem;
      min-height: 48px;
      border-radius: 12px;
      cursor: pointer;
      transition: all 0.2s ease;
      white-space: nowrap;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;
    }
    .btn-stamp:disabled {
      opacity: 0.4;
      cursor: not-allowed;
      box-shadow: none;
      transform: none;
    }
    .btn-stamp-in {
      background: #34d399;
      color: #020617;
      border: 1px solid #6ee7b7;
      box-shadow: 0 0 20px rgba(16, 185, 129, 0.35);
    }
    .btn-stamp-in:hover:not(:disabled) {
      background: #6ee7b7;
      box-shadow: 0 0 26px rgba(16, 185, 129, 0.52);
    }
    .btn-stamp-out {
      background: rgba(244, 63, 94, 0.2);
      color: #ffe4e6;
      border: 1px solid rgba(251, 113, 133, 0.6);
      box-shadow: 0 0 18px rgba(244, 63, 94, 0.22);
    }
    .btn-stamp-out:hover:not(:disabled) {
      background: rgba(244, 63, 94, 0.32);
      border-color: #fda4af;
      color: #ffffff;
    }

    .dash-progress-wrap {
      margin-top: 1.35rem;
      padding-top: 1.15rem;
      border-top: 1px solid rgba(255, 255, 255, 0.08);
    }
    .dash-today-fill {
      height: 100%;
      width: 0%;
      background: var(--accent);
      box-shadow: 0 0 10px rgba(var(--accent-rgb), 0.6);
      transition: width 0.3s ease;
    }

    .dash-metrics-grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 1.2rem;
      margin-top: 1.25rem;
      padding-top: 1.15rem;
      border-top: 1px solid rgba(255, 255, 255, 0.08);
    }
    .dash-metric-label {
      font-size: 0.72rem;
      text-transform: uppercase;
      letter-spacing: 1.3px;
      color: var(--text-dim);
      font-weight: 700;
    }
    .dash-metric-value {
      font-family: 'Orbitron', sans-serif;
      font-size: 1.35rem;
      font-weight: 700;
      color: #ffffff;
      margin-top: 0.28rem;
      font-variant-numeric: tabular-nums;
    }
    .dash-metric-value.is-accent { color: var(--accent); }
    .dash-metric-sub {
      font-size: 0.78rem;
      color: var(--text-dim);
      margin-top: 0.2rem;
    }

    .dash-week-panel {
      margin-bottom: 0;
    }
    .dash-week-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 0.6rem;
      margin-bottom: 1rem;
    }
    .dash-week-title {
      font-family: 'Orbitron', sans-serif;
      font-size: 0.85rem;
      font-weight: 700;
      letter-spacing: 1.6px;
      text-transform: uppercase;
      color: #e2e8f0;
    }
    .dash-link-btn {
      font-family: 'Orbitron', sans-serif;
      font-size: 0.72rem;
      color: #67e8f9;
      background: transparent;
      border: none;
      cursor: pointer;
      letter-spacing: 0.8px;
      white-space: nowrap;
      transition: color 0.15s ease;
    }
    .dash-link-btn:hover { color: #cffafe; }

    .week-strip {
      display: grid;
      grid-template-columns: repeat(7, minmax(0, 1fr));
      gap: 0.75rem;
    }
    .day-tile {
      backdrop-filter: blur(20px);
      -webkit-backdrop-filter: blur(20px);
      border-radius: 12px;
      padding: 0.85rem;
      text-align: left;
      cursor: pointer;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 0.65rem;
      color: var(--text-main);
      transition: transform 0.15s ease, border-color 0.2s ease, box-shadow 0.2s ease;
    }
    .day-tile:hover {
      transform: translateY(-2px);
      border-color: rgba(var(--accent-rgb), 0.6);
    }
    .day-tile.is-vacation {
      opacity: 0.55;
    }
    .day-tile.is-today {
      box-shadow: 0 0 0 1px rgba(var(--accent-rgb), 0.8), 0 8px 24px rgba(0, 0, 0, 0.45);
    }
    .day-tile-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 0.25rem;
    }
    .day-tile-short {
      font-family: 'Orbitron', sans-serif;
      font-size: 0.74rem;
      font-weight: 700;
      letter-spacing: 1px;
      text-transform: uppercase;
      color: var(--accent-soft);
    }
    .day-tile-tag {
      font-size: 0.66rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.6px;
      color: var(--text-dim);
    }
    .day-tile-tag.is-today {
      font-family: 'Orbitron', sans-serif;
      color: var(--accent);
    }
    .day-tile-val {
      font-family: 'Orbitron', sans-serif;
      font-size: 0.95rem;
      font-weight: 700;
      color: var(--accent);
      font-variant-numeric: tabular-nums;
    }
    .day-tile-val.is-dim { color: var(--text-dim); }
    .day-tile-range {
      font-size: 0.72rem;
      color: var(--text-dim);
      font-variant-numeric: tabular-nums;
      margin-top: 0.15rem;
    }
    .day-tile-delta {
      margin-top: 0.4rem;
      padding-top: 0.3rem;
      border-top: 1px solid rgba(255, 255, 255, 0.08);
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 0.25rem;
    }
    .day-tile-delta-label {
      font-size: 0.64rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .day-tile-delta-val {
      font-family: 'Orbitron', sans-serif;
      font-size: 0.68rem;
      font-weight: 700;
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
    }
    .delta-pos { color: #00ff88; }
    .delta-neg { color: #ff007f; }
    .delta-zero { color: #6ee7b7; }
    .dash-metric-sub.delta-pos { color: #00ff88; font-weight: 600; }
    .dash-metric-sub.delta-neg { color: #ff007f; font-weight: 600; }
    .dash-metric-sub.delta-zero { color: #6ee7b7; font-weight: 600; }
    .dash-metric-sub-dim { color: var(--text-dim); font-weight: 400; }
    .day-tile-bar {
      width: 100%;
      height: 5px;
      border-radius: 9999px;
      background: rgba(2, 6, 23, 0.75);
      overflow: hidden;
    }
    .day-tile-fill {
      height: 100%;
      background: var(--accent);
      transition: width 0.25s ease;
    }

    @media (max-width: 960px) {
      .header-actions {
        display: none;
      }
      .mobile-quick-actions {
        display: flex;
      }
      .mobile-quick-actions .btn {
        min-height: 40px;
        padding: 0.45rem 0.7rem;
      }
      .dash-metrics-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
      .week-strip {
        grid-template-columns: repeat(4, minmax(0, 1fr));
      }
    }

    @media (max-width: 768px) {
      header {
        padding-bottom: 0.85rem;
        margin-bottom: 1rem;
      }
      .brand-title {
        font-size: 1.22rem;
        letter-spacing: 1.6px;
      }
      .brand-sub {
        font-size: 0.66rem;
        letter-spacing: 1.1px;
      }
      .glass-panel {
        padding: 1.1rem;
      }
      .dash-hero {
        padding: 1.15rem;
      }
      .dash-hero-top {
        flex-direction: column;
        align-items: stretch;
        gap: 1rem;
      }
      .dash-clock {
        font-size: 2.35rem;
      }
      .stamp-actions {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        width: 100%;
        gap: 0.65rem;
      }
      .btn-stamp {
        width: 100%;
        min-height: 52px;
        padding: 0.8rem 0.65rem;
        font-size: 0.76rem;
      }
      .dash-week-panel {
        padding: 1.1rem;
      }
      .config-grid, .stats-grid {
        grid-template-columns: 1fr;
      }
      .day-card {
        padding: 1rem;
      }
      .core-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 0.75rem;
      }
      .net-wrap {
        grid-column: span 2;
        display: flex;
        justify-content: space-between;
        align-items: center;
        text-align: right;
        padding: 0.65rem 0.85rem;
        border-radius: 10px;
        background: rgba(2, 6, 23, 0.45);
        border: 1px solid rgba(255, 255, 255, 0.08);
      }
      input[type="number"], .time-text-input {
        min-height: 44px;
        font-size: 16px;
      }
      .window-box {
        flex-direction: column;
        align-items: stretch;
        gap: 0.5rem;
      }
      .window-inputs {
        width: 100%;
      }
      .window-inputs .time-input-wrap {
        flex: 1;
        width: auto;
      }
      .window-inputs .time-text-input {
        min-height: 38px;
        font-size: 15px;
      }
      .breaks-list {
        flex-direction: column;
        gap: 0.5rem;
      }
      .break-chip {
        width: 100%;
        justify-content: space-between;
      }
      .break-chip .time-input-wrap {
        flex: 1;
        width: auto;
      }
      .break-chip .time-text-input {
        min-height: 36px;
        font-size: 15px;
      }
      .btn-del-break {
        min-width: 34px;
        min-height: 34px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
      }
      .week-strip {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
      .toast {
        left: 0.75rem;
        right: 0.75rem;
        max-width: none;
        bottom: calc(5.2rem + env(safe-area-inset-bottom));
      }
      .modal-box {
        max-height: 90vh;
        display: flex;
        flex-direction: column;
        padding: 1.15rem;
      }
      .modal-actions {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 0.55rem;
      }
      .modal-actions .btn {
        min-height: 44px;
        width: 100%;
        text-align: center;
      }
      #reportModal #btnCancelReport {
        grid-column: span 2;
      }
    }
  </style>
</head>
<body>
  <div class="ambient-orb orb-1"></div>
  <div class="ambient-orb orb-2"></div>
  <div class="ambient-orb orb-3"></div>
  <div class="cyber-grid"></div>

  <div class="container">
    <header>
      <div class="header-top-row">
        <div>
          <h1 class="brand-title">CHRONO // GRID</h1>
          <p class="brand-sub">Dynamic Workload &amp; Rest-Hours Cascade Engine</p>
        </div>

        <div class="header-actions">
          <button type="button" class="btn" id="btnToggleFormat">Dezimal</button>
          <button type="button" class="btn" id="btnOpenReport">Bericht</button>
          <button type="button" class="btn btn-emerald" id="btnExportJson" title="Alle Daten als JSON-Datei mit Datum und Uhrzeit (inkl. Sekunden) sichern">JSON sichern</button>
          <button type="button" class="btn btn-purple" id="btnImportJson" title="Gesicherte JSON-Datei laden">JSON laden</button>
          <button type="button" class="btn btn-amber" id="btnSaveResetTemplate" title="Aktuelle Eingaben als eigene Reset-Vorlage speichern">Als Reset speichern</button>
          <button type="button" class="btn btn-danger" id="btnOpenReset">Zurücksetzen</button>
        </div>

        <div class="mobile-quick-actions">
          <button type="button" class="btn" id="btnToggleFormatMobile">Dez.</button>
          <button type="button" class="btn" id="btnToggleMobileMenu" aria-expanded="false">&#9776; Menü</button>
        </div>
      </div>

      <div class="mobile-menu-grid" id="mobileMenuGrid">
        <button type="button" class="btn" data-mobile-trigger="btnOpenReport">Bericht / .txt</button>
        <button type="button" class="btn btn-emerald" data-mobile-trigger="btnExportJson">JSON sichern</button>
        <button type="button" class="btn btn-purple" data-mobile-trigger="btnImportJson">JSON laden</button>
        <button type="button" class="btn btn-amber" data-mobile-trigger="btnSaveResetTemplate">Reset sichern</button>
        <button type="button" class="btn btn-danger" data-mobile-trigger="btnOpenReset" style="grid-column: span 2;">Zurücksetzen</button>
      </div>

      <input type="file" id="jsonFileInput" accept=".json,application/json" style="display:none" />
    </header>

    <div id="swipeViewport" class="swipe-viewport">
    <!-- Hauptseite: Dashboard & Stempeluhr -->
    <div id="tabDashboard" class="dash-stack">
      <section class="day-card day-mo dash-hero" id="dashHeroCard">
        <div class="dash-hero-top">
          <div>
            <div class="dash-context">
              <span class="dash-context-accent">Stempeluhr</span> &middot; <span id="dashDate">—</span>
            </div>
            <div class="dash-clock" id="dashClock">00:00:00</div>
            <p class="dash-status" id="dashStatus">Bereit für Kommt</p>
          </div>
          <div class="stamp-actions">
            <button type="button" class="btn-stamp btn-stamp-in" id="btnStampIn">&#9654; Kommt</button>
            <button type="button" class="btn-stamp btn-stamp-out" id="btnStampOut">&#9632; Geht</button>
          </div>
        </div>

        <div class="dash-progress-wrap" id="dashTodayProgressWrap">
          <div class="progress-head">
            <span id="dashTodayProgressLabel">Tagesfortschritt</span>
            <span class="progress-pct" id="dashTodayProgressText">0.00 h / 0.00 h (0%)</span>
          </div>
          <div class="progress-track">
            <div class="dash-today-fill" id="dashTodayProgressFill"></div>
          </div>
        </div>

        <div class="dash-metrics-grid">
          <div>
            <div class="dash-metric-label">Heute bisher</div>
            <div class="dash-metric-value is-accent" id="dashTodayWorked">0.00 h</div>
            <div class="dash-metric-sub" id="dashTodayWorkedSub">Live bis jetzt (Netto)</div>
          </div>
          <div>
            <div class="dash-metric-label">Feierabend-Ziel</div>
            <div class="dash-metric-value" id="dashTodayTargetEnd">—</div>
            <div class="dash-metric-sub" id="dashTodayTargetEndSub">—</div>
          </div>
          <div>
            <div class="dash-metric-label">Heute erfasst</div>
            <div class="dash-metric-value" id="dashTodayRange">—</div>
            <div class="dash-metric-sub" id="dashTodayWindowSub">Rahmen: 06:00–18:00</div>
          </div>
          <div>
            <div class="dash-metric-label">Pausen heute</div>
            <div class="dash-metric-value" id="dashTodayBreaks">0 Min.</div>
            <div class="dash-metric-sub" id="dashTodayBreaksSub">2 Pausen konfiguriert</div>
          </div>
        </div>
      </section>

      <section class="glass-panel dash-week-panel">
        <div class="dash-week-head">
          <h2 class="dash-week-title">Wochen-Übersicht</h2>
          <button type="button" class="dash-link-btn" id="btnDashOpenWeekplan">Zeiten &amp; Ziele bearbeiten &rarr;</button>
        </div>

        <div class="progress-head">
          <span>Wochen-Fortschritt</span>
          <span class="progress-pct" id="dashWeekProgressPct">0%</span>
        </div>
        <div class="progress-track">
          <div class="progress-fill" id="dashWeekProgressFill"></div>
        </div>

        <div class="dash-metrics-grid">
          <div>
            <div class="dash-metric-label">Wochensoll</div>
            <div class="dash-metric-value" id="dashWeekTarget">40.00 h</div>
            <div class="dash-metric-sub" id="dashWeekTargetSub">Basis 40h</div>
          </div>
          <div>
            <div class="dash-metric-label">Woche geleistet</div>
            <div class="dash-metric-value val-cyan" id="dashWeekWorked">0.00 h</div>
            <div class="dash-metric-sub" id="dashWeekWorkedSub">0 von 5 Tagen fixiert</div>
          </div>
          <div>
            <div class="dash-metric-label">Offenes Rest-Soll</div>
            <div class="dash-metric-value val-purple" id="dashWeekRemaining">0.00 h</div>
            <div class="dash-metric-sub" id="dashWeekRemainingSub">Auf offene Tage verteilt</div>
          </div>
          <div>
            <div class="dash-metric-label">Wochen-Saldo</div>
            <div class="dash-metric-value val-green" id="dashWeekBalance">0.00 h</div>
            <div class="dash-metric-sub" id="dashWeekBalanceSub">Im Plus / Ziel erreicht</div>
          </div>
        </div>
      </section>

      <section>
        <div class="section-head">
          <h2 class="section-title">Tages-Status (Mo – So)</h2>
          <span class="section-meta">Klick auf einen Tag öffnet die Detailbearbeitung</span>
        </div>
        <div class="week-strip" id="dashWeekStrip"></div>
      </section>
    </div>

    <!-- Tab 2: Wochenplan & Detailbearbeitung -->
    <div id="tabWeekplan" style="display:none">
      <section class="glass-panel">
        <div class="config-grid">
          <div class="field">
            <div class="field-label-row">
              <label for="baseWeeklyTarget">Basis-Wochenzeit (h)</label>
              <div class="presets">
                <button type="button" class="preset-btn" data-preset="35">35h</button>
                <button type="button" class="preset-btn" data-preset="38.5">38.5h</button>
                <button type="button" class="preset-btn" data-preset="40">40h</button>
              </div>
            </div>
            <input type="number" id="baseWeeklyTarget" value="40" step="0.5" min="0" max="100" />
          </div>

          <div class="field">
            <label for="overtimeTarget">Geplante Überstunden (h)</label>
            <div class="overtime-row">
              <button type="button" class="step-btn" id="btnOvertimeMinus" title="-0.5 Stunden">-</button>
              <input type="number" id="overtimeTarget" value="0" step="0.5" />
              <button type="button" class="step-btn" id="btnOvertimePlus" title="+0.5 Stunden">+</button>
            </div>
          </div>

          <div class="field">
            <label>Effektives Wochensoll</label>
            <div class="effective-box">
              <span id="effectiveTargetText">40.00 h</span>
              <span id="effectiveVacationSub" class="effective-sub"></span>
            </div>
          </div>
        </div>

        <div class="progress-wrap">
          <div class="progress-head">
            <span>Wochen-Fortschritt</span>
            <span class="progress-pct" id="progressPercent">0%</span>
          </div>
          <div class="progress-track">
            <div class="progress-fill" id="progressFill"></div>
          </div>
        </div>

        <div class="stats-grid">
          <div class="stat-card">
            <div class="stat-label">Bereits Geleistet</div>
            <div class="stat-value val-cyan" id="statWorked">0.00 h</div>
            <div class="stat-note" id="statWorkedNote">0 von 5 Arbeitstagen erfasst</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">Offenes Rest-Soll</div>
            <div class="stat-value val-purple" id="statRemaining">0.00 h</div>
            <div class="stat-note" id="statRemainingNote">Wird auf offene Tage verteilt</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">Wochen-Saldo</div>
            <div class="stat-value val-green" id="statBalance">0.00 h</div>
            <div class="stat-note" id="statBalanceNote">Im Plus / Zielzeit erreicht</div>
          </div>
        </div>
      </section>

      <main>
        <div class="section-head">
          <h2 class="section-title">Wochenplan (Mo – So)</h2>
          <span class="section-meta" id="sectionMeta">0 fixiert · 5 auto-berechnet</span>
        </div>
        <div id="daysList"></div>
      </main>
    </div>
    </div>

    <footer>
      CHRONO // GRID · Alle Änderungen werden automatisch lokal in Ihrem Browser gespeichert (localStorage).
    </footer>
  </div>

  <!-- Bericht Modal -->
  <div class="modal-backdrop" id="reportModal">
    <div class="modal-box">
      <div class="modal-head">
        <span class="modal-title">Wochenbericht</span>
        <button type="button" class="modal-close" id="btnCloseReport">&times;</button>
      </div>
      <pre class="report-pre" id="reportContent"></pre>
      <div class="modal-actions">
        <button type="button" class="btn btn-danger" id="btnCancelReport">Schließen</button>
        <button type="button" class="btn btn-emerald" id="btnDownloadReportTxt">Als .txt laden</button>
        <button type="button" class="btn btn-primary" id="btnCopyReport">Kopieren</button>
      </div>
    </div>
  </div>

  <!-- Zurücksetzen Modal -->
  <div class="modal-backdrop" id="resetModal">
    <div class="modal-box danger">
      <div class="modal-head">
        <span class="modal-title">Woche zurücksetzen?</span>
        <button type="button" class="modal-close" id="btnCloseReset">&times;</button>
      </div>
      <div class="reset-template-notice" id="resetTemplateNotice" style="display:none">
        <div class="reset-template-title">Eigene Reset-Vorlage aktiv</div>
        <div id="resetTemplateNoticeText"></div>
      </div>
      <p class="modal-text" id="resetDefaultText">
        Möchten Sie alle eingegebenen Zeiten, manuellen Anpassungen und zusätzlichen Pausen für diese Woche
        wirklich auf die Werkseinstellungen zurücksetzen?
      </p>
      <div class="modal-actions">
        <button type="button" class="btn btn-danger" id="btnCancelReset">Abbrechen</button>
        <button type="button" class="btn btn-confirm-danger" id="btnConfirmReset">Ja, zurücksetzen</button>
      </div>
      <div class="modal-sub-actions">
        <button type="button" class="modal-link-btn modal-link-amber" id="btnModalSaveTemplate">Aktuelle Eingaben als Reset speichern</button>
        <div class="modal-sub-right" id="resetTemplateExtraActions" style="display:none">
          <button type="button" class="modal-link-btn modal-link-dim" id="btnConfirmFactoryReset">Werkseinstellungen</button>
          <button type="button" class="modal-link-btn modal-link-rose" id="btnClearResetTemplate">Vorlage löschen</button>
        </div>
      </div>
    </div>
  </div>

  <!-- Beginn überschreiben Modal (beim ersten Kommt am Tag) -->
  <div class="modal-backdrop" id="clockInConfirmModal">
    <div class="modal-box" style="max-width:440px">
      <div class="modal-head">
        <span class="modal-title">Beginn bereits eingetragen</span>
        <button type="button" class="modal-close" id="btnCloseClockInConfirm">&times;</button>
      </div>
      <p class="modal-text" id="clockInConfirmText">
        Für heute ist bereits ein Beginn eingetragen. Soll dieser Wert mit der aktuellen Uhrzeit überschrieben werden oder erhalten bleiben?
      </p>
      <div class="clockin-compare">
        <div class="clockin-compare-col">
          <div class="clockin-compare-label">Bisheriger Beginn</div>
          <div class="clockin-compare-val is-old" id="clockInExistingVal">07:00 Uhr</div>
        </div>
        <div class="clockin-compare-col">
          <div class="clockin-compare-label">Aktuelle Zeit</div>
          <div class="clockin-compare-val is-new" id="clockInNewVal">08:00 Uhr</div>
        </div>
      </div>
      <div class="clockin-modal-stack">
        <button type="button" class="btn btn-clockin-overwrite" id="btnConfirmOverwriteStart">Mit 08:00 Uhr überschreiben</button>
        <button type="button" class="btn btn-clockin-keep" id="btnConfirmKeepStart">07:00 Uhr behalten &amp; starten</button>
        <button type="button" class="btn btn-clockin-cancel" id="btnCancelClockInConfirm">Abbrechen</button>
      </div>
    </div>
  </div>

  <!-- Immer sichtbare Mobile-App Taskleiste unten -->
  <nav class="bottom-taskbar" aria-label="Hauptnavigation">
    <div class="bottom-taskbar-inner">
      <button type="button" class="taskbar-btn active" id="tabBtnDashboard" aria-current="page">
        <svg class="taskbar-icon" viewBox="0 0 24 24" aria-hidden="true">
          <rect x="3" y="3" width="7" height="9" rx="1"></rect>
          <rect x="14" y="3" width="7" height="5" rx="1"></rect>
          <rect x="14" y="12" width="7" height="9" rx="1"></rect>
          <rect x="3" y="16" width="7" height="5" rx="1"></rect>
        </svg>
        <span class="taskbar-label">Dashboard</span>
      </button>
      <button type="button" class="taskbar-btn" id="tabBtnWeekplan">
        <svg class="taskbar-icon" viewBox="0 0 24 24" aria-hidden="true">
          <rect x="3" y="4" width="18" height="18" rx="2"></rect>
          <line x1="16" y1="2" x2="16" y2="6"></line>
          <line x1="8" y1="2" x2="8" y2="6"></line>
          <line x1="3" y1="10" x2="21" y2="10"></line>
          <path d="M8 14h8"></path>
          <path d="M8 18h5"></path>
        </svg>
        <span class="taskbar-label">Wochenplan</span>
      </button>
    </div>
  </nav>

  <!-- Toast -->
  <div class="toast" id="toastBox" role="status" aria-live="polite"></div>

  <script>
    const STORAGE_CONFIG_KEY = 'CHRONO_GRID_STANDALONE_CFG_V1';
    const STORAGE_DAYS_KEY = 'CHRONO_GRID_STANDALONE_DAYS_V1';
    const STORAGE_PUNCH_KEY = 'CHRONO_GRID_STANDALONE_PUNCH_V1';
    const STORAGE_RESET_KEY = 'CHRONO_GRID_STANDALONE_RESET_V1';

    const SEED_CONFIG = ${safeConfigJson};
    const SEED_DAYS = ${safeDaysJson};
    const SEED_PUNCH = ${safePunchJson};
    const SEED_RESET = ${safeResetJson};

    const DEFAULT_WINDOW_START = '06:00';
    const DEFAULT_WINDOW_END = '18:00';
    const MONTHS_DE = [
      'Januar', 'Februar', 'März', 'April', 'Mai', 'Juni',
      'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'
    ];

    const DAY_TEMPLATES = [
      { id: 'mo', name: 'Montag', shortName: 'Mo', isWeekend: false, vacation: false, startTime: '07:00', endTime: '15:30', isManualEnd: false, windowStart: DEFAULT_WINDOW_START, windowEnd: DEFAULT_WINDOW_END },
      { id: 'di', name: 'Dienstag', shortName: 'Di', isWeekend: false, vacation: false, startTime: '07:00', endTime: '15:30', isManualEnd: false, windowStart: DEFAULT_WINDOW_START, windowEnd: DEFAULT_WINDOW_END },
      { id: 'mi', name: 'Mittwoch', shortName: 'Mi', isWeekend: false, vacation: false, startTime: '07:00', endTime: '15:30', isManualEnd: false, windowStart: DEFAULT_WINDOW_START, windowEnd: DEFAULT_WINDOW_END },
      { id: 'do', name: 'Donnerstag', shortName: 'Do', isWeekend: false, vacation: false, startTime: '07:00', endTime: '15:30', isManualEnd: false, windowStart: DEFAULT_WINDOW_START, windowEnd: DEFAULT_WINDOW_END },
      { id: 'fr', name: 'Freitag', shortName: 'Fr', isWeekend: false, vacation: false, startTime: '07:00', endTime: '15:30', isManualEnd: false, windowStart: DEFAULT_WINDOW_START, windowEnd: DEFAULT_WINDOW_END },
      { id: 'sa', name: 'Samstag', shortName: 'Sa', isWeekend: true, vacation: true, startTime: '08:00', endTime: '12:00', isManualEnd: false, windowStart: DEFAULT_WINDOW_START, windowEnd: DEFAULT_WINDOW_END },
      { id: 'so', name: 'Sonntag', shortName: 'So', isWeekend: true, vacation: true, startTime: '08:00', endTime: '12:00', isManualEnd: false, windowStart: DEFAULT_WINDOW_START, windowEnd: DEFAULT_WINDOW_END }
    ];

    function createDefaultBreaks() {
      return [
        { id: 'b1', start: '09:00', end: '09:15' },
        { id: 'b2', start: '12:30', end: '13:00' }
      ];
    }

    function createDefaultDays() {
      return DAY_TEMPLATES.map((tpl) => ({ ...tpl, breaks: createDefaultBreaks() }));
    }

    let config = {
      baseWeeklyTarget: 40,
      overtimeTarget: 0,
      timeDisplayFormat: 'decimal'
    };
    let days = createDefaultDays();
    let punchState = null;
    let activeTab = 'dashboard';

    function getTodayDayIndex(date) {
      const d = date || new Date();
      const jsDay = d.getDay();
      return jsDay === 0 ? 6 : jsDay - 1;
    }

    function getLocalDateKey(date) {
      const d = date || new Date();
      const pad = (n) => String(n).padStart(2, '0');
      return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
    }

    function getCurrentTimeHHMM(date) {
      const d = date || new Date();
      const pad = (n) => String(n).padStart(2, '0');
      return pad(d.getHours()) + ':' + pad(d.getMinutes());
    }

    function formatLiveClock(date) {
      const d = date || new Date();
      const pad = (n) => String(n).padStart(2, '0');
      return pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
    }

    function timeToMinutes(t) {
      if (!t) return 0;
      const parts = t.split(':');
      return (Number(parts[0]) || 0) * 60 + (Number(parts[1]) || 0);
    }

    function minutesToTime(m) {
      const rounded = Math.round(m);
      const pos = ((rounded % 1440) + 1440) % 1440;
      const h = Math.floor(pos / 60);
      const min = pos % 60;
      return String(h).padStart(2, '0') + ':' + String(min).padStart(2, '0');
    }

    function parseFlexibleTimeInput(raw, strictComplete) {
      const trimmed = (raw || '').trim();
      if (!trimmed) return null;

      const sepMatch = trimmed.match(/^(\\d{1,2})\\s*[:.,\\-\\s]\\s*(\\d{1,2})$/);
      if (sepMatch) {
        if (strictComplete && sepMatch[2].length < 2) return null;
        const h = Number(sepMatch[1]);
        const m = Number(sepMatch[2]);
        if (h >= 0 && h <= 23 && m >= 0 && m <= 59) {
          return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
        }
        return null;
      }

      if (/^\\d{1,4}$/.test(trimmed)) {
        if (trimmed.length === 4) {
          const h = Number(trimmed.slice(0, 2));
          const m = Number(trimmed.slice(2, 4));
          if (h >= 0 && h <= 23 && m >= 0 && m <= 59) {
            return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
          }
          return null;
        }
        if (strictComplete) return null;
        if (trimmed.length === 3) {
          const h = Number(trimmed.slice(0, 1));
          const m = Number(trimmed.slice(1, 3));
          if (h >= 0 && h <= 23 && m >= 0 && m <= 59) {
            return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
          }
          return null;
        }
        const h = Number(trimmed);
        if (h >= 0 && h <= 23) {
          return String(h).padStart(2, '0') + ':00';
        }
      }
      return null;
    }

    function stepTimeString(timeStr, deltaMinutes) {
      const base = timeToMinutes(timeStr);
      const clamped = Math.max(0, Math.min(1439, base + deltaMinutes));
      return minutesToTime(clamped);
    }

    function renderTimeInputHtml(opts) {
      const val = opts.value || '';
      const compactCls = opts.compact ? ' is-compact' : '';
      const extraCls = opts.extraClass ? (' ' + opts.extraClass) : '';
      const idAttr = opts.id ? (' id="' + opts.id + '"') : '';
      const breakAttr = opts.breakIdx !== undefined ? (' data-break="' + opts.breakIdx + '"') : '';
      const ariaAttr = opts.ariaLabel ? (' aria-label="' + opts.ariaLabel + '"') : '';
      const disabledAttr = opts.disabled ? ' disabled' : '';
      return \`
        <div class="time-input-wrap">
          <input type="text"\${idAttr} class="time-text-input\${compactCls}\${extraCls}" inputmode="numeric" autocomplete="off" spellcheck="false" maxlength="8" placeholder="00:00" value="\${val}"\${disabledAttr} data-action="\${opts.action}" data-day="\${opts.dayIdx}"\${breakAttr}\${ariaAttr} title="Uhrzeit direkt tippen (z. B. 07:48 oder 0748) · Pfeiltasten ±1 Min. (Shift ±15 Min.)" />
          <input type="time" class="time-picker-native" value="\${val}"\${disabledAttr} tabindex="-1" aria-hidden="true" data-picker-for="\${opts.action}" data-day="\${opts.dayIdx}"\${breakAttr} />
          <button type="button" class="time-picker-btn\${compactCls}" tabindex="-1"\${disabledAttr} data-action="open-picker" title="Uhrzeit über Auswahlfeld wählen" aria-label="Uhrzeit auswählen">
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
          </button>
        </div>
      \`;
    }

    function calculateMergedBreakMinutesInRange(rangeStart, rangeEnd, breaks) {
      if (rangeEnd <= rangeStart || !Array.isArray(breaks) || breaks.length === 0) return 0;
      const clipped = [];
      breaks.forEach((b) => {
        const bs = timeToMinutes(b.start);
        const be = timeToMinutes(b.end);
        if (be > bs) {
          const s = Math.max(rangeStart, bs);
          const e = Math.min(rangeEnd, be);
          if (e > s) clipped.push([s, e]);
        }
      });
      if (clipped.length === 0) return 0;
      clipped.sort((a, b) => a[0] - b[0]);
      let total = 0;
      let curStart = clipped[0][0];
      let curEnd = clipped[0][1];
      for (let i = 1; i < clipped.length; i++) {
        if (clipped[i][0] <= curEnd) {
          curEnd = Math.max(curEnd, clipped[i][1]);
        } else {
          total += curEnd - curStart;
          curStart = clipped[i][0];
          curEnd = clipped[i][1];
        }
      }
      total += curEnd - curStart;
      return total;
    }

    function calculateDayBreakdown(day) {
      if (day.vacation || !day.startTime || !day.endTime) {
        return { grossMinutes: 0, effectiveGrossMinutes: 0, clippedMinutes: 0, breakMinutes: 0, netMinutes: 0 };
      }
      const ws = timeToMinutes(day.startTime);
      const we = timeToMinutes(day.endTime);
      if (we <= ws) {
        return { grossMinutes: 0, effectiveGrossMinutes: 0, clippedMinutes: 0, breakMinutes: 0, netMinutes: 0 };
      }
      const grossMinutes = we - ws;
      const winStart = timeToMinutes(day.windowStart || DEFAULT_WINDOW_START);
      const winEnd = timeToMinutes(day.windowEnd || DEFAULT_WINDOW_END);
      if (winEnd <= winStart) {
        return { grossMinutes, effectiveGrossMinutes: 0, clippedMinutes: grossMinutes, breakMinutes: 0, netMinutes: 0 };
      }
      const effectiveStart = Math.max(ws, winStart);
      const effectiveEnd = Math.min(we, winEnd);
      const effectiveGrossMinutes = Math.max(0, effectiveEnd - effectiveStart);
      const clippedMinutes = Math.max(0, grossMinutes - effectiveGrossMinutes);
      const breakMinutes = calculateMergedBreakMinutesInRange(effectiveStart, effectiveEnd, day.breaks);
      const netMinutes = Math.max(0, effectiveGrossMinutes - breakMinutes);
      return { grossMinutes, effectiveGrossMinutes, clippedMinutes, breakMinutes, netMinutes };
    }

    function calculateDayWorkMinutes(day) {
      return calculateDayBreakdown(day).netMinutes;
    }

    function calculateMaxCountableMinutesForDay(day) {
      if (day.vacation || !day.startTime) return 0;
      const start = timeToMinutes(day.startTime);
      const winStart = timeToMinutes(day.windowStart || DEFAULT_WINDOW_START);
      const winEnd = timeToMinutes(day.windowEnd || DEFAULT_WINDOW_END);
      if (winEnd <= winStart) return 0;
      const effectiveStart = Math.max(start, winStart);
      if (effectiveStart >= winEnd) return 0;
      const breakMins = calculateMergedBreakMinutesInRange(effectiveStart, winEnd, day.breaks);
      return Math.max(0, (winEnd - effectiveStart) - breakMins);
    }

    function calculateEndTimeForRequiredMinutes(day, requiredMinutes) {
      if (!day.startTime || requiredMinutes <= 0) return day.startTime || '15:30';
      const start = timeToMinutes(day.startTime);
      const winStart = timeToMinutes(day.windowStart || DEFAULT_WINDOW_START);
      const winEnd = timeToMinutes(day.windowEnd || DEFAULT_WINDOW_END);
      if (winEnd <= winStart || start >= winEnd) return day.startTime;

      const intervals = (day.breaks || [])
        .map((b) => ({ start: timeToMinutes(b.start), end: timeToMinutes(b.end) }))
        .filter((b) => b.end > b.start);

      let worked = 0;
      let cursor = Math.max(start, winStart);
      while (worked < requiredMinutes && cursor < winEnd) {
        cursor++;
        const inBreak = intervals.some((b) => cursor > b.start && cursor <= b.end);
        if (!inBreak) worked++;
      }
      return minutesToTime(cursor);
    }

    function formatHours(hours) {
      if (config.timeDisplayFormat === 'hours-minutes') {
        const neg = hours < 0;
        const abs = Math.abs(hours);
        const h = Math.floor(abs);
        const m = Math.round((abs - h) * 60);
        return (neg ? '-' : '') + h + 'h ' + String(m).padStart(2, '0') + 'm';
      }
      return hours.toFixed(2) + ' h';
    }

    function normalizeDaysArray(rawList) {
      const defaults = createDefaultDays();
      return defaults.map((defDay, idx) => {
        const existing = rawList[idx];
        if (!existing || typeof existing !== 'object') return defDay;
        return {
          ...defDay,
          ...existing,
          windowStart: existing.windowStart || defDay.windowStart,
          windowEnd: existing.windowEnd || defDay.windowEnd,
          breaks: Array.isArray(existing.breaks) ? existing.breaks : createDefaultBreaks()
        };
      });
    }

    let resetTemplate = null;

    function cloneDaysList(list) {
      return list.map((d) => ({
        ...d,
        breaks: (d.breaks || []).map((b) => ({ ...b }))
      }));
    }

    function loadState() {
      try {
        const savedCfg = localStorage.getItem(STORAGE_CONFIG_KEY);
        if (savedCfg) {
          config = { ...config, ...JSON.parse(savedCfg) };
        } else if (SEED_CONFIG) {
          config = { ...config, ...SEED_CONFIG };
        }
      } catch (e) {}

      try {
        const savedPunch = localStorage.getItem(STORAGE_PUNCH_KEY);
        if (savedPunch) {
          punchState = JSON.parse(savedPunch);
        } else if (SEED_PUNCH) {
          punchState = SEED_PUNCH;
        }
      } catch (e) {}

      try {
        const savedReset = localStorage.getItem(STORAGE_RESET_KEY);
        if (savedReset) {
          const parsedReset = JSON.parse(savedReset);
          if (parsedReset && parsedReset.config && Array.isArray(parsedReset.days) && parsedReset.days.length === 7) {
            resetTemplate = parsedReset;
          }
        } else if (SEED_RESET && SEED_RESET.config && Array.isArray(SEED_RESET.days) && SEED_RESET.days.length === 7) {
          resetTemplate = SEED_RESET;
        }
      } catch (e) {}

      try {
        const savedDays = localStorage.getItem(STORAGE_DAYS_KEY);
        if (savedDays) {
          const parsed = JSON.parse(savedDays);
          if (Array.isArray(parsed) && parsed.length === 7) {
            days = normalizeDaysArray(parsed);
            return;
          }
        } else if (Array.isArray(SEED_DAYS) && SEED_DAYS.length === 7) {
          days = normalizeDaysArray(SEED_DAYS);
          return;
        }
      } catch (e) {}
      days = createDefaultDays();
    }

    function saveState() {
      try {
        localStorage.setItem(STORAGE_CONFIG_KEY, JSON.stringify(config));
        localStorage.setItem(STORAGE_DAYS_KEY, JSON.stringify(days));
        if (punchState) {
          localStorage.setItem(STORAGE_PUNCH_KEY, JSON.stringify(punchState));
        } else {
          localStorage.removeItem(STORAGE_PUNCH_KEY);
        }
        if (resetTemplate) {
          localStorage.setItem(STORAGE_RESET_KEY, JSON.stringify(resetTemplate));
        } else {
          localStorage.removeItem(STORAGE_RESET_KEY);
        }
      } catch (e) {}
    }

    function calculateLiveTodayStatus(day, now) {
      const targetBreakdown = calculateDayBreakdown(day);
      const targetDayMinutes = targetBreakdown.netMinutes;
      if (day.vacation) {
        return {
          workedSoFarMinutes: 0,
          targetDayMinutes: 0,
          remainingUntilEndMinutes: 0,
          progressPercent: 0,
          isCurrentlyInBreak: false,
          isOutsideWindow: false
        };
      }
      const nowMinutes = now.getHours() * 60 + now.getMinutes();
      const winStart = timeToMinutes(day.windowStart || DEFAULT_WINDOW_START);
      const winEnd = timeToMinutes(day.windowEnd || DEFAULT_WINDOW_END);
      const isOutsideWindow = nowMinutes < winStart || nowMinutes >= winEnd;
      const isCurrentlyInBreak = (day.breaks || []).some((b) => {
        const bs = timeToMinutes(b.start);
        const be = timeToMinutes(b.end);
        return be > bs && nowMinutes >= bs && nowMinutes < be;
      });
      let workedSoFarMinutes;
      if (day.isManualEnd) {
        workedSoFarMinutes = targetDayMinutes;
      } else {
        const liveSnap = { ...day, endTime: getCurrentTimeHHMM(now) };
        workedSoFarMinutes = calculateDayBreakdown(liveSnap).netMinutes;
      }
      const remainingUntilEndMinutes = Math.max(0, targetDayMinutes - workedSoFarMinutes);
      const progressPercent = targetDayMinutes > 0
        ? Math.min(100, Math.round((workedSoFarMinutes / targetDayMinutes) * 100))
        : 0;
      return {
        workedSoFarMinutes,
        targetDayMinutes,
        remainingUntilEndMinutes,
        progressPercent,
        isCurrentlyInBreak,
        isOutsideWindow
      };
    }

    function updateCascade() {
      const weekdayVacations = days.filter((d) => !d.isWeekend && d.vacation).length;
      const vacationReduction = weekdayVacations * (config.baseWeeklyTarget / 5);
      const netTargetMinutes = Math.max(
        0,
        Math.round((config.baseWeeklyTarget + config.overtimeTarget - vacationReduction) * 60)
      );

      let fixedMinutes = 0;
      days.forEach((d) => {
        if (!d.vacation && d.isManualEnd) {
          fixedMinutes += calculateDayWorkMinutes(d);
        }
      });

      let unassigned = [];
      days.forEach((d, idx) => {
        if (!d.vacation && !d.isManualEnd) unassigned.push(idx);
      });
      if (unassigned.length === 0) return;

      let remainingMinutes = Math.max(0, netTargetMinutes - fixedMinutes);

      while (unassigned.length > 0) {
        const shareMinutes = remainingMinutes / unassigned.length;
        const capped = unassigned.filter((idx) => calculateMaxCountableMinutesForDay(days[idx]) < shareMinutes - 1e-6);

        if (capped.length === 0) {
          const baseShare = Math.floor(remainingMinutes / unassigned.length);
          let extra = remainingMinutes - baseShare * unassigned.length;
          unassigned.forEach((idx) => {
            const need = baseShare + (extra > 0 ? 1 : 0);
            if (extra > 0) extra--;
            days[idx].endTime = calculateEndTimeForRequiredMinutes(days[idx], need);
          });
          break;
        }

        capped.forEach((idx) => {
          const d = days[idx];
          const maxMins = calculateMaxCountableMinutesForDay(d);
          const startMin = timeToMinutes(d.startTime);
          const winStart = timeToMinutes(d.windowStart || DEFAULT_WINDOW_START);
          const winEnd = timeToMinutes(d.windowEnd || DEFAULT_WINDOW_END);
          d.endTime = (winEnd <= winStart || startMin >= winEnd) ? d.startTime : minutesToTime(winEnd);
          remainingMinutes = Math.max(0, remainingMinutes - maxMins);
        });

        unassigned = unassigned.filter((idx) => !capped.includes(idx));
      }
    }

    function getSummary() {
      const weekdayVacationCount = days.filter((d) => !d.isWeekend && d.vacation).length;
      const vacationReductionHours = weekdayVacationCount * (config.baseWeeklyTarget / 5);
      const netWeeklyTargetHours = Math.max(0, config.baseWeeklyTarget + config.overtimeTarget - vacationReductionHours);
      const netWeeklyTargetMinutes = Math.round(netWeeklyTargetHours * 60);

      let totalWorkedMinutes = 0;
      let completedWorkdaysCount = 0;
      let activeWorkdaysCount = 0;
      days.forEach((d) => {
        if (!d.vacation) {
          activeWorkdaysCount++;
          const mins = calculateDayWorkMinutes(d);
          totalWorkedMinutes += mins;
          if (mins > 0 && d.isManualEnd) completedWorkdaysCount++;
        }
      });

      const totalWorkedHours = totalWorkedMinutes / 60;
      const remainingMinutes = Math.max(0, netWeeklyTargetMinutes - totalWorkedMinutes);
      const remainingHours = remainingMinutes / 60;
      const balanceMinutes = totalWorkedMinutes - netWeeklyTargetMinutes;
      const balanceHours = balanceMinutes / 60;
      const progressPercent = netWeeklyTargetMinutes > 0
        ? Math.min(100, Math.round((totalWorkedMinutes / netWeeklyTargetMinutes) * 100))
        : 100;

      return {
        weekdayVacationCount,
        vacationReductionHours,
        netWeeklyTargetHours,
        totalWorkedHours,
        remainingHours,
        balanceMinutes,
        balanceHours,
        completedWorkdaysCount,
        activeWorkdaysCount,
        progressPercent
      };
    }

    function updateHeaderAndSummaryUI() {
      const s = getSummary();

      const baseInput = document.getElementById('baseWeeklyTarget');
      if (baseInput && document.activeElement !== baseInput) {
        baseInput.value = config.baseWeeklyTarget;
      }
      const otInput = document.getElementById('overtimeTarget');
      if (otInput && document.activeElement !== otInput) {
        otInput.value = config.overtimeTarget;
      }
      document.getElementById('btnToggleFormat').textContent =
        config.timeDisplayFormat === 'decimal' ? 'Dezimal' : 'h:m';
      const mobFmtBtn = document.getElementById('btnToggleFormatMobile');
      if (mobFmtBtn) {
        mobFmtBtn.textContent = config.timeDisplayFormat === 'decimal' ? 'Dez.' : 'h:m';
      }

      document.querySelectorAll('.preset-btn').forEach((btn) => {
        btn.classList.toggle('active', Number(btn.dataset.preset) === Number(config.baseWeeklyTarget));
      });

      document.getElementById('effectiveTargetText').textContent = formatHours(s.netWeeklyTargetHours);
      document.getElementById('effectiveVacationSub').textContent =
        s.weekdayVacationCount > 0 ? '(-' + formatHours(s.vacationReductionHours) + ' Urlaub)' : '';

      document.getElementById('progressPercent').textContent = s.progressPercent + '%';
      document.getElementById('progressFill').style.width = s.progressPercent + '%';

      document.getElementById('statWorked').textContent = formatHours(s.totalWorkedHours);
      document.getElementById('statWorkedNote').textContent =
        s.completedWorkdaysCount + ' von ' + s.activeWorkdaysCount + ' Arbeitstagen erfasst';

      document.getElementById('statRemaining').textContent = formatHours(s.remainingHours);
      document.getElementById('statRemainingNote').textContent =
        s.remainingHours > 0 ? 'Wird auf offene Tage verteilt' : 'Sollzeit vollständig erreicht!';

      const balEl = document.getElementById('statBalance');
      balEl.textContent = (s.balanceMinutes > 0 ? '+' : '') + formatHours(s.balanceHours);
      balEl.className = 'stat-value ' + (s.balanceMinutes >= 0 ? 'val-green' : 'val-magenta');
      document.getElementById('statBalanceNote').textContent =
        s.balanceMinutes >= 0 ? 'Im Plus / Zielzeit erreicht' : 'Verbleibende Arbeitszeit';

      const fixedCount = days.filter((d) => !d.vacation && d.isManualEnd).length;
      const autoCount = days.filter((d) => !d.vacation && !d.isManualEnd).length;
      document.getElementById('sectionMeta').textContent =
        fixedCount + ' fixiert · ' + autoCount + ' auto-berechnet';
    }

    function updateDynamicDayOutputs() {
      const vacDeduct = (config.baseWeeklyTarget / 5).toFixed(1);
      days.forEach((day, idx) => {
        const endInput = document.getElementById('end-' + idx);
        if (endInput && document.activeElement !== endInput) {
          endInput.value = day.endTime;
          endInput.classList.toggle('is-suggested', !day.isManualEnd);
          endInput.classList.remove('is-invalid');
          const endWrap = endInput.parentElement;
          const nativePicker = endWrap && endWrap.querySelector('.time-picker-native');
          if (nativePicker) nativePicker.value = day.endTime;
        }

        const endModeSlot = document.getElementById('endmode-' + idx);
        if (endModeSlot) {
          const wantManual = Boolean(day.isManualEnd);
          const hasBtn = Boolean(endModeSlot.querySelector('.btn-reset-auto'));
          if (wantManual && !hasBtn) {
            endModeSlot.innerHTML = '<button type="button" class="btn-reset-auto" ' + (day.vacation ? 'disabled' : '') + ' data-action="reset-auto" data-day="' + idx + '" title="Zurück zum automatischen Vorschlag">↺ Auto</button>';
          } else if (!wantManual && hasBtn) {
            endModeSlot.innerHTML = '<span class="auto-hint">(Auto-Vorschlag)</span>';
          }
        }

        const dayStatusEl = document.getElementById('daystatus-' + idx);
        if (dayStatusEl && !day.vacation && !day.isWeekend) {
          dayStatusEl.textContent = day.isManualEnd ? 'Fixierte Arbeitszeit' : 'Auto-Horizon aktiv';
        }

        // Update break chip durations/validity in-place without re-rendering DOM
        if (Array.isArray(day.breaks)) {
          day.breaks.forEach((b, bIdx) => {
            const chip = document.getElementById('brkchip-' + idx + '-' + bIdx);
            const durEl = document.getElementById('brkdur-' + idx + '-' + bIdx);
            if (!chip || !durEl) return;
            const dur = Math.max(0, timeToMinutes(b.end) - timeToMinutes(b.start));
            const invalid = timeToMinutes(b.end) <= timeToMinutes(b.start);
            chip.classList.toggle('invalid', invalid);
            durEl.classList.toggle('invalid', invalid);
            durEl.textContent = invalid ? '!' : (dur + 'm');
          });
        }

        const netEl = document.getElementById('net-' + idx);
        const subEl = document.getElementById('netsub-' + idx);
        const brkEl = document.getElementById('brkded-' + idx);
        const winBox = document.getElementById('winbox-' + idx);
        const winNote = document.getElementById('winnote-' + idx);
        if (!netEl) return;

        const winStart = day.windowStart || DEFAULT_WINDOW_START;
        const winEnd = day.windowEnd || DEFAULT_WINDOW_END;
        const isWinInvalid = timeToMinutes(winEnd) <= timeToMinutes(winStart);

        if (day.vacation) {
          netEl.textContent = day.isWeekend ? 'FREI' : 'URLAUB (-' + vacDeduct + 'h)';
          netEl.className = 'net-value' + (day.isWeekend ? '' : ' is-rose');
          if (subEl) subEl.textContent = '';
          if (brkEl) brkEl.textContent = '';
          if (winBox) winBox.classList.remove('invalid');
          if (winNote) {
            winNote.textContent = '· Nur Zeit in diesem Fenster wird gezählt';
            winNote.className = 'window-note';
          }
        } else {
          const b = calculateDayBreakdown(day);
          netEl.textContent = formatHours(b.netMinutes / 60);
          netEl.className = 'net-value';
          if (subEl) {
            subEl.textContent =
              Math.floor(b.grossMinutes / 60) + 'h ' + (b.grossMinutes % 60) + 'm brutto' +
              (b.breakMinutes > 0 ? ' · ' + b.breakMinutes + 'm Pause' : '') +
              (b.clippedMinutes > 0 ? ' · ' + b.clippedMinutes + 'm außerhalb Bereich' : '');
          }
          if (brkEl) {
            brkEl.textContent = b.breakMinutes > 0 ? '· ' + b.breakMinutes + ' Min. abgezogen' : '';
          }
          if (winBox) winBox.classList.toggle('invalid', isWinInvalid);
          if (winNote) {
            if (isWinInvalid) {
              winNote.textContent = '· Ende muss nach Beginn liegen';
              winNote.className = 'window-note err';
            } else if (b.clippedMinutes > 0) {
              winNote.textContent = '· ' + b.clippedMinutes + ' Min. außerhalb (nicht berechnet)';
              winNote.className = 'window-note warn';
            } else {
              winNote.textContent = '· Nur Zeit in diesem Fenster wird gezählt';
              winNote.className = 'window-note';
            }
          }
        }
      });
    }

    function renderDays() {
      updateCascade();
      const list = document.getElementById('daysList');
      list.innerHTML = '';
      const vacDeduct = (config.baseWeeklyTarget / 5).toFixed(1);

      days.forEach((day, idx) => {
        const card = document.createElement('article');
        card.id = 'day-card-' + day.id;
        card.className = 'day-card day-' + day.id + (day.vacation ? ' is-vacation' : '');

        let statusHtml = '';
        if (day.vacation) {
          statusHtml = day.isWeekend
            ? '<span class="day-status is-accent" id="daystatus-' + idx + '">Frei · Wochenende</span>'
            : '<span class="day-status is-rose" id="daystatus-' + idx + '">Urlaub · -' + vacDeduct + 'h</span>';
        } else if (day.isWeekend) {
          statusHtml = '<span class="day-status is-emerald" id="daystatus-' + idx + '">Wochenende aktiv</span>';
        } else {
          statusHtml = '<span class="day-status" id="daystatus-' + idx + '">' + (day.isManualEnd ? 'Fixierte Arbeitszeit' : 'Auto-Horizon aktiv') + '</span>';
        }

        const breaksHtml = (day.breaks && day.breaks.length > 0)
          ? day.breaks.map((b, bIdx) => {
              const dur = Math.max(0, timeToMinutes(b.end) - timeToMinutes(b.start));
              const invalid = timeToMinutes(b.end) <= timeToMinutes(b.start);
              return \`
                <div class="break-chip \${invalid ? 'invalid' : ''}" id="brkchip-\${idx}-\${bIdx}">
                  <span class="break-idx">P\${bIdx + 1}</span>
                  \${renderTimeInputHtml({ value: b.start, disabled: day.vacation, compact: true, action: 'break-start', dayIdx: idx, breakIdx: bIdx, ariaLabel: day.name + ' Pause ' + (bIdx + 1) + ' Beginn' })}
                  <span class="break-sep">bis</span>
                  \${renderTimeInputHtml({ value: b.end, disabled: day.vacation, compact: true, action: 'break-end', dayIdx: idx, breakIdx: bIdx, ariaLabel: day.name + ' Pause ' + (bIdx + 1) + ' Ende' })}
                  <span class="break-dur \${invalid ? 'invalid' : ''}" id="brkdur-\${idx}-\${bIdx}">\${invalid ? '!' : dur + 'm'}</span>
                  <button type="button" class="btn-del-break" \${day.vacation ? 'disabled' : ''} data-action="del-break" data-day="\${idx}" data-break="\${bIdx}" title="Pause löschen">&times;</button>
                </div>
              \`;
            }).join('')
          : '<span class="empty-breaks">Keine Pausen eingetragen. Volle Anwesenheitszeit wird als Arbeitszeit gerechnet.</span>';

        card.innerHTML = \`
          <div class="day-header">
            <div class="day-title-group">
              <span class="day-short">\${day.shortName}</span>
              <span class="day-name">\${day.name}</span>
              \${statusHtml}
            </div>
            <label class="vacation-toggle">
              <input type="checkbox" \${day.vacation ? 'checked' : ''} data-action="vacation" data-day="\${idx}" />
              <span>\${day.isWeekend ? 'Urlaub / Frei' : 'Urlaub (-1/5 Soll)'}</span>
            </label>
          </div>

          <div class="core-grid">
            <div class="field">
              <label>Beginn</label>
              \${renderTimeInputHtml({ value: day.startTime, disabled: day.vacation, action: 'start', dayIdx: idx, ariaLabel: day.name + ' Arbeitsbeginn' })}
            </div>

            <div class="field">
              <div class="field-label-row">
                <label>Ende</label>
                <span id="endmode-\${idx}">\${day.isManualEnd
                  ? '<button type="button" class="btn-reset-auto" ' + (day.vacation ? 'disabled' : '') + ' data-action="reset-auto" data-day="' + idx + '" title="Zurück zum automatischen Vorschlag">↺ Auto</button>'
                  : '<span class="auto-hint">(Auto-Vorschlag)</span>'}</span>
              </div>
              \${renderTimeInputHtml({ id: 'end-' + idx, value: day.endTime, disabled: day.vacation, extraClass: !day.isManualEnd ? 'is-suggested' : '', action: 'end', dayIdx: idx, ariaLabel: day.name + ' Arbeitsende' })}
            </div>

            <div class="field net-wrap">
              <label>Geleistet (Netto)</label>
              <div class="net-value" id="net-\${idx}">0.00 h</div>
              <div class="net-sub" id="netsub-\${idx}"></div>
            </div>
          </div>

          <div class="window-box" id="winbox-\${idx}">
            <div class="window-left">
              <span class="window-title">Arbeitszeitbereich</span>
              <span class="window-note" id="winnote-\${idx}">· Nur Zeit in diesem Fenster wird gezählt</span>
            </div>
            <div class="window-inputs">
              \${renderTimeInputHtml({ value: day.windowStart || DEFAULT_WINDOW_START, disabled: day.vacation, compact: true, action: 'win-start', dayIdx: idx, ariaLabel: day.name + ' Arbeitszeitbereich Beginn' })}
              <span class="break-sep">bis</span>
              \${renderTimeInputHtml({ value: day.windowEnd || DEFAULT_WINDOW_END, disabled: day.vacation, compact: true, action: 'win-end', dayIdx: idx, ariaLabel: day.name + ' Arbeitszeitbereich Ende' })}
            </div>
          </div>

          <div class="breaks-box">
            <div class="breaks-head">
              <div>
                <span class="breaks-title">Pausenzeiten</span>
                <span class="breaks-deducted" id="brkded-\${idx}"></span>
              </div>
              <button type="button" class="btn-add-break" \${day.vacation ? 'disabled' : ''} data-action="add-break" data-day="\${idx}">+ Pause hinzufügen</button>
            </div>
            <div class="breaks-list">\${breaksHtml}</div>
          </div>
        \`;
        list.appendChild(card);
      });

      updateDynamicDayOutputs();
      updateHeaderAndSummaryUI();
      if (activeTab === 'dashboard') {
        renderDashboard();
      }
      saveState();
    }

    let saveStateTimer = null;
    function scheduleSaveState() {
      if (saveStateTimer) clearTimeout(saveStateTimer);
      saveStateTimer = setTimeout(() => {
        saveStateTimer = null;
        saveState();
      }, 200);
    }
    window.addEventListener('beforeunload', () => {
      if (saveStateTimer) {
        clearTimeout(saveStateTimer);
        saveStateTimer = null;
        saveState();
      }
    });

    function refreshValuesWithoutRerender(immediateSave) {
      updateCascade();
      updateDynamicDayOutputs();
      updateHeaderAndSummaryUI();
      if (activeTab === 'dashboard') {
        renderDashboard();
      }
      if (immediateSave) {
        if (saveStateTimer) { clearTimeout(saveStateTimer); saveStateTimer = null; }
        saveState();
      } else {
        scheduleSaveState();
      }
    }

    function getStandardDayTargetMinutes(day) {
      if (day.vacation || day.isWeekend) return 0;
      return Math.round((Math.max(0, config.baseWeeklyTarget) / 5) * 60);
    }

    function calculateDayOvertimeMinutes(day) {
      if (day.vacation) return 0;
      return calculateDayBreakdown(day).netMinutes - getStandardDayTargetMinutes(day);
    }

    function formatSignedMinutes(deltaMinutes) {
      const rounded = Math.round(deltaMinutes);
      const abs = Math.abs(rounded);
      const sign = rounded > 0 ? '+' : rounded < 0 ? '-' : '±';
      if (config.timeDisplayFormat === 'hours-minutes') {
        const h = Math.floor(abs / 60);
        const m = abs % 60;
        return sign + h + 'h ' + String(m).padStart(2, '0') + 'm';
      }
      return sign + (abs / 60).toFixed(2) + ' h';
    }

    function renderDashboard() {
      const now = new Date();
      const todayIdx = getTodayDayIndex(now);
      const todayDay = days[todayIdx] || days[0];
      const todayDateKey = getLocalDateKey(now);
      const s = getSummary();
      const live = calculateLiveTodayStatus(todayDay, now);
      const todayBreak = calculateDayBreakdown(todayDay);
      const standardDayHours = Math.max(1, config.baseWeeklyTarget / 5);
      const todayStandardTargetMinutes = getStandardDayTargetMinutes(todayDay);
      const todayOvertimeMinutes = live.workedSoFarMinutes - todayStandardTargetMinutes;
      const showTodayFinalOvertime = !todayDay.vacation && todayDay.isManualEnd;
      const showTodayLiveOvertime = !todayDay.vacation && !todayDay.isManualEnd && todayOvertimeMinutes > 0;
      const todayDeltaClass = todayOvertimeMinutes > 0 ? 'delta-pos' : (todayOvertimeMinutes < 0 ? 'delta-neg' : 'delta-zero');

      const heroCard = document.getElementById('dashHeroCard');
      if (heroCard) {
        heroCard.className = 'day-card day-' + todayDay.id + ' dash-hero';
      }

      document.getElementById('dashDate').textContent =
        todayDay.name + ', ' + now.getDate() + '. ' + MONTHS_DE[now.getMonth()] + ' ' + now.getFullYear();
      document.getElementById('dashClock').textContent = formatLiveClock(now);

      const isPunchFromToday = Boolean(punchState && punchState.dateKey === todayDateKey && punchState.dayId === todayDay.id);
      const isClockedInActive = Boolean(isPunchFromToday && punchState.checkedInAt && !punchState.checkedOutAt && !todayDay.vacation);
      const isClockedOutToday = Boolean(isPunchFromToday && punchState.checkedOutAt && !todayDay.vacation);

      const stampInBtn = document.getElementById('btnStampIn');
      const stampOutBtn = document.getElementById('btnStampOut');
      if (stampInBtn) {
        stampInBtn.disabled = isClockedInActive;
        stampInBtn.title = isClockedInActive
          ? 'Bereits eingestempelt – zuerst Geht drücken'
          : isClockedOutToday
            ? 'Wieder einstempeln und Abwesenheit als Pause eintragen'
            : 'Arbeitsbeginn jetzt stempeln';
      }
      if (stampOutBtn) {
        stampOutBtn.disabled = isClockedOutToday;
        stampOutBtn.title = isClockedOutToday
          ? 'Bereits ausgestempelt – zum Weiterarbeiten Kommt drücken'
          : 'Jetzt ausstempeln (Pause oder Feierabend)';
      }

      let statusText = 'Bereit für Kommt';
      let statusTone = '';
      if (todayDay.vacation) {
        statusText = todayDay.isWeekend ? 'Heute als Frei / Wochenende markiert' : 'Heute als Urlaub markiert';
        statusTone = 'tone-rose';
      } else if (isClockedOutToday) {
        statusText = 'Geht um ' + punchState.checkedOutAt + ' Uhr (Beginn ' + todayDay.startTime + ' Uhr) · Erneutes Kommt ergänzt Pause';
        statusTone = 'tone-emerald';
      } else if (isClockedInActive) {
        if (live.isOutsideWindow) {
          statusText = 'Kommt seit ' + punchState.checkedInAt + ' Uhr · Aktuell außerhalb Arbeitszeitbereich';
          statusTone = 'tone-amber';
        } else if (live.isCurrentlyInBreak) {
          statusText = 'Kommt seit ' + punchState.checkedInAt + ' Uhr · Aktuell in Pausenzeit';
          statusTone = 'tone-amber';
        } else {
          statusText = 'Kommt seit ' + punchState.checkedInAt + ' Uhr · Zeiterfassung läuft';
          statusTone = 'tone-cyan';
        }
      } else if (todayDay.isManualEnd) {
        statusText = 'Heutige Zeit manuell fixiert (' + todayDay.startTime + ' – ' + todayDay.endTime + ')';
        statusTone = 'tone-emerald';
      }
      const statusEl = document.getElementById('dashStatus');
      statusEl.textContent = statusText;
      statusEl.className = 'dash-status ' + statusTone;

      const progWrap = document.getElementById('dashTodayProgressWrap');
      progWrap.style.display = todayDay.vacation ? 'none' : '';
      if (!todayDay.vacation) {
        document.getElementById('dashTodayProgressLabel').textContent = 'Tagesfortschritt (' + todayDay.name + ')';
        const progTextEl = document.getElementById('dashTodayProgressText');
        const baseProg = formatHours(live.workedSoFarMinutes / 60) + ' / ' + formatHours(live.targetDayMinutes / 60) + ' (' + live.progressPercent + '%)';
        if (showTodayFinalOvertime || showTodayLiveOvertime) {
          progTextEl.innerHTML = baseProg + ' <span class="' + todayDeltaClass + '">· ' + formatSignedMinutes(todayOvertimeMinutes) + '</span>';
        } else {
          progTextEl.textContent = baseProg;
        }
        document.getElementById('dashTodayProgressFill').style.width = Math.min(100, live.progressPercent) + '%';
      }

      document.getElementById('dashTodayWorked').textContent =
        todayDay.vacation ? '—' : formatHours(live.workedSoFarMinutes / 60);
      const workedSubEl = document.getElementById('dashTodayWorkedSub');
      if (showTodayFinalOvertime) {
        workedSubEl.className = 'dash-metric-sub ' + todayDeltaClass;
        const deltaWord = todayOvertimeMinutes > 0
          ? (todayDay.isWeekend ? 'Überzeit (WE)' : 'Überzeit')
          : (todayOvertimeMinutes < 0 ? 'Minuszeit' : 'Im Soll');
        const sollNote = !todayDay.isWeekend
          ? ' <span class="dash-metric-sub-dim">(Soll ' + formatHours(todayStandardTargetMinutes / 60) + ')</span>'
          : '';
        workedSubEl.innerHTML = formatSignedMinutes(todayOvertimeMinutes) + ' ' + deltaWord + sollNote;
      } else if (showTodayLiveOvertime) {
        workedSubEl.className = 'dash-metric-sub delta-pos';
        workedSubEl.textContent = 'Live ' + formatSignedMinutes(todayOvertimeMinutes) + ' Überzeit';
      } else {
        workedSubEl.className = 'dash-metric-sub';
        workedSubEl.textContent = todayDay.vacation
          ? (todayDay.isWeekend ? 'Wochenende / Frei' : 'Urlaubstag')
          : 'Live bis jetzt (Netto)';
      }

      document.getElementById('dashTodayTargetEnd').textContent =
        todayDay.vacation ? '—' : (todayDay.endTime + ' Uhr');
      document.getElementById('dashTodayTargetEndSub').textContent = todayDay.vacation
        ? 'Kein Soll heute'
        : todayDay.isManualEnd
          ? 'Manuell fixiert'
          : (live.remainingUntilEndMinutes > 0
              ? 'Noch ' + formatHours(live.remainingUntilEndMinutes / 60) + ' offen'
              : 'Tagesziel erreicht');

      document.getElementById('dashTodayRange').textContent =
        todayDay.vacation ? 'Frei' : (todayDay.startTime + ' – ' + todayDay.endTime);
      document.getElementById('dashTodayWindowSub').textContent =
        'Rahmen: ' + (todayDay.windowStart || DEFAULT_WINDOW_START) + '–' + (todayDay.windowEnd || DEFAULT_WINDOW_END);

      const breakCount = (todayDay.breaks || []).length;
      document.getElementById('dashTodayBreaks').textContent =
        todayDay.vacation ? '—' : (todayBreak.breakMinutes + ' Min.');
      document.getElementById('dashTodayBreaksSub').textContent =
        breakCount + ' ' + (breakCount === 1 ? 'Pause' : 'Pausen') + ' konfiguriert';

      // Weekly Summary in Dashboard
      document.getElementById('dashWeekProgressPct').textContent = s.progressPercent + '%';
      document.getElementById('dashWeekProgressFill').style.width = s.progressPercent + '%';

      document.getElementById('dashWeekTarget').textContent = formatHours(s.netWeeklyTargetHours);
      document.getElementById('dashWeekTargetSub').textContent =
        'Basis ' + config.baseWeeklyTarget + 'h' +
        (config.overtimeTarget !== 0 ? ' · ÜS ' + (config.overtimeTarget > 0 ? '+' : '') + config.overtimeTarget + 'h' : '') +
        (s.weekdayVacationCount > 0 ? ' · -' + s.vacationReductionHours.toFixed(1) + 'h Urlaub' : '');

      document.getElementById('dashWeekWorked').textContent = formatHours(s.totalWorkedHours);
      document.getElementById('dashWeekWorkedSub').textContent =
        s.completedWorkdaysCount + ' von ' + s.activeWorkdaysCount + ' Tagen fixiert';

      document.getElementById('dashWeekRemaining').textContent = formatHours(s.remainingHours);
      document.getElementById('dashWeekRemainingSub').textContent =
        s.remainingHours > 0 ? 'Auf offene Tage verteilt' : 'Wochensoll erreicht';

      const dashBal = document.getElementById('dashWeekBalance');
      dashBal.textContent = (s.balanceHours > 0 ? '+' : '') + formatHours(s.balanceHours);
      dashBal.className = 'dash-metric-value ' + (s.balanceHours >= 0 ? 'val-green' : 'val-magenta');
      document.getElementById('dashWeekBalanceSub').textContent =
        s.balanceHours >= 0 ? 'Im Plus / Ziel erreicht' : 'Unter Wochensoll';

      // 7-Day Strip
      const strip = document.getElementById('dashWeekStrip');
      strip.innerHTML = days.map((d, idx) => {
        const isToday = idx === todayIdx;
        const hrs = calculateDayWorkMinutes(d) / 60;
        const pct = d.vacation ? 0 : Math.min(100, Math.round((hrs / standardDayHours) * 100));
        const tag = isToday
          ? '<span class="day-tile-tag is-today">Heute</span>'
          : '<span class="day-tile-tag">' + (d.vacation ? (d.isWeekend ? 'Frei' : 'Urlaub') : (d.isManualEnd ? 'Fix' : 'Auto')) + '</span>';
        const val = d.vacation ? (d.isWeekend ? 'Frei' : 'Urlaub') : formatHours(hrs);
        const range = d.vacation ? '—' : (d.startTime + '–' + d.endTime);
        let deltaHtml = '';
        if (!d.vacation && d.isManualEnd) {
          const deltaMin = calculateDayOvertimeMinutes(d);
          const deltaCls = deltaMin > 0 ? 'delta-pos' : (deltaMin < 0 ? 'delta-neg' : 'delta-zero');
          const deltaLbl = deltaMin > 0 ? 'Überzeit' : (deltaMin < 0 ? 'Minus' : 'Im Soll');
          const deltaTitle = d.isWeekend
            ? 'Überzeit (Wochenende)'
            : 'Tages-Saldo gegenüber ' + formatHours(getStandardDayTargetMinutes(d) / 60) + ' Standard-Tagessoll';
          deltaHtml = \`
            <div class="day-tile-delta \${deltaCls}" title="\${deltaTitle}">
              <span class="day-tile-delta-label">\${deltaLbl}</span>
              <span class="day-tile-delta-val">\${formatSignedMinutes(deltaMin)}</span>
            </div>
          \`;
        }
        return \`
          <button type="button" class="day-tile day-\${d.id} \${d.vacation ? 'is-vacation' : ''} \${isToday ? 'is-today' : ''}" data-open-day="\${d.id}">
            <div class="day-tile-top">
              <span class="day-tile-short">\${d.shortName}</span>
              \${tag}
            </div>
            <div>
              <div class="day-tile-val \${d.vacation ? 'is-dim' : ''}">\${val}</div>
              <div class="day-tile-range">\${range}</div>
              \${deltaHtml}
            </div>
            <div class="day-tile-bar"><div class="day-tile-fill" style="width:\${pct}%"></div></div>
          </button>
        \`;
      }).join('');
    }

    function switchTab(tab, scrollDayId) {
      activeTab = tab;
      const isDash = tab === 'dashboard';
      document.getElementById('tabDashboard').style.display = isDash ? '' : 'none';
      document.getElementById('tabWeekplan').style.display = isDash ? 'none' : '';
      const dashBtn = document.getElementById('tabBtnDashboard');
      const weekBtn = document.getElementById('tabBtnWeekplan');
      dashBtn.classList.toggle('active', isDash);
      weekBtn.classList.toggle('active', !isDash);
      if (isDash) {
        dashBtn.setAttribute('aria-current', 'page');
        weekBtn.removeAttribute('aria-current');
        renderDashboard();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        weekBtn.setAttribute('aria-current', 'page');
        dashBtn.removeAttribute('aria-current');
        if (scrollDayId) {
          setTimeout(() => {
            const el = document.getElementById('day-card-' + scrollDayId);
            if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }, 60);
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }
    }

    function handleClockIn() {
      const now = new Date();
      const todayIdx = getTodayDayIndex(now);
      const timeStr = getCurrentTimeHHMM(now);
      const dateKey = getLocalDateKey(now);
      const d = days[todayIdx];
      if (!d) return;

      const isPunchFromToday = Boolean(punchState && punchState.dateKey === dateKey && punchState.dayId === d.id);

      // Guard: bereits eingestempelt
      if (isPunchFromToday && punchState.checkedInAt && !punchState.checkedOutAt && !d.vacation) {
        return;
      }

      // Rückkehr am selben Tag nach Geht -> Startzeit beibehalten & Abwesenheit als Pause einfügen
      if (isPunchFromToday && punchState.checkedOutAt && !d.vacation) {
        const absenceStart = punchState.checkedOutAt;
        const absenceMinutes = timeToMinutes(timeStr) - timeToMinutes(absenceStart);

        d.vacation = false;
        d.isManualEnd = false;
        if (!Array.isArray(d.breaks)) d.breaks = [];

        if (absenceMinutes > 0) {
          d.breaks.push({
            id: 'b_stamp_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
            start: absenceStart,
            end: timeStr
          });
          d.breaks.sort((a, b) => {
            const diff = timeToMinutes(a.start) - timeToMinutes(b.start);
            return diff !== 0 ? diff : timeToMinutes(a.end) - timeToMinutes(b.end);
          });
        }

        punchState = {
          dateKey,
          dayId: d.id,
          checkedInAt: punchState.checkedInAt || d.startTime || timeStr,
          checkedOutAt: null
        };
        renderDays();
        if (absenceMinutes > 0) {
          showToast('Kommt (' + d.name + ', ' + timeStr + ' Uhr) · Abwesenheit ' + absenceStart + '–' + timeStr + ' (' + absenceMinutes + ' Min.) als Pause ergänzt', false);
        } else {
          showToast('Kommt (' + d.name + ', ' + timeStr + ' Uhr) · Zeiterfassung läuft weiter (Abwesenheit < 1 Min.)', false);
        }
        return;
      }

      // Erstes Kommt am Tag: nachfragen, wenn bereits ein Beginn eingetragen ist
      const existingStart = (d.startTime || '').trim();
      if (existingStart && existingStart !== timeStr) {
        openClockInConfirmModal({
          dayIndex: todayIdx,
          dayId: d.id,
          dayName: d.name,
          dateKey,
          existingStart,
          newTime: timeStr
        });
        return;
      }

      d.vacation = false;
      d.startTime = timeStr;
      d.isManualEnd = false;
      punchState = {
        dateKey,
        dayId: d.id,
        checkedInAt: timeStr,
        checkedOutAt: null
      };
      renderDays();
      showToast('Kommt: ' + d.name + ' um ' + timeStr + ' Uhr', false);
    }

    let pendingClockIn = null;
    const clockInConfirmModal = document.getElementById('clockInConfirmModal');

    function closeClockInConfirmModal() {
      pendingClockIn = null;
      clockInConfirmModal.classList.remove('open');
    }

    function openClockInConfirmModal(payload) {
      pendingClockIn = payload;
      document.getElementById('clockInConfirmText').textContent =
        'Für ' + payload.dayName + ' ist bereits ein Beginn eingetragen. Soll dieser Wert mit der aktuellen Uhrzeit überschrieben werden oder erhalten bleiben?';
      document.getElementById('clockInExistingVal').textContent = payload.existingStart + ' Uhr';
      document.getElementById('clockInNewVal').textContent = payload.newTime + ' Uhr';
      document.getElementById('btnConfirmOverwriteStart').textContent = 'Mit ' + payload.newTime + ' Uhr überschreiben';
      document.getElementById('btnConfirmKeepStart').textContent = payload.existingStart + ' Uhr behalten & starten';
      clockInConfirmModal.classList.add('open');
    }

    document.getElementById('btnCloseClockInConfirm').addEventListener('click', closeClockInConfirmModal);
    document.getElementById('btnCancelClockInConfirm').addEventListener('click', closeClockInConfirmModal);
    document.getElementById('btnConfirmOverwriteStart').addEventListener('click', () => {
      if (!pendingClockIn) return;
      const p = pendingClockIn;
      const d = days[p.dayIndex];
      closeClockInConfirmModal();
      if (!d) return;
      d.vacation = false;
      d.startTime = p.newTime;
      d.isManualEnd = false;
      punchState = {
        dateKey: p.dateKey,
        dayId: p.dayId,
        checkedInAt: p.newTime,
        checkedOutAt: null
      };
      renderDays();
      showToast('Kommt: ' + p.dayName + ' um ' + p.newTime + ' Uhr (Beginn überschrieben)', false);
    });
    document.getElementById('btnConfirmKeepStart').addEventListener('click', () => {
      if (!pendingClockIn) return;
      const p = pendingClockIn;
      const d = days[p.dayIndex];
      closeClockInConfirmModal();
      if (!d) return;
      d.vacation = false;
      d.isManualEnd = false;
      punchState = {
        dateKey: p.dateKey,
        dayId: p.dayId,
        checkedInAt: p.existingStart,
        checkedOutAt: null
      };
      renderDays();
      showToast('Kommt: ' + p.dayName + ' · Bestehender Beginn (' + p.existingStart + ' Uhr) beibehalten', false);
    });

    function handleClockOut() {
      const now = new Date();
      const todayIdx = getTodayDayIndex(now);
      const timeStr = getCurrentTimeHHMM(now);
      const dateKey = getLocalDateKey(now);
      const d = days[todayIdx];
      if (!d) return;

      const isPunchFromToday = Boolean(punchState && punchState.dateKey === dateKey && punchState.dayId === d.id);
      if (isPunchFromToday && punchState.checkedOutAt && !d.vacation) {
        return;
      }

      d.vacation = false;
      d.endTime = timeStr;
      d.isManualEnd = true;
      const prevIn = (isPunchFromToday && punchState.checkedInAt)
        ? punchState.checkedInAt
        : d.startTime;
      punchState = {
        dateKey,
        dayId: d.id,
        checkedInAt: prevIn || timeStr,
        checkedOutAt: timeStr
      };
      renderDays();
      showToast('Geht: ' + d.name + ' um ' + timeStr + ' Uhr', false);
    }

    function generateReportText() {
      const s = getSummary();
      const lines = [
        '========================================',
        'CHRONO // GRID - WOCHENARBEITSZEIT-BERICHT',
        '========================================',
        'Basis-Wochensoll:       ' + config.baseWeeklyTarget.toFixed(2) + ' h',
        'Geplante Überstunden:   ' + (config.overtimeTarget >= 0 ? '+' : '') + config.overtimeTarget.toFixed(2) + ' h',
        'Urlaubstage (Werktage): ' + s.weekdayVacationCount + ' (-' + s.vacationReductionHours.toFixed(2) + ' h)',
        'Effektives Wochensoll:  ' + s.netWeeklyTargetHours.toFixed(2) + ' h',
        '----------------------------------------',
        'TAGE & ARBEITSZEITEN:'
      ];
      days.forEach((d) => {
        if (d.vacation) {
          lines.push('• ' + d.name.padEnd(12) + ': [' + (d.isWeekend ? 'FREI / WOCHENENDE' : 'URLAUB') + ']');
        } else {
          const hrs = calculateDayWorkMinutes(d) / 60;
          const brks = (d.breaks || []).map((b) => b.start + '-' + b.end).join(', ') || 'Keine';
          const win = (d.windowStart || DEFAULT_WINDOW_START) + '-' + (d.windowEnd || DEFAULT_WINDOW_END);
          lines.push('• ' + d.name.padEnd(12) + ': ' + d.startTime + ' - ' + d.endTime + ' | Netto: ' + formatHours(hrs).padEnd(8) + ' | Bereich: ' + win + ' | Pausen: ' + brks);
        }
      });
      lines.push('----------------------------------------');
      lines.push('GESAMT GELEISTET:       ' + formatHours(s.totalWorkedHours));
      lines.push('OFFENES REST-SOLL:      ' + formatHours(s.remainingHours));
      lines.push('SALDO (DIFFERENZ):      ' + (s.balanceHours >= 0 ? '+' : '') + formatHours(s.balanceHours));
      lines.push('========================================');
      return lines.join('\\n');
    }

    // Event Delegation for Days (zero-lag free-typing time inputs)
    const daysListEl = document.getElementById('daysList');
    let justFocusedTimeInput = null;

    function getStoredTimeForField(action, dayIdx, breakIdx) {
      const d = days[dayIdx];
      if (!d) return '07:00';
      if (action === 'start') return d.startTime;
      if (action === 'end') return d.endTime;
      if (action === 'win-start') return d.windowStart || DEFAULT_WINDOW_START;
      if (action === 'win-end') return d.windowEnd || DEFAULT_WINDOW_END;
      if (action === 'break-start') return (d.breaks[breakIdx] && d.breaks[breakIdx].start) || '09:00';
      if (action === 'break-end') return (d.breaks[breakIdx] && d.breaks[breakIdx].end) || '09:15';
      return '07:00';
    }

    function applyTimeValueToModel(action, dayIdx, breakIdx, val, textInputEl, immediateSave) {
      const d = days[dayIdx];
      if (!d || !val) return;

      if (action === 'start') {
        if (d.startTime === val) return;
        d.startTime = val;
      } else if (action === 'end') {
        if (d.endTime === val && d.isManualEnd) return;
        d.endTime = val;
        d.isManualEnd = true;
        if (textInputEl) textInputEl.classList.remove('is-suggested');
      } else if (action === 'win-start') {
        if (d.windowStart === val) return;
        d.windowStart = val;
      } else if (action === 'win-end') {
        if (d.windowEnd === val) return;
        d.windowEnd = val;
      } else if (action === 'break-start') {
        if (!d.breaks[breakIdx] || d.breaks[breakIdx].start === val) return;
        d.breaks[breakIdx].start = val;
      } else if (action === 'break-end') {
        if (!d.breaks[breakIdx] || d.breaks[breakIdx].end === val) return;
        d.breaks[breakIdx].end = val;
      }

      if (textInputEl && textInputEl.parentElement) {
        const nativePicker = textInputEl.parentElement.querySelector('.time-picker-native');
        if (nativePicker) nativePicker.value = val;
      }

      refreshValuesWithoutRerender(immediateSave);
    }

    daysListEl.addEventListener('focusin', (e) => {
      const target = e.target;
      if (!target || !target.classList || !target.classList.contains('time-text-input')) return;
      justFocusedTimeInput = target;
      requestAnimationFrame(() => {
        if (document.activeElement === target) {
          target.select();
        }
      });
    });

    daysListEl.addEventListener('mouseup', (e) => {
      const target = e.target;
      if (target && target === justFocusedTimeInput) {
        e.preventDefault();
        justFocusedTimeInput = null;
      }
    });

    daysListEl.addEventListener('input', (e) => {
      const target = e.target;
      if (!target || !target.classList || !target.classList.contains('time-text-input')) return;
      const action = target.dataset.action;
      if (!action) return;
      const dayIdx = Number(target.dataset.day);
      const breakIdx = Number(target.dataset.break);

      const raw = target.value;
      const completeParsed = parseFlexibleTimeInput(raw, true);
      if (completeParsed) {
        target.classList.remove('is-invalid');
        applyTimeValueToModel(action, dayIdx, breakIdx, completeParsed, target, false);
        return;
      }

      const trimmed = raw.trim();
      const hasBadChars = trimmed.length > 0 && /[^\\d:.,\\-\\s]/.test(trimmed);
      const looksCompleteButInvalid =
        (trimmed.length >= 4 && !parseFlexibleTimeInput(trimmed, false)) ||
        (trimmed.includes(':') && (trimmed.split(':')[1] || '').length >= 2 && !parseFlexibleTimeInput(trimmed, false));
      target.classList.toggle('is-invalid', hasBadChars || looksCompleteButInvalid);
    });

    daysListEl.addEventListener('focusout', (e) => {
      const target = e.target;
      if (!target || !target.classList || !target.classList.contains('time-text-input')) return;
      justFocusedTimeInput = null;
      const action = target.dataset.action;
      if (!action) return;
      const dayIdx = Number(target.dataset.day);
      const breakIdx = Number(target.dataset.break);

      const parsed = parseFlexibleTimeInput(target.value, false);
      target.classList.remove('is-invalid');
      if (parsed) {
        target.value = parsed;
        applyTimeValueToModel(action, dayIdx, breakIdx, parsed, target, true);
      } else {
        target.value = getStoredTimeForField(action, dayIdx, breakIdx);
      }
    });

    daysListEl.addEventListener('keydown', (e) => {
      const target = e.target;
      if (!target || !target.classList || !target.classList.contains('time-text-input')) return;
      const action = target.dataset.action;
      if (!action) return;
      const dayIdx = Number(target.dataset.day);
      const breakIdx = Number(target.dataset.break);

      if (e.key === 'Enter') {
        e.preventDefault();
        const parsed = parseFlexibleTimeInput(target.value, false);
        target.classList.remove('is-invalid');
        if (parsed) {
          target.value = parsed;
          applyTimeValueToModel(action, dayIdx, breakIdx, parsed, target, true);
        } else {
          target.value = getStoredTimeForField(action, dayIdx, breakIdx);
        }
        target.blur();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        target.classList.remove('is-invalid');
        target.value = getStoredTimeForField(action, dayIdx, breakIdx);
        target.blur();
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault();
        const base = parseFlexibleTimeInput(target.value, false) || getStoredTimeForField(action, dayIdx, breakIdx);
        const step = (e.shiftKey ? 15 : 1) * (e.key === 'ArrowUp' ? 1 : -1);
        const next = stepTimeString(base, step);
        target.value = next;
        target.classList.remove('is-invalid');
        applyTimeValueToModel(action, dayIdx, breakIdx, next, target, false);
      }
    });

    daysListEl.addEventListener('change', (e) => {
      const target = e.target;
      if (target && target.classList && target.classList.contains('time-picker-native')) {
        const action = target.dataset.pickerFor;
        const dayIdx = Number(target.dataset.day);
        const breakIdx = Number(target.dataset.break);
        const picked = target.value;
        if (action && picked) {
          const wrap = target.parentElement;
          const textInput = wrap && wrap.querySelector('.time-text-input');
          if (textInput) {
            textInput.value = picked;
            textInput.classList.remove('is-invalid');
          }
          applyTimeValueToModel(action, dayIdx, breakIdx, picked, textInput, true);
        }
        return;
      }

      const action = target.dataset.action;
      if (!action) return;
      const dayIdx = Number(target.dataset.day);

      if (action === 'vacation') {
        days[dayIdx].vacation = target.checked;
        renderDays();
      }
    });

    daysListEl.addEventListener('click', (e) => {
      const btn = e.target.closest('button');
      if (!btn || !btn.dataset.action) return;
      const action = btn.dataset.action;

      if (action === 'open-picker') {
        const wrap = btn.parentElement;
        const picker = wrap && wrap.querySelector('.time-picker-native');
        if (!picker || picker.disabled) return;
        if (typeof picker.showPicker === 'function') {
          try {
            picker.showPicker();
            return;
          } catch (err) {}
        }
        picker.focus();
        picker.click();
        return;
      }

      const dayIdx = Number(btn.dataset.day);

      if (action === 'reset-auto') {
        days[dayIdx].isManualEnd = false;
        renderDays();
      } else if (action === 'add-break') {
        days[dayIdx].breaks.push({ id: 'b_' + Date.now(), start: '10:00', end: '10:15' });
        renderDays();
      } else if (action === 'del-break') {
        days[dayIdx].breaks.splice(Number(btn.dataset.break), 1);
        renderDays();
      }
    });

    // Global Config Events
    document.getElementById('baseWeeklyTarget').addEventListener('input', (e) => {
      config.baseWeeklyTarget = Math.max(0, parseFloat(e.target.value) || 0);
      refreshValuesWithoutRerender();
    });
    document.getElementById('overtimeTarget').addEventListener('input', (e) => {
      config.overtimeTarget = parseFloat(e.target.value) || 0;
      refreshValuesWithoutRerender();
    });
    document.getElementById('btnOvertimeMinus').addEventListener('click', () => {
      config.overtimeTarget = Number((config.overtimeTarget - 0.5).toFixed(2));
      refreshValuesWithoutRerender();
    });
    document.getElementById('btnOvertimePlus').addEventListener('click', () => {
      config.overtimeTarget = Number((config.overtimeTarget + 0.5).toFixed(2));
      refreshValuesWithoutRerender();
    });
    document.querySelectorAll('.preset-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        config.baseWeeklyTarget = Number(btn.dataset.preset);
        refreshValuesWithoutRerender();
      });
    });

    // Header Actions & Mobile Menu
    function toggleTimeFormat() {
      config.timeDisplayFormat = config.timeDisplayFormat === 'decimal' ? 'hours-minutes' : 'decimal';
      refreshValuesWithoutRerender();
    }
    document.getElementById('btnToggleFormat').addEventListener('click', toggleTimeFormat);
    document.getElementById('btnToggleFormatMobile').addEventListener('click', toggleTimeFormat);

    const mobileMenuGrid = document.getElementById('mobileMenuGrid');
    const mobileMenuBtn = document.getElementById('btnToggleMobileMenu');
    function setMobileMenuOpen(open) {
      mobileMenuGrid.classList.toggle('open', open);
      mobileMenuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      mobileMenuBtn.innerHTML = open ? '&times; Menü' : '&#9776; Menü';
    }
    mobileMenuBtn.addEventListener('click', () => {
      setMobileMenuOpen(!mobileMenuGrid.classList.contains('open'));
    });
    mobileMenuGrid.querySelectorAll('[data-mobile-trigger]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetId = btn.dataset.mobileTrigger;
        setMobileMenuOpen(false);
        const targetBtn = document.getElementById(targetId);
        if (targetBtn) targetBtn.click();
      });
    });

    // Report Modal
    const reportModal = document.getElementById('reportModal');
    const closeReport = () => reportModal.classList.remove('open');
    document.getElementById('btnOpenReport').addEventListener('click', () => {
      document.getElementById('reportContent').textContent = generateReportText();
      reportModal.classList.add('open');
    });
    document.getElementById('btnCloseReport').addEventListener('click', closeReport);
    document.getElementById('btnCancelReport').addEventListener('click', closeReport);
    document.getElementById('btnCopyReport').addEventListener('click', async (e) => {
      try {
        await navigator.clipboard.writeText(document.getElementById('reportContent').textContent);
        e.target.textContent = 'Kopiert!';
        setTimeout(() => { e.target.textContent = 'Kopieren'; }, 1800);
      } catch (err) {}
    });
    document.getElementById('btnDownloadReportTxt').addEventListener('click', () => {
      const text = document.getElementById('reportContent').textContent || generateReportText();
      const filename = 'chrono-grid-wochenbericht_' + formatExportTimestamp(new Date()) + '.txt';
      const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast('Wochenbericht gespeichert: ' + filename, false);
    });

    // Reset Modal & Custom Reset Template
    const resetModal = document.getElementById('resetModal');
    const closeReset = () => resetModal.classList.remove('open');

    function formatSavedTemplateDate(iso) {
      if (!iso) return '';
      const d = new Date(iso);
      if (isNaN(d.getTime())) return '';
      const pad = (n) => String(n).padStart(2, '0');
      return pad(d.getDate()) + '.' + pad(d.getMonth() + 1) + '.' + d.getFullYear() + ', ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ' Uhr';
    }

    function updateResetModalUI() {
      const hasTpl = Boolean(resetTemplate);
      const notice = document.getElementById('resetTemplateNotice');
      const noticeText = document.getElementById('resetTemplateNoticeText');
      const defaultText = document.getElementById('resetDefaultText');
      const confirmBtn = document.getElementById('btnConfirmReset');
      const saveBtn = document.getElementById('btnModalSaveTemplate');
      const extraActions = document.getElementById('resetTemplateExtraActions');

      notice.style.display = hasTpl ? '' : 'none';
      defaultText.style.display = hasTpl ? 'none' : '';
      extraActions.style.display = hasTpl ? 'flex' : 'none';
      confirmBtn.textContent = hasTpl ? 'Auf Vorlage zurücksetzen' : 'Ja, zurücksetzen';
      saveBtn.textContent = hasTpl
        ? 'Vorlage mit aktuellen Eingaben überschreiben'
        : 'Aktuelle Eingaben als Reset speichern';

      if (hasTpl) {
        const dt = formatSavedTemplateDate(resetTemplate.savedAt);
        noticeText.textContent = dt
          ? 'Gespeichert am ' + dt + '. Beim Zurücksetzen werden Ihre gespeicherten Ziele, Zeiten, Bereiche und Pausen wiederhergestellt.'
          : 'Beim Zurücksetzen werden Ihre gespeicherten Ziele, Zeiten, Bereiche und Pausen wiederhergestellt.';
      }
    }

    function saveCurrentAsResetTemplate() {
      updateCascade();
      resetTemplate = {
        savedAt: new Date().toISOString(),
        config: { ...config },
        days: cloneDaysList(days)
      };
      saveState();
      updateResetModalUI();
      showToast('Aktuelle Eingaben wurden als Reset-Vorlage gespeichert.', false);
    }

    document.getElementById('btnSaveResetTemplate').addEventListener('click', saveCurrentAsResetTemplate);
    document.getElementById('btnOpenReset').addEventListener('click', () => {
      updateResetModalUI();
      resetModal.classList.add('open');
    });
    document.getElementById('btnCloseReset').addEventListener('click', closeReset);
    document.getElementById('btnCancelReset').addEventListener('click', closeReset);
    document.getElementById('btnConfirmReset').addEventListener('click', () => {
      if (resetTemplate) {
        config = { ...resetTemplate.config };
        days = normalizeDaysArray(cloneDaysList(resetTemplate.days));
        punchState = null;
        closeReset();
        renderDays();
        showToast('Woche auf Ihre gespeicherte Reset-Vorlage zurückgesetzt.', false);
      } else {
        days = createDefaultDays();
        punchState = null;
        closeReset();
        renderDays();
        showToast('Woche auf Werkseinstellungen zurückgesetzt.', false);
      }
    });
    document.getElementById('btnConfirmFactoryReset').addEventListener('click', () => {
      config = {
        baseWeeklyTarget: 40,
        overtimeTarget: 0,
        timeDisplayFormat: config.timeDisplayFormat
      };
      days = createDefaultDays();
      punchState = null;
      closeReset();
      renderDays();
      showToast('Woche auf Werkseinstellungen zurückgesetzt.', false);
    });
    document.getElementById('btnModalSaveTemplate').addEventListener('click', () => {
      saveCurrentAsResetTemplate();
      closeReset();
    });
    document.getElementById('btnClearResetTemplate').addEventListener('click', () => {
      resetTemplate = null;
      saveState();
      updateResetModalUI();
      showToast('Eigene Reset-Vorlage gelöscht. Zurücksetzen nutzt wieder Werkseinstellungen.', false);
    });

    // Tabs & Dashboard Events
    document.getElementById('tabBtnDashboard').addEventListener('click', () => switchTab('dashboard'));
    document.getElementById('tabBtnWeekplan').addEventListener('click', () => switchTab('weekplan'));
    document.getElementById('btnDashOpenWeekplan').addEventListener('click', () => switchTab('weekplan'));
    document.getElementById('btnStampIn').addEventListener('click', handleClockIn);
    document.getElementById('btnStampOut').addEventListener('click', handleClockOut);
    document.getElementById('dashWeekStrip').addEventListener('click', (e) => {
      const tile = e.target.closest('[data-open-day]');
      if (!tile) return;
      switchTab('weekplan', tile.dataset.openDay);
    });

    // Toast helper
    let toastTimer = null;
    function showToast(message, isError) {
      const box = document.getElementById('toastBox');
      box.textContent = message;
      box.className = 'toast show' + (isError ? ' error' : '');
      if (toastTimer) clearTimeout(toastTimer);
      toastTimer = setTimeout(() => {
        box.classList.remove('show');
      }, 4500);
    }

    // JSON Backup Export (inkl. Exportdatum und Uhrzeit bis zur Sekunde)
    function formatExportTimestamp(d) {
      const pad = (n) => String(n).padStart(2, '0');
      return (
        d.getFullYear() + '-' +
        pad(d.getMonth() + 1) + '-' +
        pad(d.getDate()) + '_' +
        pad(d.getHours()) + '-' +
        pad(d.getMinutes()) + '-' +
        pad(d.getSeconds())
      );
    }

    function isValidTimeStr(v) {
      return typeof v === 'string' && /^\\d{2}:\\d{2}$/.test(v);
    }

    document.getElementById('btnExportJson').addEventListener('click', () => {
      const now = new Date();
      const filename = 'chrono-grid-backup_' + formatExportTimestamp(now) + '.json';
      const payload = {
        app: 'CHRONO // GRID',
        version: 1,
        exportedAt: now.toISOString(),
        config,
        days,
        ...(resetTemplate ? { resetTemplate } : {})
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast('Backup gespeichert: ' + filename, false);
    });

    // JSON Backup Import
    const jsonFileInput = document.getElementById('jsonFileInput');
    document.getElementById('btnImportJson').addEventListener('click', () => {
      jsonFileInput.click();
    });

    function normalizeImportedConfig(rawCfg) {
      const base = Number(rawCfg.baseWeeklyTarget);
      const ot = Number(rawCfg.overtimeTarget);
      return {
        baseWeeklyTarget: Number.isFinite(base) && base >= 0 ? base : 40,
        overtimeTarget: Number.isFinite(ot) ? ot : 0,
        timeDisplayFormat: rawCfg.timeDisplayFormat === 'hours-minutes' ? 'hours-minutes' : 'decimal'
      };
    }

    function normalizeImportedDays(rawList) {
      const defaults = createDefaultDays();
      return defaults.map((defDay, idx) => {
        const match = rawList.find((d) => d && d.id === defDay.id) || rawList[idx];
        if (!match || typeof match !== 'object') return defDay;
        const breaks = Array.isArray(match.breaks)
          ? match.breaks
              .filter((b) => b && typeof b === 'object')
              .map((b, bIdx) => ({
                id: typeof b.id === 'string' && b.id ? b.id : 'b_' + defDay.id + '_' + bIdx,
                start: isValidTimeStr(b.start) ? b.start : '09:00',
                end: isValidTimeStr(b.end) ? b.end : '09:15'
              }))
          : createDefaultBreaks();
        return {
          ...defDay,
          vacation: typeof match.vacation === 'boolean' ? match.vacation : defDay.vacation,
          startTime: isValidTimeStr(match.startTime) ? match.startTime : defDay.startTime,
          endTime: isValidTimeStr(match.endTime) ? match.endTime : defDay.endTime,
          isManualEnd: typeof match.isManualEnd === 'boolean' ? match.isManualEnd : false,
          windowStart: isValidTimeStr(match.windowStart) ? match.windowStart : defDay.windowStart,
          windowEnd: isValidTimeStr(match.windowEnd) ? match.windowEnd : defDay.windowEnd,
          breaks
        };
      });
    }

    jsonFileInput.addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      e.target.value = '';
      if (!file) return;

      try {
        const text = await file.text();
        const parsed = JSON.parse(text);
        if (!parsed || typeof parsed !== 'object' || !parsed.config) {
          throw new Error('Ungültige Backup-Datei: "config" fehlt.');
        }

        config = normalizeImportedConfig(parsed.config);
        if (parsed.version === 2 && parsed.weeks && typeof parsed.weeks === 'object') {
          const keys = Object.keys(parsed.weeks);
          const pickKey = (parsed.activeWeekKey && parsed.weeks[parsed.activeWeekKey]) ? parsed.activeWeekKey : keys[0];
          const rec = pickKey ? parsed.weeks[pickKey] : null;
          if (!rec || !Array.isArray(rec.days)) {
            throw new Error('Ungültige Multi-Wochen-Backup-Datei.');
          }
          if (typeof rec.baseWeeklyTarget === 'number') config.baseWeeklyTarget = rec.baseWeeklyTarget;
          if (typeof rec.overtimeTarget === 'number') config.overtimeTarget = rec.overtimeTarget;
          days = normalizeImportedDays(rec.days);
        } else if (Array.isArray(parsed.days)) {
          days = normalizeImportedDays(parsed.days);
        } else {
          throw new Error('Ungültige Backup-Datei: "days" oder "weeks" fehlen.');
        }

        if (parsed.resetTemplate && typeof parsed.resetTemplate === 'object' && parsed.resetTemplate.config && Array.isArray(parsed.resetTemplate.days)) {
          resetTemplate = {
            savedAt: typeof parsed.resetTemplate.savedAt === 'string' ? parsed.resetTemplate.savedAt : new Date().toISOString(),
            config: normalizeImportedConfig(parsed.resetTemplate.config),
            days: normalizeImportedDays(parsed.resetTemplate.days)
          };
        }

        renderDays();
        showToast('Backup geladen: ' + file.name, false);
      } catch (err) {
        showToast(err && err.message ? err.message : 'Fehler beim Laden der JSON-Datei.', true);
      }
    });

    // Horizontaler Wischwechsel (Dashboard <-> Wochenplan)
    const swipeViewport = document.getElementById('swipeViewport');
    let swipeState = null;

    document.body.addEventListener('touchstart', (e) => {
      if (reportModal.classList.contains('open') || resetModal.classList.contains('open') || clockInConfirmModal.classList.contains('open')) return;
      if (!e.touches || e.touches.length !== 1) return;
      const target = e.target;
      if (target && target.closest && target.closest('input, textarea, select, pre')) return;
      swipeState = {
        startX: e.touches[0].clientX,
        startY: e.touches[0].clientY,
        lastX: e.touches[0].clientX,
        axis: null
      };
    }, { passive: true });

    document.body.addEventListener('touchmove', (e) => {
      if (!swipeState || !e.touches || e.touches.length !== 1) return;
      const dx = e.touches[0].clientX - swipeState.startX;
      const dy = e.touches[0].clientY - swipeState.startY;
      swipeState.lastX = e.touches[0].clientX;

      if (!swipeState.axis) {
        if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
        if (Math.abs(dx) > Math.abs(dy) * 1.35) {
          swipeState.axis = 'x';
        } else {
          swipeState.axis = 'y';
          swipeViewport.classList.remove('is-dragging');
          swipeViewport.style.transform = '';
          return;
        }
      }

      if (swipeState.axis === 'x') {
        const canSwipeLeft = activeTab === 'dashboard' && dx < 0;
        const canSwipeRight = activeTab === 'weekplan' && dx > 0;
        const factor = (canSwipeLeft || canSwipeRight) ? 0.35 : 0.12;
        const clamped = Math.max(-64, Math.min(64, dx * factor));
        swipeViewport.classList.add('is-dragging');
        swipeViewport.style.transform = 'translateX(' + clamped + 'px)';
      }
    }, { passive: true });

    function finishSwipe() {
      if (!swipeState) return;
      const state = swipeState;
      swipeState = null;
      swipeViewport.classList.remove('is-dragging');
      swipeViewport.style.transform = '';

      if (state.axis !== 'x') return;
      const dx = state.lastX - state.startX;
      if (Math.abs(dx) < 55) return;

      if (dx < 0 && activeTab === 'dashboard') {
        switchTab('weekplan');
      } else if (dx > 0 && activeTab === 'weekplan') {
        switchTab('dashboard');
      }
    }

    document.body.addEventListener('touchend', finishSwipe, { passive: true });
    document.body.addEventListener('touchcancel', finishSwipe, { passive: true });

    loadState();
    renderDays();
    setInterval(() => {
      if (activeTab === 'dashboard') {
        renderDashboard();
      }
    }, 1000);
  </script>
</body>
</html>`;
}

export function downloadStandaloneHtml(
  config: TrackerConfig,
  days: DayData[],
  punchState?: PunchState | null,
  resetTemplate?: ResetTemplate | null
): void {
  const html = buildStandaloneHtml(config, days, punchState, resetTemplate);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'arbeitszeit-chrono-grid.html';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
