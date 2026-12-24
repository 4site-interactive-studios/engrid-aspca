export interface MarketSourceOptions {
  marketSourceArguments?: string[];
  linkArgument?: string;
  cookieName?: string;
  cookieDays?: number;
  maxLength?: number;
  siteDomains?: string[];
  keepLinkMarketSource?: boolean;
  defaultMarketSource?: string;
}

export interface MarketSourceValues {
  initial: string;
  current: string;
}

interface SourceArgument {
  name: string;
  value: string;
}

declare global {
  interface Window {
    MarketSourceOptions?: MarketSourceOptions;
    __4SiteMarketSource?: MarketSource;
  }
}

const DEFAULT_OPTIONS: Required<MarketSourceOptions> = {
  marketSourceArguments: ["ms"],
  linkArgument: "asrc",
  cookieName: "aspca_ims",
  cookieDays: 400,
  maxLength: 100,
  siteDomains: ["aspca.org"],
  keepLinkMarketSource: true,
  defaultMarketSource: "",
};

export class MarketSource {
  private options: Required<MarketSourceOptions>;
  private currentValues: MarketSourceValues = { initial: "", current: "" };
  private serializedValue = "";

  static start(options: MarketSourceOptions = {}, reconfigure = false) {
    const overrides = {
      ...(window.MarketSourceOptions || {}),
      ...options,
    };
    if (window.__4SiteMarketSource) {
      if (reconfigure) {
        window.__4SiteMarketSource.configure(overrides);
      }
      return window.__4SiteMarketSource;
    }

    window.__4SiteMarketSource = new MarketSource(overrides);
    return window.__4SiteMarketSource;
  }

  constructor(options: MarketSourceOptions = {}) {
    this.options = this.normalizeOptions(options);
    document.addEventListener(
      "pointerdown",
      (event) => this.updateLinkFromEvent(event),
      true
    );
    document.addEventListener(
      "focusin",
      (event) => this.updateLinkFromEvent(event),
      true
    );
    document.addEventListener(
      "click",
      (event) => this.updateLinkFromEvent(event),
      true
    );
    this.refresh();
  }

  get values(): MarketSourceValues {
    return { ...this.currentValues };
  }

  get storedValue(): string {
    return this.serializedValue;
  }

  private configure(options: MarketSourceOptions): void {
    this.options = this.normalizeOptions(options);
    this.refresh();
  }

  private refresh(): void {
    const search = new URLSearchParams(window.location.search);
    const currentUrlSource = this.getFirstSourceArgument(search)?.value || "";
    const passedValues = this.getPassedValues(search);
    const referrerSource = this.getReferrerSource();

    const initial = this.cleanValue(
      this.getCookieValue() ||
        passedValues?.initial ||
        currentUrlSource ||
        referrerSource
    );
    const current = this.cleanValue(
      currentUrlSource ||
        passedValues?.current ||
        referrerSource ||
        this.options.defaultMarketSource
    );

    this.currentValues = { initial, current };
    this.serializedValue = this.serialize(initial, current);

    if (initial) this.setCookieValue(initial);

    if (this.serializedValue.length > this.options.maxLength) {
      console.warn(
        `[4Site Market Source] The combined value is ${this.serializedValue.length} characters, over the ${this.options.maxLength}-character limit. It will not be shortened.`
      );
    }

    if (new URLSearchParams(window.location.search).get("debug") === "true") {
      console.log("[4Site Market Source]", {
        initialMarketSource: initial,
        marketSource: current,
      });
    }
  }

