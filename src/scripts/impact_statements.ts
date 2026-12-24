import {
  DonationAmount,
  DonationFrequency,
  ENGrid,
} from "@4site/engrid-scripts";

export interface ImpactStatementConfig {
  amount: number | string;
  frequency: string | string[];
  message: string;
}

declare global {
  interface Window {
    EngridImpactStatements?: ImpactStatementConfig[];
  }
}

// A page can replace this entire list with window.EngridImpactStatements.
// Use <AMOUNT> in a message to insert the formatted amount. A preceding
// currency symbol is optional: both "<AMOUNT>" and "$<AMOUNT>" are supported.
const DEFAULT_IMPACT_STATEMENTS: ImpactStatementConfig[] = [
  {
    amount: 1000,
    frequency: ["onetime", "annual"],
    message:
      "$1,000 pays for a forensic exam with enrichment for 10 rescued cats.",
  },
  {
    amount: 250,
    frequency: ["onetime", "annual"],
    message: "$250 pays for an X-ray for a dog at the Behavioral Rehab Center.",
  },
  {
    amount: 100,
    frequency: ["onetime", "monthly", "annual"],
    message:
      "A $100 can provide a forensic exam with enrichment for 10 rescued cats.",
  },
  {
    amount: 50,
    frequency: ["onetime", "monthly", "annual"],
    message: "$50 provides an animal's foster supplies for one month.",
  },
  {
    amount: 36,
    frequency: ["monthly"],
    message: "$36 can provide a week of meals for a rescued animal.",
  },
  {
    amount: 25,
    frequency: ["onetime", "monthly", "annual"],
    message: "$25 can provide an enrichment toy for a horse.",
  },
  {
    amount: 19,
    frequency: ["monthly"],
    message: "$19 can provide toys for an animal in the ASPCA Adoption Center.",
  },
  // {
  //   amount: "other",
  //   frequency: ["onetime", "monthly"],
  //   message: "Your $<AMOUNT> gift helps make a big impact",
  // },
];

export class ImpactStatements {
  private amount: DonationAmount | null = null;
  private frequency: DonationFrequency | null = null;
  private regions: HTMLElement[] = [];
  private config: ImpactStatementConfig[] = DEFAULT_IMPACT_STATEMENTS;

  constructor() {
    if (ENGrid.getPageType() !== "DONATION") return;

    this.regions = Array.from(
      document.querySelectorAll<HTMLElement>(".impact_statement")
    );
    if (!this.regions.length) return;

    // A page configuration replaces the defaults; the two lists are not merged.
    this.config = window.EngridImpactStatements || DEFAULT_IMPACT_STATEMENTS;
    this.amount = DonationAmount.getInstance();
    this.frequency = DonationFrequency.getInstance();

    this.amount.onAmountChange.subscribe(() => this.updateStatement());
    this.frequency.onFrequencyChange.subscribe(() => this.updateStatement());
    this.updateStatement();
  }

  private updateStatement() {
    if (!this.amount || !this.frequency) return;

    const amount = this.amount.amount;
    if (amount <= 0) return;

    const frequency = this.normalizeFrequency(this.frequency.frequency);
    const statement =
      this.config.find(
        (item) =>
          !this.isFallback(item) &&
          this.matchesFrequency(item, frequency) &&
          ENGrid.cleanAmount(String(item.amount)) === amount
      ) ||
      this.config.find(
        (item) =>
          this.isFallback(item) && this.matchesFrequency(item, frequency)
      );

    if (!statement) return;

    this.regions.forEach((region) => {
      this.renderStatement(region, statement.message, amount);
    });
  }

  private isFallback(statement: ImpactStatementConfig) {
    return (
      typeof statement.amount === "string" &&
      statement.amount.toLowerCase() === "other"
    );
  }

  private matchesFrequency(
    statement: ImpactStatementConfig,
    frequency: string
  ) {
    const frequencies = Array.isArray(statement.frequency)
      ? statement.frequency
      : [statement.frequency];
    return frequencies.some(
      (item) => this.normalizeFrequency(item) === frequency
    );
  }

  private normalizeFrequency(frequency: string) {
    return frequency.toLowerCase().replace(/[\s_-]/g, "");
  }

  private renderStatement(
    region: HTMLElement,
    message: string,
    amount: number
  ) {
    const decimals = Number.isInteger(amount) ? 0 : 2;
    const formattedAmount = `${ENGrid.getCurrencySymbol()}${ENGrid.formatNumber(
      amount,
      decimals
    )}`;
    const resolvedMessage = message.replace(
      /\$?<AMOUNT>/gi,
      () => formattedAmount
    );
    const parts = resolvedMessage.split(formattedAmount);

    region.textContent = "";
    parts.forEach((part, index) => {
      if (part) region.appendChild(document.createTextNode(part));
      if (index === parts.length - 1) return;

      const strong = document.createElement("strong");
      strong.textContent = formattedAmount;
      region.appendChild(strong);
    });
  }
}
