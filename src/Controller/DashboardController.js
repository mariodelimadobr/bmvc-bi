import { ConfigBuilder } from "../Builder/ConfigBuilder.js";
import { DataSourceBuilder } from "../Builder/DataSourceBuilder.js";
import { SalesModel } from "../Model/SalesModel.js";
import { DashboardView } from "../View/DashboardView.js";

/**
 * DashboardController (Camada Controller)
 * Orquestra o fluxo entre Builder (fontes/SVG), Model (filtros/agregações) e View (DOM).
 */
class DashboardController {
  constructor() {
    this.model = new SalesModel();
    this.view = new DashboardView();
    this.state = {
      granularity: "month",
      startDate: "",
      endDate: "",
      branch: "ALL",
      manager: "ALL",
      employee: "ALL",
      search: ""
    };
    this.filteredRows = [];
    this.init();
  }

  async init() {
    this.bindEvents();
    await this.loadInitialData();
  }

  async loadInitialData() {
    const cached = DataSourceBuilder.loadFromLocalStorage();
    if (cached && cached.records.length) {
      this.applyDataset(cached.records, `${cached.meta.label} (LocalStorage)`);
      return;
    }
    try {
      const records = await DataSourceBuilder.loadFromUrl(ConfigBuilder.DEFAULT_CONFIG.localJsonUrl);
      this.applyDataset(records, "data/sales.json");
    } catch (err) {
      this.showFeedback("Não foi possível carregar data/sales.json automaticamente (use um servidor HTTP local ou suba um arquivo CSV/JSON no botão 'Fonte de Dados').", true);
    }
  }

  applyDataset(records, sourceLabel) {
    this.model.setRecords(records);
    const bounds = this.model.getDateBounds();
    this.state.startDate = bounds.min;
    this.state.endDate = bounds.max;
    this.state.branch = "ALL";
    this.state.manager = "ALL";
    this.state.employee = "ALL";

    this.view.filterStart.value = bounds.min;
    this.view.filterEnd.value = bounds.max;
    this.view.updateSourceStatus(sourceLabel, records.length);

    this.syncFilterOptions();
    this.refreshDashboard();
  }

  syncFilterOptions() {
    const opts = this.model.getFilterOptions({
      branch: this.state.branch,
      manager: this.state.manager
    });
    this.view.setSelectOptions(this.view.filterBranch, opts.branches, "Todas as Filiais", this.state.branch);
    this.view.setSelectOptions(this.view.filterManager, opts.managers, "Todas as Gerências", this.state.manager);
    this.view.setSelectOptions(this.view.filterEmployee, opts.employees, "Todos os Funcionários", this.state.employee);

    this.state.branch = this.view.filterBranch.value;
    this.state.manager = this.view.filterManager.value;
    this.state.employee = this.view.filterEmployee.value;
  }

  refreshDashboard() {
    const baseFiltered = this.model.filter(this.state);
    this.filteredRows = baseFiltered;

    const kpis = this.model.computeKPIs(baseFiltered);
    const timeline = this.model.groupByTime(baseFiltered, this.state.granularity);
    const branches = this.model.groupByDimension(baseFiltered, "branch");
    const managers = this.model.groupByDimension(baseFiltered, "manager");
    const employees = this.model.groupByDimension(baseFiltered, "employee", 10);

    this.view.renderKPIs(kpis);
    this.view.renderCharts({
      timeline,
      branches,
      managers,
      employees,
      granularity: this.state.granularity,
      onBranchClick: (branchName) => {
        this.state.branch = this.state.branch === branchName ? "ALL" : branchName;
        this.syncFilterOptions();
        this.refreshDashboard();
      }
    });

    this.renderFilteredTable();
  }

  renderFilteredTable() {
    const term = this.state.search.trim().toLowerCase();
    const rows = !term
      ? this.filteredRows
      : this.filteredRows.filter((r) =>
          `${r.id} ${r.date} ${r.branch} ${r.manager} ${r.employee} ${r.category}`
            .toLowerCase()
            .includes(term)
        );
    this.view.renderTable(rows);
  }

