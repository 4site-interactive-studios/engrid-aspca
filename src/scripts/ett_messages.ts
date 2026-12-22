export interface ETTMessage {
  title: string;
  message: string;
}

interface ETTMessageRequest {
  iframe: HTMLIFrameElement;
  origin: string;
}

declare global {
  interface Window {
    PossibleMessages?: ETTMessage[];
    __engridETTMessagesParent?: ETTMessagesParent;
  }
}

function isValidETTMessage(message: unknown): message is ETTMessage {
  if (!message || typeof message !== "object") return false;
  const candidate = message as ETTMessage;
  return (
    typeof candidate.title === "string" &&
    typeof candidate.message === "string" &&
    !!candidate.title.trim() &&
    !!candidate.message.trim()
  );
}

const MODAL_ID = "engrid-ett-message-modal";
const STYLES_ID = "engrid-ett-message-styles";
const MODAL_STYLES = `
  a[href="#showmsg"][hidden] {
    display: none !important;
  }

  .engrid-ett-message {
    align-items: center;
    background: rgba(0, 0, 0, 0.65);
    display: flex;
    inset: 0;
    justify-content: center;
    padding: 24px;
    position: fixed;
    z-index: 100000;
  }

  .engrid-ett-message__dialog {
    background: #ffffff;
    border-radius: 8px;
    box-shadow: 0 16px 48px rgba(0, 0, 0, 0.3);
    box-sizing: border-box;
    color: var(--color_navy, #17233c);
    display: flex;
    flex-direction: column;
    font-family: Arial, Helvetica, sans-serif;
    max-height: calc(100vh - 48px);
    max-height: calc(100dvh - 48px);
    max-width: 560px;
    overflow: hidden;
    padding: 40px;
    position: relative;
    width: 100%;
  }

  .engrid-ett-message__content {
    min-height: 0;
    overflow-y: auto;
  }

  .engrid-ett-message__title {
    color: inherit;
    font-size: 1rem;
    font-weight: 700;
    line-height: 1.6;
    margin: 0 0 8px;
  }

  .engrid-ett-message__message:first-child .engrid-ett-message__title {
    padding-right: 40px;
  }

  .engrid-ett-message__body {
    font-size: 1rem;
    line-height: 1.6;
    margin: 0;
    overflow-wrap: anywhere;
    white-space: pre-line;
  }

  .engrid-ett-message hr {
    border: 0;
    border-top: 1px solid rgba(0, 0, 0, 0.2);
    margin: 24px 0;
  }

  .engrid-ett-message__close {
    align-items: center;
    appearance: none;
    background: transparent;
    border: 0;
    border-radius: 50%;
    color: inherit;
    cursor: pointer;
    display: flex;
    font-family: Arial, Helvetica, sans-serif;
    font-size: 2rem;
    height: 44px;
    justify-content: center;
    line-height: 1;
    margin: 0;
    padding: 0;
    position: absolute;
    right: 8px;
    top: 8px;
    width: 44px;
  }

  .engrid-ett-message__close:hover {
    background: rgba(0, 0, 0, 0.08);
  }

  .engrid-ett-message__close:focus-visible {
    outline: 3px solid var(--color_orange, #ff5000);
    outline-offset: 2px;
  }

  @media (max-width: 600px) {
    .engrid-ett-message {
      padding: 16px;
    }

    .engrid-ett-message__dialog {
      max-height: calc(100vh - 32px);
      max-height: calc(100dvh - 32px);
      padding: 32px 24px;
    }
  }
`;

class ETTMessageModal {
  private overlay: HTMLElement | null = null;
  private returnFocus: HTMLElement | null = null;
  private inertElements: HTMLElement[] = [];
  private previousBodyOverflow = "";
  private onClose: (() => void) | null = null;

  constructor() {
    document.addEventListener("keydown", (event) => this.handleKeydown(event));
  }

  static ensureStyles() {
    if (document.getElementById(STYLES_ID)) return;
    const styles = document.createElement("style");
    styles.id = STYLES_ID;
    styles.textContent = MODAL_STYLES;
    document.head.appendChild(styles);
  }

