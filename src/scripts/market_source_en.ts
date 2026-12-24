import type { App } from "@4site/engrid-scripts";
import { DebugHiddenFields, EnForm, EngridLogger } from "@4site/engrid-scripts";
import { MarketSource } from "./market_source";
import type { MarketSourceOptions } from "./market_source";

declare global {
  interface Window {
    EngridPageOptions?: {
      MarketSource?: MarketSourceOptions;
      [key: string]: unknown;
    };
  }
}

const MARKET_SOURCE_FIELD = "en_txn10";

export class MarketSourceEN {
  private logger = new EngridLogger("Market Source", "black", "white", "🏷️");
  private marketSource: MarketSource;

  constructor(private app: typeof App) {
    this.marketSource = MarketSource.start(
      window.EngridPageOptions?.MarketSource,
      true
    );
    if (app.isThankYouPage()) return;
    this.sync();
    EnForm.getInstance().onIntentSubmit.subscribe(() => this.sync());
  }

  private sync(): void {
    const form = this.app.enForm;
    if (!form) return;

    const value = this.marketSource.storedValue;
    if (!value) {
      form
        .querySelectorAll<HTMLInputElement>(
          `input.engrid-added-input[name="${MARKET_SOURCE_FIELD}"]`
        )
        .forEach((field) => {
          const block = field.closest(".en__component--formblock");
          if (block) block.remove();
          else field.remove();
        });
      return;
    }

    const existingFields = Array.from(
      form.querySelectorAll<HTMLInputElement>(
        `input[name="${MARKET_SOURCE_FIELD}"]`
      )
    );

    const field =
      existingFields[0] ||
      this.app.createHiddenInput(MARKET_SOURCE_FIELD, value);

    existingFields.slice(1).forEach((duplicate) => duplicate.remove());

    this.hideField(field);
    this.app.setFieldValue(MARKET_SOURCE_FIELD, value, false, false);

    const { initial, current } = this.marketSource.values;
    this.logger.log("Initial Market Source and Market Source", {
      initialMarketSource: initial,
      marketSource: current,
      externalReference10: value,
    });
  }

  private hideField(field: HTMLInputElement): void {
    field.type = "text";
    field.closest(".en__field")?.classList.add("hide");
  }
}