  bindEvents() {
    document.querySelectorAll("#granularity-control button").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#granularity-control button").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        this.state.granularity = btn.dataset.granularity;
        this.refreshDashboard();
      });
    });

    this.view.filterStart.addEventListener("change", (e) => {
      this.state.startDate = e.target.value;
      this.refreshDashboard();
    });
    this.view.filterEnd.addEventListener("change", (e) => {
      this.state.endDate = e.target.value;
      this.refreshDashboard();
    });
    this.view.filterBranch.addEventListener("change", (e) => {
      this.state.branch = e.target.value;
      this.syncFilterOptions();
      this.refreshDashboard();
    });
    this.view.filterManager.addEventListener("change", (e) => {
      this.state.manager = e.target.value;
      this.syncFilterOptions();
      this.refreshDashboard();
    });
    this.view.filterEmployee.addEventListener("change", (e) => {
      this.state.employee = e.target.value;
      this.refreshDashboard();
    });

    document.getElementById("btn-reset-filters").addEventListener("click", () => {
      const bounds = this.model.getDateBounds();
      this.state = {
        ...this.state,
        startDate: bounds.min,
        endDate: bounds.max,
        branch: "ALL",
        manager: "ALL",
        employee: "ALL"
      };
      this.view.filterStart.value = bounds.min;
      this.view.filterEnd.value = bounds.max;
      this.syncFilterOptions();
      this.refreshDashboard();
    });

    document.getElementById("table-search").addEventListener("input", (e) => {
      this.state.search = e.target.value;
      this.renderFilteredTable();
    });

    document.getElementById("btn-export-csv").addEventListener("click", () => {
      DataSourceBuilder.exportToCSV(this.filteredRows);
    });

    const modal = document.getElementById("source-modal");
    document.getElementById("btn-open-source-modal").addEventListener("click", () => modal.classList.remove("hidden"));
    document.getElementById("btn-close-modal").addEventListener("click", () => modal.classList.add("hidden"));

    document.querySelectorAll("#source-tabs .tab").forEach((tab) => {
      tab.addEventListener("click", () => {
        document.querySelectorAll("#source-tabs .tab").forEach((t) => t.classList.remove("active"));
        document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
        tab.classList.add("active");
        document.querySelector(`.tab-panel[data-panel="${tab.dataset.tab}"]`).classList.add("active");
      });
    });

    document.getElementById("btn-load-upload").addEventListener("click", () => {
      const input = document.getElementById("file-upload-input");
      const file = input.files?.[0];
      if (!file) return this.showFeedback("Selecione um arquivo .json ou .csv.", true);

      const reader = new FileReader();
      reader.onload = () => {
        try {
          const text = String(reader.result);
          const isJson = file.name.toLowerCase().endsWith(".json");
          const parsed = isJson ? JSON.parse(text) : DataSourceBuilder.parseCSV(text);
          const normalized = DataSourceBuilder.normalizeRecords(parsed);
          if (!normalized.length) throw new Error("Nenhum registro válido encontrado.");

          if (document.getElementById("persist-local-check").checked) {
            DataSourceBuilder.saveToLocalStorage(normalized, file.name);
          }
          this.applyDataset(normalized, file.name);
          this.showFeedback(`Sucesso! ${normalized.length} registros carregados de "${file.name}".`);
        } catch (err) {
          this.showFeedback(`Erro ao processar arquivo: ${err.message}`, true);
        }
      };
      reader.readAsText(file, "UTF-8");
    });

    document.getElementById("btn-load-remote").addEventListener("click", async () => {
      const url = document.getElementById("remote-url-input").value.trim();
      if (!url) return this.showFeedback("Informe uma URL válida.", true);
      try {
        const records = await DataSourceBuilder.loadFromUrl(url);
        DataSourceBuilder.saveToLocalStorage(records, url);
        this.applyDataset(records, "URL Remota");
        this.showFeedback(`Sucesso! ${records.length} registros carregados da URL remota.`);
      } catch (err) {
        this.showFeedback(`Erro ao buscar URL: ${err.message}`, true);
      }
    });

    document.getElementById("btn-load-sql").addEventListener("click", async () => {
      const endpoint = document.getElementById("sql-endpoint-input").value.trim();
      const token = document.getElementById("sql-token-input").value.trim();
      const query = document.getElementById("sql-query-input").value.trim();
      try {
        const records = await DataSourceBuilder.loadFromSqlApi({ endpoint, token, query });
        DataSourceBuilder.saveToLocalStorage(records, "SQL API");
        this.applyDataset(records, "Conector SQL");
        this.showFeedback(`Sucesso! ${records.length} registros retornados pela consulta SQL.`);
      } catch (err) {
        this.showFeedback(`Erro no Conector SQL: ${err.message}`, true);
      }
    });

    document.getElementById("btn-load-default").addEventListener("click", async () => {
      DataSourceBuilder.clearLocalStorage();
      const records = await DataSourceBuilder.loadFromUrl(ConfigBuilder.DEFAULT_CONFIG.localJsonUrl);
      this.applyDataset(records, "data/sales.json");
      this.showFeedback("Base de demonstração restaurada.");
    });

    document.getElementById("btn-clear-storage").addEventListener("click", () => {
      DataSourceBuilder.clearLocalStorage();
      this.showFeedback("LocalStorage limpo com sucesso.");
    });
  }

  showFeedback(msg, isError = false) {
    const el = document.getElementById("modal-feedback");
    el.textContent = msg;
    el.classList.remove("hidden", "error");
    if (isError) el.classList.add("error");
  }
}

new DashboardController();
