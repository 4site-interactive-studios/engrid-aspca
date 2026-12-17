import { ENGrid, EngridLogger } from "@4site/engrid-scripts";

export interface RecentSignListOptions {
  key: string;
  rows?: number;
  dataSet?: 1 | 2;
  campaignId?: string | number;
  anchor?: string;
  placement?: InsertPosition;
}

interface RollCallColumn {
  name: string;
  value: string;
}

interface RollCallRow {
  columns: RollCallColumn[];
}

interface RollCallResponse {
  rows?: RollCallRow[];
}

declare global {
  interface Window {
    recentSignList?: RecentSignListOptions;
  }
}

const SHOW_COMMENT = 128;
const ROLL_CALL_TIMEOUT = 10000;
let recentSignersRequestId = 0;

export class RecentSigners {
  private logger = new EngridLogger("RecentSigners");

  constructor() {
    const options = window.recentSignList;
    if (!options) {
      this.logger.warn(
        "window.recentSignList is not configured; recent signers will not run."
      );
      return;
    }
    if (!options.key || !options.key.trim()) {
      this.logger.warn(
        "A public API key is required; recent signers will not run."
      );
      return;
    }

    const configuredCampaignId = String(options.campaignId ?? "").trim();
    let campaignId = configuredCampaignId;
    if (configuredCampaignId) {
      this.logger.log("Using configured campaign ID.", configuredCampaignId);
    } else {
      campaignId = this.findCampaignId() || "";
      if (campaignId) {
        this.logger.log("Detected campaign ID from page metadata.", campaignId);
      }
    }
    if (!campaignId) {
      this.logger.warn(
        "No campaign ID was configured or detected; recent signers will not run."
      );
      return;
    }

    void this.load(options, campaignId);
  }

  private findCampaignId(): string | null {
    // The metadata comment follows </html>, outside documentElement.
    const walker = document.createTreeWalker(document, SHOW_COMMENT);
    let campaignId: string | null = null;
    let comment = walker.nextNode();

    // The page metadata comment is near the bottom, so prefer the last match.
    while (comment) {
      const match = (comment.nodeValue || "").match(
        /:\s*\d+\s*:\s*(\d+)\s*:\s*\d+\s*(?::[\s\S]*)?$/
      );
      if (match) campaignId = match[1];
      comment = walker.nextNode();
    }

    return campaignId;
  }

  private async load(options: RecentSignListOptions, campaignId: string) {
    try {
      const anchorSelector = options.anchor || ".recent_signatures";
      const anchor = document.querySelector<HTMLElement>(anchorSelector);
      if (!anchor) {
        this.logger.warn(
          "Recent signers anchor was not found; recent signers will not run.",
          anchorSelector
        );
        return;
      }

      const dataSet = options.dataSet ?? 2;
      const parameters = new URLSearchParams({
        service: "RollCall",
        token: options.key,
        dataSet: String(dataSet),
        contentType: "json",
        detailRows: String(options.rows ?? 5),
        campaignId,
      });
      const endpoint = `https://${ENGrid.getDataCenter()}.engagingnetworks.app/ea-dataservice/data.service`;
      const data = await this.requestRollCall(endpoint, parameters);
      if (!data || !Array.isArray(data.rows)) {
        this.logger.warn(
          "RollCall response did not include a rows array; no table will be rendered."
        );
        return;
      }

      const placement = options.placement || "afterbegin";
      this.logger.log("Building recent signers table.", {
        rows: data.rows.length,
        anchor: anchorSelector,
        placement,
      });
      const table = this.createTable(data.rows, dataSet);
      anchor.insertAdjacentElement(placement, table);
    } catch (error) {
      this.logger.error("Could not load recent signers.", error);
    }
  }

  private requestRollCall(
    endpoint: string,
    parameters: URLSearchParams
  ): Promise<RollCallResponse> {
    return new Promise((resolve, reject) => {
      const callbackName = `engridRecentSigners${++recentSignersRequestId}`;
      const callbackWindow = window as unknown as Record<string, unknown>;
      const script = document.createElement("script");
      let timeout: ReturnType<typeof setTimeout>;

      const cleanup = () => {
        clearTimeout(timeout);
        delete callbackWindow[callbackName];
        script.remove();
      };

      callbackWindow[callbackName] = (data: RollCallResponse) => {
        cleanup();
        resolve(data);
      };
      parameters.set("callback", callbackName);
      script.async = true;
      script.src = `${endpoint}?${parameters}`;
      script.onerror = () => {
        cleanup();
        reject(new Error("RollCall JSONP request failed."));
      };
      timeout = setTimeout(() => {
        cleanup();
        reject(new Error("RollCall JSONP request timed out."));
      }, ROLL_CALL_TIMEOUT);

      document.head.appendChild(script);
    });
  }

  private createTable(rows: RollCallRow[], dataSet: 1 | 2): HTMLTableElement {
    const table = document.createElement("table");
    table.className = "recent-signers";

    const head = document.createElement("thead");
    const headerRow = document.createElement("tr");
    ["Name", dataSet === 1 ? "Country" : "City"].forEach((label) => {
      const header = document.createElement("th");
      header.scope = "col";
      header.textContent = label;
      headerRow.appendChild(header);
    });
    head.appendChild(headerRow);
    table.appendChild(head);

    const body = document.createElement("tbody");
    const locationColumn = dataSet === 1 ? "country" : "city";
    rows.forEach((row) => {
      const values: { [name: string]: string } = {};
      row.columns.forEach((column) => {
        values[column.name] = column.value;
      });

      const tableRow = document.createElement("tr");
      [values.firstName || "", values[locationColumn] || ""].forEach(
        (value) => {
          const cell = document.createElement("td");
          cell.textContent = value;
          tableRow.appendChild(cell);
        }
      );
      body.appendChild(tableRow);
    });
    table.appendChild(body);

    return table;
  }
}
