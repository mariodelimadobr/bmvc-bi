import { ConfigBuilder } from "../Builder/ConfigBuilder.js";
import { SvgChartBuilder } from "../Builder/SvgChartBuilder.js";

/**
 * DashboardView (Camada View)
 * Responsável exclusivamente por atualizar o DOM (KPIs, gráficos SVG,
 * tabela, selects de filtro, tooltip e modal de fonte de dados).
 */
export class DashboardView {
  constructor() {
    this.kpiContainer = document.getElementById("kpi-container");
    this.timelineChart = document.getElementById("chart-timeline");
    this.branchChart = document.getElementById("chart-branch");
    this.donutChart = document.getElementById("chart-donut");
    this.managerChart = document.getElementById("chart-manager");
    this.employeeChart = document.getElementById("chart-employee");
    this.tableBody = document.getElementById("table-body");
    this.tableCountInfo = document.getElementById("table-count-info");
    this.timelineSubtitle = document.getElementById("timeline-subtitle");
    this.sourceLabel = document.getElementById("source-label");
    this.recordCountLabel = document.getElementById("record-count-label");
    this.tooltip = document.getElementById("chart-tooltip");

    this.filterBranch = document.getElementById("filter-branch");
    this.filterManager = document.getElementById("filter-manager");
    this.filterEmployee = document.getElementById("filter-employee");
    this.filterStart = document.getElementById("filter-start");
    this.filterEnd = document.getElementById("filter-end");

    this.currencyFmt = ConfigBuilder.getCurrencyFormatter();
  }

  updateSourceStatus(label, count) {
    this.sourceLabel.textContent = `Fonte: ${label}`;
    this.recordCountLabel.textContent = `${count} registros carregados`;
  }

  setSelectOptions(selectEl, options, allLabel, currentValue) {
    selectEl.innerHTML = `<option value="ALL">${allLabel}</option>`;
    options.forEach((opt) => {
      const el = document.createElement("option");
      el.value = opt;
      el.textContent = opt;
      selectEl.appendChild(el);
    });
    selectEl.value = options.includes(currentValue) ? currentValue : "ALL";
  }

  renderKPIs(kpis) {
    const cards = [
      { label: "Faturamento Total", value: this.currencyFmt.format(kpis.revenue), meta: `${kpis.count} pedidos filtrados` },
      { label: "Lucro Total", value: this.currencyFmt.format(kpis.profit), meta: `Margem média: ${kpis.margin.toFixed(1)}%` },
      { label: "Unidades / Itens", value: kpis.orders.toLocaleString("pt-BR"), meta: "Volume total comercializado" },
      { label: "Ticket Médio / Pedido", value: this.currencyFmt.format(kpis.avgTicket), meta: "Faturamento por pedido" }
    ];

    this.kpiContainer.innerHTML = cards
      .map(
        (c) => `
      <article class="kpi-card">
        <span class="kpi-label">${c.label}</span>
        <strong class="kpi-value">${c.value}</strong>
        <span class="kpi-meta">${c.meta}</span>
      </article>`
      )
      .join("");
  }

  showTooltip(event, html) {
    if (!event || !html) {
      this.tooltip.classList.add("hidden");
      return;
    }
    this.tooltip.innerHTML = html;
    this.tooltip.classList.remove("hidden");
    const x = Math.min(window.innerWidth - 250, event.clientX + 14);
    const y = Math.min(window.innerHeight - 100, event.clientY + 14);
    this.tooltip.style.left = `${x}px`;
    this.tooltip.style.top = `${y}px`;
  }

  renderCharts({ timeline, branches, managers, employees, granularity, onBranchClick }) {
    const labelsMap = { day: "Diário", week: "Semanal", month: "Mensal", year: "Anual" };
    this.timelineSubtitle.textContent = `Agrupamento: ${labelsMap[granularity] || "Mensal"}`;

    const tipHandler = (e, html) => this.showTooltip(e, html);

    SvgChartBuilder.renderTimelineGroupedBars(this.timelineChart, timeline, tipHandler);
    SvgChartBuilder.renderHorizontalBars(this.branchChart, branches, {
      onTooltip: tipHandler,
      onBarClick: onBranchClick
    });
    SvgChartBuilder.renderDonut(this.donutChart, branches, tipHandler);
    SvgChartBuilder.renderHorizontalBars(this.managerChart, managers, {
      onTooltip: tipHandler,
      showProfit: true
    });
    SvgChartBuilder.renderHorizontalBars(this.employeeChart, employees, {
      onTooltip: tipHandler
    });
  }

  renderTable(rows) {
    const displayRows = rows.slice(0, 200);
    this.tableCountInfo.textContent = `Exibindo ${displayRows.length} de ${rows.length} registros`;

    this.tableBody.innerHTML = displayRows
      .map((r) => {
        const margin = r.revenue > 0 ? ((r.profit / r.revenue) * 100).toFixed(1) : "0.0";
        return `
        <tr>
          <td>${r.id}</td>
          <td>${r.date}</td>
          <td>${r.branch}</td>
          <td>${r.manager}</td>
          <td>${r.employee}</td>
          <td>${r.category}</td>
          <td class="num">${r.orders}</td>
          <td class="num">${this.currencyFmt.format(r.revenue)}</td>
          <td class="num">${this.currencyFmt.format(r.profit)}</td>
          <td class="num">${margin}%</td>
        </tr>`;
      })
      .join("");
  }
}
