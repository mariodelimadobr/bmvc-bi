import { ConfigBuilder } from "./ConfigBuilder.js";

/**
 * SvgChartBuilder (Camada Builder)
 * Renderizador 100% nativo em SVG (zero libs externas) para:
 * - Gráfico de Barras Agrupadas (Série Temporal: Faturamento vs Lucro)
 * - Gráfico de Barras Horizontais (Filiais, Gerências, Top Funcionários)
 * - Gráfico de Rosca / Donut (Participação no Lucro por Filial)
 */
export class SvgChartBuilder {
  static COLORS = ["#38bdf8", "#34d399", "#a78bfa", "#fbbf24", "#fb7185", "#2dd4bf", "#f97316"];

  static createEl(tag, attrs = {}) {
    const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
    return el;
  }

  static renderEmpty(container, msg = "Sem dados para os filtros selecionados") {
    container.innerHTML = `<div style="color:#94a3b8;font-size:0.85rem;padding:40px 12px;text-align:center;">${msg}</div>`;
  }

  static renderTimelineGroupedBars(container, series, onTooltip) {
    container.innerHTML = "";
    if (!series.length) return this.renderEmpty(container);

    const width = 920;
    const height = 280;
    const pad = { top: 20, right: 20, bottom: 52, left: 68 };
    const innerW = width - pad.left - pad.right;
    const innerH = height - pad.top - pad.bottom;

    const maxVal = Math.max(...series.map((d) => Math.max(d.revenue, d.profit)), 1);
    const svg = this.createEl("svg", { viewBox: `0 0 ${width} ${height}` });

    // Grade horizontal
    const ticks = 4;
    for (let i = 0; i <= ticks; i++) {
      const y = pad.top + (innerH / ticks) * i;
      const val = maxVal * (1 - i / ticks);
      svg.appendChild(this.createEl("line", {
        x1: pad.left, y1: y, x2: width - pad.right, y2: y,
        stroke: "#24324a", "stroke-dasharray": i === ticks ? "none" : "4 4"
      }));
      const txt = this.createEl("text", {
        x: pad.left - 8, y: y + 4, fill: "#94a3b8",
        "font-size": "11", "text-anchor": "end"
      });
      txt.textContent = ConfigBuilder.getCompactCurrency(val);
      svg.appendChild(txt);
    }

    const slotW = innerW / series.length;
    const barW = Math.max(3, Math.min(20, slotW * 0.36));
    const labelStep = Math.ceil(series.length / 12);

    series.forEach((d, idx) => {
      const cx = pad.left + idx * slotW + slotW / 2;

      const revH = (d.revenue / maxVal) * innerH;
      const profH = (d.profit / maxVal) * innerH;

      const revRect = this.createEl("rect", {
        class: "svg-bar",
        x: cx - barW - 1,
        y: pad.top + innerH - revH,
        width: barW,
        height: Math.max(revH, 1),
        rx: 2,
        fill: "#38bdf8"
      });
      const profRect = this.createEl("rect", {
        class: "svg-bar",
        x: cx + 1,
        y: pad.top + innerH - profH,
        width: barW,
        height: Math.max(profH, 1),
        rx: 2,
        fill: "#34d399"
      });

      const margin = d.revenue > 0 ? ((d.profit / d.revenue) * 100).toFixed(1) : "0.0";
      const htmlTip = `<strong>${d.label}</strong><br/>Faturamento: ${ConfigBuilder.getCompactCurrency(d.revenue)}<br/>Lucro: ${ConfigBuilder.getCompactCurrency(d.profit)}<br/>Margem: ${margin}%`;

      [revRect, profRect].forEach((r) => {
        r.addEventListener("mousemove", (e) => onTooltip(e, htmlTip));
        r.addEventListener("mouseleave", () => onTooltip(null));
      });

      svg.appendChild(revRect);
      svg.appendChild(profRect);

      if (idx % labelStep === 0) {
        const lbl = this.createEl("text", {
          x: cx,
          y: height - 18,
          fill: "#94a3b8",
          "font-size": "10",
          "text-anchor": "middle"
        });
        lbl.textContent = d.label;
        svg.appendChild(lbl);
      }
    });

    container.appendChild(svg);
  }