  private normalizeOptions(
    options: MarketSourceOptions
  ): Required<MarketSourceOptions> {
    const sourceArguments = (
      options.marketSourceArguments || DEFAULT_OPTIONS.marketSourceArguments
    )
      .filter(
        (name) =>
          typeof name === "string" &&
          !!name.trim() &&
          name.trim().toLowerCase() !== "en_txn10"
      )
      .map((name) => name.trim());
    const siteDomains = (options.siteDomains || DEFAULT_OPTIONS.siteDomains)
      .filter((domain) => typeof domain === "string" && !!domain.trim())
      .map((domain) =>
        domain.trim().toLowerCase().replace(/^\.+/, "").replace(/\.$/, "")
      )
      .filter(Boolean);

    return {
      marketSourceArguments: sourceArguments.length
        ? sourceArguments
        : DEFAULT_OPTIONS.marketSourceArguments,
      linkArgument:
        options.linkArgument?.trim() || DEFAULT_OPTIONS.linkArgument,
      cookieName: options.cookieName?.trim() || DEFAULT_OPTIONS.cookieName,
      cookieDays:
        typeof options.cookieDays === "number" &&
        isFinite(options.cookieDays) &&
        options.cookieDays > 0
          ? options.cookieDays
          : DEFAULT_OPTIONS.cookieDays,
      maxLength:
        typeof options.maxLength === "number" &&
        isFinite(options.maxLength) &&
        options.maxLength > 0
          ? options.maxLength
          : DEFAULT_OPTIONS.maxLength,
      siteDomains: siteDomains.length
        ? siteDomains
        : DEFAULT_OPTIONS.siteDomains,
      keepLinkMarketSource:
        typeof options.keepLinkMarketSource === "boolean"
          ? options.keepLinkMarketSource
          : DEFAULT_OPTIONS.keepLinkMarketSource,
      defaultMarketSource:
        typeof options.defaultMarketSource === "string"
          ? options.defaultMarketSource.trim()
          : DEFAULT_OPTIONS.defaultMarketSource,
    };
  }

  private getPassedValues(search: URLSearchParams): MarketSourceValues | null {
    const value = search.get(this.options.linkArgument);
    if (!value) return null;

    try {
      if (!/^[A-Za-z0-9_-]+$/.test(value)) return null;
      const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
      const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
      const binary = window.atob(padded);
      const bytes = Uint8Array.from(binary, (character) =>
        character.charCodeAt(0)
      );
      const parsed = JSON.parse(new TextDecoder().decode(bytes));
      if (
        !Array.isArray(parsed) ||
        parsed.length !== 2 ||
        typeof parsed[0] !== "string" ||
        typeof parsed[1] !== "string"
      ) {
        return null;
      }
      return {
        initial: this.cleanValue(parsed[0]),
        current: this.cleanValue(parsed[1]),
      };
    } catch {
      return null;
    }
  }