  show(
    messages: ETTMessage[],
    returnFocus: HTMLElement,
    onClose: (() => void) | null = null
  ) {
    if (!messages.length) return;
    ETTMessageModal.ensureStyles();

    if (!this.overlay) {
      this.previousBodyOverflow = document.body.style.overflow;
      this.overlay = this.createModal();
      document.body.appendChild(this.overlay);
      this.setPageInert(true);
      document.body.style.overflow = "hidden";
    }

    this.returnFocus = returnFocus;
    this.onClose = onClose;

    const content = this.overlay.querySelector<HTMLElement>(
      ".engrid-ett-message__content"
    );
    const closeButton = this.overlay.querySelector<HTMLButtonElement>(
      ".engrid-ett-message__close"
    );

    if (!content || !closeButton) return;
    content.textContent = "";

    messages.forEach((message, index) => {
      const section = document.createElement("section");
      const titleId = `engrid-ett-message-title-${index + 1}`;
      section.className = "engrid-ett-message__message";
      section.setAttribute("aria-labelledby", titleId);

      const title = document.createElement("p");
      title.className = "engrid-ett-message__title";
      title.id = titleId;
      const titleText = document.createElement("strong");
      titleText.textContent = message.title;
      title.appendChild(titleText);

      const body = document.createElement("p");
      body.className = "engrid-ett-message__body";
      body.textContent = message.message;

      section.appendChild(title);
      section.appendChild(body);
      content.appendChild(section);

      if (index < messages.length - 1) {
        content.appendChild(document.createElement("hr"));
      }
    });

    content.scrollTop = 0;
    closeButton.focus();
  }

  close() {
    if (!this.overlay) return;

    const returnFocus = this.returnFocus;
    const onClose = this.onClose;
    this.overlay.remove();
    this.overlay = null;
    this.returnFocus = null;
    this.onClose = null;
    this.setPageInert(false);
    document.body.style.overflow = this.previousBodyOverflow;

    if (returnFocus?.isConnected) returnFocus.focus();
    onClose?.();
  }

  private createModal() {
    const overlay = document.createElement("div");
    overlay.className = "engrid-ett-message";
    overlay.id = MODAL_ID;
    overlay.innerHTML = `
      <div
        class="engrid-ett-message__dialog"
        role="dialog"
        aria-modal="true"
        aria-label="ETT messages"
      >
        <div class="engrid-ett-message__content"></div>
        <button
          class="engrid-ett-message__close"
          type="button"
          aria-label="Close message"
        ><span aria-hidden="true">×</span></button>
      </div>
    `;

    overlay
      .querySelector<HTMLButtonElement>(".engrid-ett-message__close")
      ?.addEventListener("click", () => this.close());
    return overlay;
  }