  static renderHorizontalBars(container, items, { onTooltip, onBarClick, showProfit = false } = {}) {
    container.innerHTML = "";
    if (!items.length) return this.renderEmpty(container);

    const rowH = 34;
    const width = 520;
    const pad = { top: 10, right: 82, bottom: 10, left: 138 };
    const height = Math.max(180, pad.top + pad.bottom + items.length * rowH);
    const innerW = width - pad.left - pad.right;
    const maxVal = Math.max(...items.map((d) => d.revenue), 1);

    const svg = this.createEl("svg", { viewBox: `0 0 ${width} ${height}` });

    items.forEach((d, idx) => {
      const y = pad.top + idx * rowH;
      const barW = (d.revenue / maxVal) * innerW;

      const name = this.createEl("text", {
        x: pad.left - 8, y: y + 18, fill: "#e2e8f0",
        "font-size": "11.5", "text-anchor": "end"
      });
      name.textContent = d.label.length > 18 ? `${d.label.slice(0, 17)}…` : d.label;
      svg.appendChild(name);

      const rect = this.createEl("rect", {
        class: "svg-bar",
        x: pad.left,
        y: y + 5,
        width: Math.max(barW, 2),
        height: showProfit ? 11 : 18,
        rx: 4,
        fill: this.COLORS[idx % this.COLORS.length]
      });

      const margin = d.revenue > 0 ? ((d.profit / d.revenue) * 100).toFixed(1) : "0.0";
      const tip = `<strong>${d.label}</strong><br/>Faturamento: ${ConfigBuilder.getCompactCurrency(d.revenue)}<br/>Lucro: ${ConfigBuilder.getCompactCurrency(d.profit)} (${margin}%)<br/>Pedidos: ${d.orders}`;

      rect.addEventListener("mousemove", (e) => onTooltip && onTooltip(e, tip));
      rect.addEventListener("mouseleave", () => onTooltip && onTooltip(null));
      if (onBarClick) {
        rect.addEventListener("click", () => onBarClick(d.label));
      }
      svg.appendChild(rect);

      if (showProfit) {
        const pW = (d.profit / maxVal) * innerW;
        const pRect = this.createEl("rect", {
          class: "svg-bar",
          x: pad.left,
          y: y + 18,
          width: Math.max(pW, 2),
          height: 8,
          rx: 3,
          fill: "#34d399"
        });
        pRect.addEventListener("mousemove", (e) => onTooltip && onTooltip(e, tip));
        pRect.addEventListener("mouseleave", () => onTooltip && onTooltip(null));
        svg.appendChild(pRect);
      }

      const valTxt = this.createEl("text", {
        x: pad.left + Math.max(barW, 2) + 8,
        y: y + 18,
        fill: "#cbd5e1",
        "font-size": "11"
      });
      valTxt.textContent = ConfigBuilder.getCompactCurrency(d.revenue);
      svg.appendChild(valTxt);
    });

    container.appendChild(svg);
  }

  static renderDonut(container, items, onTooltip) {
    container.innerHTML = "";
    const total = items.reduce((s, d) => s + d.profit, 0);
    if (!items.length || total <= 0) return this.renderEmpty(container);

    const width = 460;
    const height = 240;
    const cx = 125;
    const cy = 120;
    const r = 82;
    const strokeW = 28;
    const circumference = 2 * Math.PI * r;

    const svg = this.createEl("svg", { viewBox: `0 0 ${width} ${height}` });

    let offset = 0;
    items.forEach((d, idx) => {
      const frac = d.profit / total;
      const segLen = frac * circumference;
      const color = this.COLORS[idx % this.COLORS.length];

      const circle = this.createEl("circle", {
        class: "svg-bar",
        cx, cy, r,
        fill: "none",
        stroke: color,
        "stroke-width": strokeW,
        "stroke-dasharray": `${segLen} ${circumference - segLen}`,
        "stroke-dashoffset": -offset,
        transform: `rotate(-90 ${cx} ${cy})`
      });

      const pct = (frac * 100).toFixed(1);
      const tip = `<strong>${d.label}</strong><br/>Lucro: ${ConfigBuilder.getCompactCurrency(d.profit)} (${pct}%)`;
      circle.addEventListener("mousemove", (e) => onTooltip && onTooltip(e, tip));
      circle.addEventListener("mouseleave", () => onTooltip && onTooltip(null));
      svg.appendChild(circle);

      // Legenda lateral
      const ly = 44 + idx * 28;
      svg.appendChild(this.createEl("rect", {
        x: 248, y: ly - 9, width: 11, height: 11, rx: 3, fill: color
      }));
      const lTxt = this.createEl("text", {
        x: 266, y: ly, fill: "#e2e8f0", "font-size": "11.5"
      });
      lTxt.textContent = `${d.label} (${pct}%)`;
      svg.appendChild(lTxt);

      offset += segLen;
    });

    const centerLabel = this.createEl("text", {
      x: cx, y: cy - 4, fill: "#94a3b8", "font-size": "10.5", "text-anchor": "middle"
    });
    centerLabel.textContent = "Lucro Total";
    svg.appendChild(centerLabel);

    const centerVal = this.createEl("text", {
      x: cx, y: cy + 16, fill: "#f1f5f9", "font-size": "14", "font-weight": "700", "text-anchor": "middle"
    });
    centerVal.textContent = ConfigBuilder.getCompactCurrency(total);
    svg.appendChild(centerVal);

    container.appendChild(svg);
  }
}