  private encodePassedValues(values: MarketSourceValues): string {
    const bytes = new TextEncoder().encode(
      JSON.stringify([values.initial, values.current])
    );
    let binary = "";
    bytes.forEach((byte) => {
      binary += String.fromCharCode(byte);
    });
    return window
      .btoa(binary)
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "");
  }

  private getReferrerSource(): string {
    try {
      const referrer = new URL(document.referrer);
      if (
        (referrer.protocol !== "http:" && referrer.protocol !== "https:") ||
        !this.isTrustedHostname(referrer.hostname)
      ) {
        return "";
      }
      return this.getFirstSourceArgument(referrer.searchParams)?.value || "";
    } catch {
      return "";
    }
  }

  private getFirstSourceArgument(
    search: URLSearchParams
  ): SourceArgument | null {
    for (const name of this.options.marketSourceArguments) {
      for (const value of search.getAll(name)) {
        const cleaned = this.cleanValue(value);
        if (cleaned) return { name, value: cleaned };
      }
    }
    return null;
  }

  private getCookieValue(): string {
    try {
      for (const cookie of document.cookie.split(";")) {
        const separator = cookie.indexOf("=");
        if (separator < 0) continue;
        const name = decodeURIComponent(cookie.slice(0, separator).trim());
        if (name !== this.options.cookieName) continue;
        return this.cleanValue(
          decodeURIComponent(cookie.slice(separator + 1).trim())
        );
      }
    } catch {
      return "";
    }
    return "";
  }

  private setCookieValue(value: string): void {
    try {
      const expires = new Date(
        Date.now() + this.options.cookieDays * 86400000
      ).toUTCString();
      const domain = this.getMatchingDomain(window.location.hostname);
      const attributes = [
        `Expires=${expires}`,
        "Path=/",
        "Secure",
        "SameSite=Lax",
      ];
      if (domain) attributes.push(`Domain=.${domain}`);
      document.cookie = `${encodeURIComponent(
        this.options.cookieName
      )}=${encodeURIComponent(value)}; ${attributes.join("; ")}`;
    } catch {
      // A blocked or unavailable cookie store must not stop link propagation.
    }
  }

  private isTrustedHostname(hostname: string): boolean {
    return this.getMatchingDomain(hostname) !== "";
  }

  private getMatchingDomain(hostname: string): string {
    const normalized = hostname.toLowerCase().replace(/\.$/, "");
    return (
      this.options.siteDomains.find(
        (domain) => normalized === domain || normalized.endsWith(`.${domain}`)
      ) || ""
    );
  }

  private updateLinkFromEvent(event: Event): void {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const anchor = target.closest<HTMLAnchorElement>("a[href]");
    if (!anchor) return;
    this.updateLink(anchor);
  }

  private updateLink(anchor: HTMLAnchorElement): void {
    const originalHref = anchor.getAttribute("href")?.trim();
    if (!originalHref || originalHref.startsWith("#")) return;

    let url: URL;
    try {
      url = new URL(anchor.href, document.baseURI);
    } catch {
      return;
    }
    if (
      (url.protocol !== "http:" && url.protocol !== "https:") ||
      !this.isTrustedHostname(url.hostname)
    ) {
      return;
    }

    const linkSource = this.getFirstSourceArgument(url.searchParams);
    const { initial, current } = this.currentValues;

    if (linkSource && !this.options.keepLinkMarketSource) {
      if (!current) return;
      this.setQueryArgument(url, linkSource.name, current);
      this.setQueryArgument(
        url,
        this.options.linkArgument,
        this.encodePassedValues({ initial, current })
      );
    } else if (linkSource) {
      if (initial) {
        this.setQueryArgument(
          url,
          this.options.linkArgument,
          this.encodePassedValues({ initial, current: linkSource.value })
        );
      } else {
        this.removeQueryArgument(url, this.options.linkArgument);
      }
    } else if (initial || current) {
      this.setQueryArgument(
        url,
        this.options.linkArgument,
        this.encodePassedValues({ initial, current })
      );
    } else {
      this.removeQueryArgument(url, this.options.linkArgument);
    }

    anchor.href = url.href;
  }

  private setQueryArgument(url: URL, name: string, value: string): void {
    const parts = url.search ? url.search.slice(1).split("&") : [];
    const updated: string[] = [];
    let found = false;

    parts.forEach((part) => {
      const separator = part.indexOf("=");
      const rawName = separator >= 0 ? part.slice(0, separator) : part;
      if (this.decodeQueryName(rawName) !== name) {
        updated.push(part);
        return;
      }
      if (found) return;
      found = true;
      updated.push(`${rawName}=${encodeURIComponent(value)}`);
    });

    if (!found) {
      updated.push(`${encodeURIComponent(name)}=${encodeURIComponent(value)}`);
    }
    url.search = updated.join("&");
  }

  private removeQueryArgument(url: URL, name: string): void {
    const parts = url.search ? url.search.slice(1).split("&") : [];
    const updated = parts.filter((part) => {
      const separator = part.indexOf("=");
      const rawName = separator >= 0 ? part.slice(0, separator) : part;
      return this.decodeQueryName(rawName) !== name;
    });
    url.search = updated.join("&");
  }

  private decodeQueryName(name: string): string {
    try {
      return decodeURIComponent(name.replace(/\+/g, " "));
    } catch {
      return "";
    }
  }

  private serialize(initial: string, current: string): string {
    if (!initial && !current) return "";
    return `${initial.replace(/,/g, "%2C")},${current.replace(/,/g, "%2C")}`;
  }

  private cleanValue(value: string): string {
    return typeof value === "string" ? value.trim() : "";
  }
}
