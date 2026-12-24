import type { App } from "@4site/engrid-scripts";
import { EnForm } from "@4site/engrid-scripts";
import * as cookie from "@4site/engrid-scripts/dist/cookie";

// "Other 1" on the transaction record, so each gift keeps its own GCLID.
// Engaging Networks doesn't record it on advocacy or data capture pages.
const GCLID_FIELD_NAME = "transaction.othamt1";
const GOOGLE_CLICK_COOKIE_NAME = "_gcl_aw";

export class Gclid {
  private app: typeof App;

  constructor(app: typeof App) {
    this.app = app;
    if (this.app.getPageType() !== "DONATION") return;

    this.sync();
    EnForm.getInstance().onIntentSubmit.subscribe(() => this.sync());
  }

  private sync(): void {
    const value = this.getValue();
    const existingFields = Array.from(
      document.querySelectorAll<HTMLInputElement>(
        `input[name="${GCLID_FIELD_NAME}"]`
      )
    );
    const field =
      existingFields[0] || this.app.createHiddenInput(GCLID_FIELD_NAME, value);

    existingFields.slice(1).forEach((duplicate) => {
      this.hideField(duplicate);
      duplicate.remove();
    });

    this.hideField(field);
    this.app.setFieldValue(GCLID_FIELD_NAME, value, false);
  }

  private getValue(): string {
    return this.getUrlValue() || this.getCookieValue() || "";
  }

  private getUrlValue(): string | null {
    return new URLSearchParams(window.location.search).get("gclid") || null;
  }

  private getCookieValue(): string | null {
    const value = cookie.get(GOOGLE_CLICK_COOKIE_NAME);
    if (!value) return null;

    const segments = value.split(".");
    if (segments.length < 3 || segments[0] !== "GCL") return null;

    return segments[segments.length - 1] || null;
  }

  private hideField(field: HTMLInputElement): void {
    field.type = "hidden";
    field.closest(".en__field")?.classList.add("hide");

    if (!field.id) return;
    const label = document.querySelector<HTMLLabelElement>(
      `label[for="${field.id}"]`
    );
    if (label) label.hidden = true;
  }
}
