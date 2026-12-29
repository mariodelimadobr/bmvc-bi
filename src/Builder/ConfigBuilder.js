/**
 * ConfigBuilder (Camada Builder)
 * Chave central de configuração para alternar facilmente entre:
 *  - "local_json"   -> arquivo local ./data/sales.json
 *  - "localstorage" -> dados salvos no navegador
 *  - "remote_url"   -> JSON/CSV em servidor web / CDN / bucket
 *  - "sql_api"      -> endpoint REST de banco de dados (SaaS / Planos Pagos)
 */
export class ConfigBuilder {
  static STORAGE_KEY_DATA = "bmvc_bi_sales_data_v1";
  static STORAGE_KEY_SOURCE = "bmvc_bi_source_meta_v1";

  static DEFAULT_CONFIG = {
    mode: "local_json",
    localJsonUrl: "./data/sales.json",
    remoteUrl: "",
    sqlEndpoint: "",
    sqlToken: "",
    currency: "BRL",
    locale: "pt-BR"
  };

  static getCurrencyFormatter(locale = "pt-BR", currency = "BRL") {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      maximumFractionDigits: 2
    });
  }

  static getCompactCurrency(value) {
    if (value >= 1_000_000) return `R$ ${(value / 1_000_000).toFixed(2)}M`;
    if (value >= 1_000) return `R$ ${(value / 1_000).toFixed(1)}k`;
    return `R$ ${value.toFixed(0)}`;
  }
}
