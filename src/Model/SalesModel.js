/**
 * SalesModel (Camada Model)
 * Mantém os dados brutos, aplica filtros globais e executa todas as
 * agregações (dia, semana, mês, ano, filial, gerência, funcionário).
 */
export class SalesModel {
  constructor(records = []) {
    this.records = records;
  }

  setRecords(records) {
    this.records = records;
  }

  getDateBounds() {
    if (!this.records.length) return { min: "", max: "" };
    return {
      min: this.records[0].date,
      max: this.records[this.records.length - 1].date
    };
  }

  getFilterOptions({ branch = "ALL", manager = "ALL" } = {}) {
    const branches = [...new Set(this.records.map((r) => r.branch))].sort();
    const managers = [...new Set(
      this.records
        .filter((r) => branch === "ALL" || r.branch === branch)
        .map((r) => r.manager)
    )].sort();
    const employees = [...new Set(
      this.records
        .filter((r) => (branch === "ALL" || r.branch === branch) && (manager === "ALL" || r.manager === manager))
        .map((r) => r.employee)
    )].sort();

    return { branches, managers, employees };
  }

  filter({ startDate, endDate, branch, manager, employee }) {
    return this.records.filter((r) => {
      if (startDate && r.date < startDate) return false;
      if (endDate && r.date > endDate) return false;
      if (branch && branch !== "ALL" && r.branch !== branch) return false;
      if (manager && manager !== "ALL" && r.manager !== manager) return false;
      if (employee && employee !== "ALL" && r.employee !== employee) return false;
      return true;
    });
  }

  computeKPIs(rows) {
    const revenue = rows.reduce((s, r) => s + r.revenue, 0);
    const profit = rows.reduce((s, r) => s + r.profit, 0);
    const orders = rows.reduce((s, r) => s + r.orders, 0);
    const count = rows.length;
    const margin = revenue > 0 ? (profit / revenue) * 100 : 0;
    const avgTicket = count > 0 ? revenue / count : 0;
    return { revenue, profit, orders, count, margin, avgTicket };
  }

  groupByTime(rows, granularity = "month") {
    const map = new Map();
    rows.forEach((r) => {
      let key;
      if (granularity === "day") {
        key = r.date;
      } else if (granularity === "week") {
        const dt = new Date(`${r.date}T00:00:00`);
        const start = new Date(dt.getFullYear(), 0, 1);
        const days = Math.floor((dt - start) / 86400000);
        const week = Math.ceil((days + start.getDay() + 1) / 7);
        key = `${dt.getFullYear()}-S${String(week).padStart(2, "0")}`;
      } else if (granularity === "year") {
        key = r.date.slice(0, 4);
      } else {
        key = r.date.slice(0, 7);
      }

      if (!map.has(key)) {
        map.set(key, { label: key, revenue: 0, profit: 0, orders: 0 });
      }
      const entry = map.get(key);
      entry.revenue += r.revenue;
      entry.profit += r.profit;
      entry.orders += r.orders;
    });

    return [...map.values()].sort((a, b) => a.label.localeCompare(b.label));
  }

  groupByDimension(rows, field, limit = 0) {
    const map = new Map();
    rows.forEach((r) => {
      const key = r[field] || "N/A";
      if (!map.has(key)) {
        map.set(key, { label: key, revenue: 0, profit: 0, orders: 0 });
      }
      const entry = map.get(key);
      entry.revenue += r.revenue;
      entry.profit += r.profit;
      entry.orders += r.orders;
    });

    const sorted = [...map.values()].sort((a, b) => b.revenue - a.revenue);
    return limit > 0 ? sorted.slice(0, limit) : sorted;
  }
}
