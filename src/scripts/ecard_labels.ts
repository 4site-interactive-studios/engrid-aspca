import { ENGrid } from "@4site/engrid-scripts";

export class EcardLabels {
  private giftReasonCapable = false;
  private selectedGiftReason: string | null = null;
  private iframeVisible = false;
  private handshakeAttempts = 0;
  private handshakeTimer: ReturnType<typeof setInterval> | null = null;

  constructor() {
    const pageType = ENGrid.getPageType();
    if (pageType === "DONATION") {
      this.setupDonationPage();
      return;
    }
    if (pageType !== "ECARD") return;

    const thumbs = Array.from(
      document.querySelectorAll<HTMLElement>(".en__ecarditems__thumb")
    );
    thumbs.forEach((thumb) => this.addLabel(thumb));

    if (thumbs.length && this.inIframe()) {
      this.setupEmbeddedEcardPage(thumbs);
    }
  }

  private addLabel(thumb: HTMLElement) {
    const image = thumb.querySelector<HTMLImageElement>("img");
    if (!image) return;

    const text = this.getLabelText(image);
    if (!text || thumb.querySelector(".engrid-ecard-label")) return;

    const label = document.createElement("span");
    label.className = "engrid-ecard-label";
    label.textContent = text;
    thumb.appendChild(label);
  }

  private getLabelText(image: HTMLImageElement): string | null {
    let filename: string;
    try {
      const url = new URL(image.src, document.baseURI);
      filename = url.pathname.substring(url.pathname.lastIndexOf("/") + 1);
    } catch {
      return null;
    }

    const match = filename.match(/^ecard_(.+)_thumb\.[^.]+$/i);
    if (!match) return null;

    return match[1]
      .split("_")
      .filter(Boolean)
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(" ");
  }

  private getGiftReason(image: HTMLImageElement): string | null {
    return this.getLabelText(image)?.toLowerCase().replace(/\s+/g, "_") || null;
  }

  private setupEmbeddedEcardPage(thumbs: HTMLElement[]) {
    const syncSelectedGiftReason = () => {
      const selectedThumb = thumbs.find((thumb) =>
        thumb.classList.contains("thumb--active")
      );
      const image = selectedThumb?.querySelector<HTMLImageElement>("img");
      this.selectedGiftReason = image ? this.getGiftReason(image) : null;
      this.sendSelectedGiftReason();
    };

    const observer = new MutationObserver(syncSelectedGiftReason);
    thumbs.forEach((thumb) => {
      observer.observe(thumb, {
        attributes: true,
        attributeFilter: ["class"],
      });
    });
    syncSelectedGiftReason();

    const iframe = window.frameElement as HTMLIFrameElement | null;
    if (!iframe) return;
    this.iframeVisible = this.isIframeVisible(iframe);

    const syncIframeVisibility = () => {
      const visible = this.isIframeVisible(iframe);
      const becameVisible = visible && !this.iframeVisible;
      this.iframeVisible = visible;
      if (becameVisible) this.sendSelectedGiftReason();
    };
    const visibilityObserver = new MutationObserver(syncIframeVisibility);
    let visibilityTarget: HTMLElement | null = iframe;
    while (visibilityTarget) {
      visibilityObserver.observe(visibilityTarget, {
        attributes: true,
        attributeFilter: ["class", "hidden", "style"],
      });
      visibilityTarget = visibilityTarget.parentElement;
    }
    iframe.ownerDocument.defaultView?.addEventListener(
      "resize",
      syncIframeVisibility
    );

    window.addEventListener("message", (e) => {
      if (
        e.source !== window.parent ||
        e.origin !== location.origin ||
        e.data?.action !== "ecard_gift_reason_available"
      ) {
        return;
      }

      this.giftReasonCapable = true;
      if (this.handshakeTimer) {
        clearInterval(this.handshakeTimer);
        this.handshakeTimer = null;
      }
      syncSelectedGiftReason();
    });

    this.sendGiftReasonHandshake();
    this.handshakeTimer = setInterval(
      () => this.sendGiftReasonHandshake(),
      250
    );
  }

  private sendGiftReasonHandshake() {
    window.parent.postMessage(
      { action: "ecard_gift_reason_handshake" },
      location.origin
    );
    this.handshakeAttempts++;
    if (this.handshakeAttempts >= 8 && this.handshakeTimer) {
      clearInterval(this.handshakeTimer);
      this.handshakeTimer = null;
    }
  }

  private sendSelectedGiftReason() {
    const iframe = window.frameElement as HTMLIFrameElement | null;
    if (
      !this.giftReasonCapable ||
      !this.selectedGiftReason ||
      !iframe ||
      !this.isIframeVisible(iframe)
    ) {
      return;
    }
    window.parent.postMessage(
      {
        action: "set_ecard_gift_reason",
        value: this.selectedGiftReason,
      },
      location.origin
    );
  }

  private isIframeVisible(iframe: HTMLIFrameElement): boolean {
    if (!iframe.getClientRects().length) return false;
    const view = iframe.ownerDocument.defaultView;
    if (!view) return false;

    const style = view.getComputedStyle(iframe);
    return style.display !== "none" && style.visibility !== "hidden";
  }

  private setupDonationPage() {
    const select = document.querySelector<HTMLSelectElement>(
      'select[name="transaction.gftrsn"]'
    );
    if (!select) return;

    window.addEventListener("message", (e) => {
      if (e.origin !== location.origin || !e.data?.action) return;
      if (!this.getIframeBySource(e.source)) return;

      switch (e.data.action) {
        case "ecard_gift_reason_handshake":
          (e.source as Window).postMessage(
            { action: "ecard_gift_reason_available" },
            e.origin
          );
          break;
        case "set_ecard_gift_reason":
          this.setGiftReason(select, e.data.value);
          break;
      }
    });
  }

  private setGiftReason(select: HTMLSelectElement, value: string) {
    if (
      !Array.from(select.options).some((option) => option.value === value) ||
      select.value === value
    ) {
      return;
    }

    select.value = value;
    select.dispatchEvent(new Event("change", { bubbles: true }));
  }

  private getIframeBySource(source: MessageEventSource | null) {
    return (
      Array.from(document.querySelectorAll("iframe")).find(
        (iframe) => iframe.contentWindow === source
      ) || null
    );
  }

  private inIframe() {
    try {
      return window.self !== window.top;
    } catch (e) {
      return true;
    }
  }
}
