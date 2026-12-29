import { ConfigBuilder } from "./ConfigBuilder.js";

/**
 * DataSourceBuilder (Camada Builder)
 * Responsável por carregar, converter (JSON/CSV), validar, normalizar
 * e persistir dados de qualquer origem (LocalStorage, Arquivo, Remoto, SQL API).
 */
export class DataSourceBuilder {
  static normalizeRecords(raw) {
    const list = Array.isArray(raw) ? raw : (raw?.data || raw?.rows || []);
    return list
      .filter((r) => r && r.date)
      .map((r, idx) => ({
        id: String(r.id ?? `PED-${idx + 1}`),
        date: String(r.date).slice(0, 10),
        branch: String(r.branch ?? "Não informada").trim(),
        manager: String(r.manager ?? "Não informado").trim(),
        employee: String(r.employee ?? "Não informado").trim(),
        category: String(r.category ?? "Geral").trim(),
        orders: Number(r.orders ?? 1) || 0,
        revenue: Number(r.revenue ?? 0) || 0,
        profit: Number(r.profit ?? 0) || 0
      }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }

  static parseCSV(csvText) {
    const lines = csvText.trim().split(/\r?\n/).filter(Boolean);
    if (lines.length < 2) return [];
    const delimiter = lines[0].includes(";") ? ";" : ",";
    const headers = lines[0].split(delimiter).map((h) => h.trim().replace(/^"|"$/g, ""));

    return lines.slice(1).map((line) => {
      const values = line.split(delimiter).map((v) => v.trim().replace(/^"|"$/g, ""));
      const obj = {};
      headers.forEach((h, i) => {
        obj[h] = values[i] ?? "";
      });
      return obj;
    });
  }

  static async loadFromUrl(url) {
    const response = await fetch(url, { cache: "no-store" });
    if (!response.ok) {
      throw new Error(`Falha HTTP ${response.status} ao carregar ${url}`);
    }
    const text = await response.text();
    const isJson = url.toLowerCase().endsWith(".json") || text.trim().startsWith("[") || text.trim().startsWith("{");
    const parsed = isJson ? JSON.parse(text) : this.parseCSV(text);
    return this.normalizeRecords(parsed);
  }

  static async loadFromSqlApi({ endpoint, token, query }) {
    if (!endpoint) throw new Error("Informe o endpoint da API SQL.");
    const headers = { "Content-Type": "application/json" };
    if (token) headers["Authorization"] = `Bearer ${token}`;

    const response = await fetch(endpoint, {
      method: "POST",
      headers,
      body: JSON.stringify({ query })
    });
    if (!response.ok) {
      throw new Error(`Erro na API SQL (HTTP ${response.status}).`);
    }
    const json = await response.json();
    return this.normalizeRecords(json);
  }

  static saveToLocalStorage(records, sourceLabel) {
    localStorage.setItem(ConfigBuilder.STORAGE_KEY_DATA, JSON.stringify(records));
    localStorage.setItem(
      ConfigBuilder.STORAGE_KEY_SOURCE,
      JSON.stringify({ label: sourceLabel, updatedAt: new Date().toISOString() })
    );
  }

  static loadFromLocalStorage() {
    const raw = localStorage.getItem(ConfigBuilder.STORAGE_KEY_DATA);
    const metaRaw = localStorage.getItem(ConfigBuilder.STORAGE_KEY_SOURCE);
    if (!raw) return null;
    try {
      const records = this.normalizeRecords(JSON.parse(raw));
      const meta = metaRaw ? JSON.parse(metaRaw) : { label: "LocalStorage" };
      return { records, meta };
    } catch {
      return null;
    }
  }

  static clearLocalStorage() {
    localStorage.removeItem(ConfigBuilder.STORAGE_KEY_DATA);
    localStorage.removeItem(ConfigBuilder.STORAGE_KEY_SOURCE);
  }

  static exportToCSV(records, filename = "bmvc-bi-export.csv") {
    const headers = ["id", "date", "branch", "manager", "employee", "category", "orders", "revenue", "profit"];
    const rows = records.map((r) => headers.map((h) => `"${String(r[h]).replace(/"/g, '""')}"`).join(","));
    const csvContent = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }
}