  private handleKeydown(event: KeyboardEvent) {
    if (!this.overlay) return;

    if (event.key === "Escape") {
      event.preventDefault();
      this.close();
      return;
    }

    if (event.key !== "Tab") return;

    const focusableElements = Array.from(
      this.overlay.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
    ).filter((element) => !element.hasAttribute("hidden"));

    if (!focusableElements.length) {
      event.preventDefault();
      return;
    }

    const first = focusableElements[0];
    const last = focusableElements[focusableElements.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  private setPageInert(inert: boolean) {
    if (!inert) {
      this.inertElements.forEach((element) => element.removeAttribute("inert"));
      this.inertElements = [];
      return;
    }

    if (!this.overlay) return;
    let element: HTMLElement | null = this.overlay;
    while (element && element !== document.body) {
      const parent: HTMLElement | null = element.parentElement;
      if (parent) {
        Array.from(parent.children).forEach((sibling) => {
          if (
            sibling !== element &&
            sibling instanceof HTMLElement &&
            !sibling.hasAttribute("inert")
          ) {
            sibling.setAttribute("inert", "");
            this.inertElements.push(sibling);
          }
        });
      }
      element = parent;
    }
  }
}

export class ETTMessagesParent {
  private modal = new ETTMessageModal();
  private request: ETTMessageRequest | null = null;

  static start() {
    if (window.__engridETTMessagesParent) return;
    window.__engridETTMessagesParent = new ETTMessagesParent();
  }

  constructor() {
    window.addEventListener("message", (event) => this.handleMessage(event));
  }

  private handleMessage(event: MessageEvent) {
    if (!event.data?.action) return;

    const iframe = this.getIframeBySource(event.source);
    if (!iframe || !this.isExpectedOrigin(event, iframe)) return;

    switch (event.data.action) {
      case "ett_messages_handshake":
        iframe.contentWindow?.postMessage(
          { action: "ett_messages_available" },
          this.targetOrigin(event.origin)
        );
        break;
      case "show_ett_message":
        this.showMessages(event.data.messages, iframe, event.origin);
        break;
    }
  }

  private showMessages(
    messages: ETTMessage[],
    iframe: HTMLIFrameElement,
    origin: string
  ) {
    if (
      !Array.isArray(messages) ||
      !messages.length ||
      !messages.every(isValidETTMessage)
    ) {
      return;
    }

    this.request = { iframe, origin };
    this.modal.show(messages, iframe, () => {
      if (!this.request) return;
      const request = this.request;
      this.request = null;
      request.iframe.contentWindow?.postMessage(
        { action: "ett_message_closed" },
        this.targetOrigin(request.origin)
      );
    });
  }

  private getIframeBySource(source: MessageEventSource | null) {
    return (
      Array.from(document.querySelectorAll("iframe")).find(
        (iframe) => iframe.contentWindow === source
      ) || null
    );
  }

  private isExpectedOrigin(event: MessageEvent, iframe: HTMLIFrameElement) {
    const src = iframe.getAttribute("src");
    if (!src || src === "about:blank" || iframe.hasAttribute("srcdoc")) {
      return event.origin === location.origin;
    }

    try {
      const expectedOrigin = new URL(src, document.baseURI).origin;
      return expectedOrigin === "null" || event.origin === expectedOrigin;
    } catch {
      return false;
    }
  }

  private targetOrigin(origin: string) {
    return origin && origin !== "null" ? origin : "*";
  }
}

export class ETTMessages {
  private messages: ETTMessage[];
  private triggers: HTMLAnchorElement[];
  private embedded: boolean;
  private parentCapable = false;
  private parentOrigin = "*";
  private handshakeAttempts = 0;
  private handshakeTimer: ReturnType<typeof setInterval> | null = null;
  private activeTrigger: HTMLAnchorElement | null = null;
  private modal: ETTMessageModal | null = null;

  constructor() {
    ETTMessagesParent.start();
    ETTMessageModal.ensureStyles();
    this.messages = this.getPossibleMessages();
    this.triggers = Array.from(
      document.querySelectorAll<HTMLAnchorElement>('a[href="#showmsg"]')
    );
    this.embedded = this.inIframe();

    this.triggers.forEach((trigger) => {
      trigger.setAttribute("aria-haspopup", "dialog");
      trigger.setAttribute("aria-controls", MODAL_ID);
      trigger.addEventListener("click", (event) => {
        event.preventDefault();
        this.openMessage(trigger);
      });
    });

    if (!this.messages.length) {
      this.setTriggersVisible(false);
      return;
    }

    if (this.embedded) {
      this.setupEmbeddedPage();
    } else {
      this.setTriggersVisible(true);
    }
  }

  private getPossibleMessages() {
    if (!Array.isArray(window.PossibleMessages)) return [];
    return window.PossibleMessages.filter(isValidETTMessage);
  }

  private setupEmbeddedPage() {
    this.setTriggersVisible(false);
    this.parentOrigin = this.getParentOrigin();

    window.addEventListener("message", (event) => {
      if (event.source !== window.parent || !event.data?.action) return;
      if (this.parentOrigin !== "*" && event.origin !== this.parentOrigin) {
        return;
      }

      switch (event.data.action) {
        case "ett_messages_available":
          this.parentCapable = true;
          this.parentOrigin = this.targetOrigin(event.origin);
          if (this.handshakeTimer) {
            clearInterval(this.handshakeTimer);
            this.handshakeTimer = null;
          }
          this.setTriggersVisible(true);
          break;
        case "ett_message_closed":
          if (this.activeTrigger?.isConnected) this.activeTrigger.focus();
          this.activeTrigger = null;
          break;
      }
    });

    this.sendHandshake();
    this.handshakeTimer = setInterval(() => this.sendHandshake(), 250);
  }

  private sendHandshake() {
    window.parent.postMessage(
      { action: "ett_messages_handshake" },
      this.parentOrigin
    );
    this.handshakeAttempts++;
    if (this.handshakeAttempts >= 8 && this.handshakeTimer) {
      clearInterval(this.handshakeTimer);
      this.handshakeTimer = null;
    }
  }

  private openMessage(trigger: HTMLAnchorElement) {
    if (this.embedded && !this.parentCapable) return;

    this.activeTrigger = trigger;

    if (this.embedded) {
      window.parent.postMessage(
        {
          action: "show_ett_message",
          messages: this.messages,
        },
        this.parentOrigin
      );
      return;
    }

    if (!this.modal) this.modal = new ETTMessageModal();
    this.modal.show(this.messages, trigger);
  }

  private setTriggersVisible(visible: boolean) {
    this.triggers.forEach((trigger) => {
      trigger.hidden = !visible;
    });
  }

  private getParentOrigin() {
    try {
      return this.targetOrigin(new URL(document.referrer).origin);
    } catch {
      return "*";
    }
  }

  private targetOrigin(origin: string) {
    return origin && origin !== "null" ? origin : "*";
  }

  private inIframe() {
    try {
      return window.self !== window.top;
    } catch {
      return true;
    }
  }
}
