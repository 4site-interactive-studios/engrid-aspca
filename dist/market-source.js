/*!
 * 4Site Market Source
 *
 * Date: Thursday, December 24, 2026 @ 13:45:00 ET
 * By: nick
 *
 */
/******/ (() => { // webpackBootstrap
/******/ 	"use strict";

;// ./node_modules/@babel/runtime/helpers/esm/typeof.js
function _typeof(o) {
  "@babel/helpers - typeof";

  return _typeof = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function (o) {
    return typeof o;
  } : function (o) {
    return o && "function" == typeof Symbol && o.constructor === Symbol && o !== Symbol.prototype ? "symbol" : typeof o;
  }, _typeof(o);
}

;// ./node_modules/@babel/runtime/helpers/esm/toPrimitive.js

function toPrimitive(t, r) {
  if ("object" != _typeof(t) || !t) return t;
  var e = t[Symbol.toPrimitive];
  if (void 0 !== e) {
    var i = e.call(t, r || "default");
    if ("object" != _typeof(i)) return i;
    throw new TypeError("@@toPrimitive must return a primitive value.");
  }
  return ("string" === r ? String : Number)(t);
}

;// ./node_modules/@babel/runtime/helpers/esm/toPropertyKey.js


function toPropertyKey(t) {
  var i = toPrimitive(t, "string");
  return "symbol" == _typeof(i) ? i : i + "";
}

;// ./node_modules/@babel/runtime/helpers/esm/defineProperty.js

function _defineProperty(e, r, t) {
  return (r = toPropertyKey(r)) in e ? Object.defineProperty(e, r, {
    value: t,
    enumerable: !0,
    configurable: !0,
    writable: !0
  }) : e[r] = t, e;
}

;// ./src/scripts/market_source.ts

function ownKeys(e, r) { var t = Object.keys(e); if (Object.getOwnPropertySymbols) { var o = Object.getOwnPropertySymbols(e); r && (o = o.filter(function (r) { return Object.getOwnPropertyDescriptor(e, r).enumerable; })), t.push.apply(t, o); } return t; }
function _objectSpread(e) { for (var r = 1; r < arguments.length; r++) { var t = null != arguments[r] ? arguments[r] : {}; r % 2 ? ownKeys(Object(t), !0).forEach(function (r) { _defineProperty(e, r, t[r]); }) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(t)) : ownKeys(Object(t)).forEach(function (r) { Object.defineProperty(e, r, Object.getOwnPropertyDescriptor(t, r)); }); } return e; }
const DEFAULT_OPTIONS = {
  marketSourceArguments: ["ms"],
  linkArgument: "asrc",
  cookieName: "aspca_ims",
  cookieDays: 400,
  maxLength: 100,
  siteDomains: ["aspca.org"],
  keepLinkMarketSource: true,
  defaultMarketSource: ""
};
class MarketSource {
  static start(options = {}, reconfigure = false) {
    const overrides = _objectSpread(_objectSpread({}, window.MarketSourceOptions || {}), options);
    if (window.__4SiteMarketSource) {
      if (reconfigure) {
        window.__4SiteMarketSource.configure(overrides);
      }
      return window.__4SiteMarketSource;
    }
    window.__4SiteMarketSource = new MarketSource(overrides);
    return window.__4SiteMarketSource;
  }
  constructor(options = {}) {
    _defineProperty(this, "options", void 0);
    _defineProperty(this, "currentValues", {
      initial: "",
      current: ""
    });
    _defineProperty(this, "serializedValue", "");
    this.options = this.normalizeOptions(options);
    document.addEventListener("pointerdown", event => this.updateLinkFromEvent(event), true);
    document.addEventListener("focusin", event => this.updateLinkFromEvent(event), true);
    document.addEventListener("click", event => this.updateLinkFromEvent(event), true);
    this.refresh();
  }
  get values() {
    return _objectSpread({}, this.currentValues);
  }
  get storedValue() {
    return this.serializedValue;
  }
  configure(options) {
    this.options = this.normalizeOptions(options);
    this.refresh();
  }
  refresh() {
    const search = new URLSearchParams(window.location.search);
    const currentUrlSource = this.getFirstSourceArgument(search)?.value || "";
    const passedValues = this.getPassedValues(search);
    const referrerSource = this.getReferrerSource();
    const initial = this.cleanValue(this.getCookieValue() || passedValues?.initial || currentUrlSource || referrerSource);
    const current = this.cleanValue(currentUrlSource || passedValues?.current || referrerSource || this.options.defaultMarketSource);
    this.currentValues = {
      initial,
      current
    };
    this.serializedValue = this.serialize(initial, current);
    if (initial) this.setCookieValue(initial);
    if (this.serializedValue.length > this.options.maxLength) {
      console.warn(`[4Site Market Source] The combined value is ${this.serializedValue.length} characters, over the ${this.options.maxLength}-character limit. It will not be shortened.`);
    }
    if (new URLSearchParams(window.location.search).get("debug") === "true") {
      console.log("[4Site Market Source]", {
        initialMarketSource: initial,
        marketSource: current
      });
    }
  }
  normalizeOptions(options) {
    const sourceArguments = (options.marketSourceArguments || DEFAULT_OPTIONS.marketSourceArguments).filter(name => typeof name === "string" && !!name.trim() && name.trim().toLowerCase() !== "en_txn10").map(name => name.trim());
    const siteDomains = (options.siteDomains || DEFAULT_OPTIONS.siteDomains).filter(domain => typeof domain === "string" && !!domain.trim()).map(domain => domain.trim().toLowerCase().replace(/^\.+/, "").replace(/\.$/, "")).filter(Boolean);
    return {
      marketSourceArguments: sourceArguments.length ? sourceArguments : DEFAULT_OPTIONS.marketSourceArguments,
      linkArgument: options.linkArgument?.trim() || DEFAULT_OPTIONS.linkArgument,
      cookieName: options.cookieName?.trim() || DEFAULT_OPTIONS.cookieName,
      cookieDays: typeof options.cookieDays === "number" && isFinite(options.cookieDays) && options.cookieDays > 0 ? options.cookieDays : DEFAULT_OPTIONS.cookieDays,
      maxLength: typeof options.maxLength === "number" && isFinite(options.maxLength) && options.maxLength > 0 ? options.maxLength : DEFAULT_OPTIONS.maxLength,
      siteDomains: siteDomains.length ? siteDomains : DEFAULT_OPTIONS.siteDomains,
      keepLinkMarketSource: typeof options.keepLinkMarketSource === "boolean" ? options.keepLinkMarketSource : DEFAULT_OPTIONS.keepLinkMarketSource,
      defaultMarketSource: typeof options.defaultMarketSource === "string" ? options.defaultMarketSource.trim() : DEFAULT_OPTIONS.defaultMarketSource
    };
  }
  getPassedValues(search) {
    const value = search.get(this.options.linkArgument);
    if (!value) return null;
    try {
      if (!/^[A-Za-z0-9_-]+$/.test(value)) return null;
      const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
      const padded = base64 + "=".repeat((4 - base64.length % 4) % 4);
      const binary = window.atob(padded);
      const bytes = Uint8Array.from(binary, character => character.charCodeAt(0));
      const parsed = JSON.parse(new TextDecoder().decode(bytes));
      if (!Array.isArray(parsed) || parsed.length !== 2 || typeof parsed[0] !== "string" || typeof parsed[1] !== "string") {
        return null;
      }
      return {
        initial: this.cleanValue(parsed[0]),
        current: this.cleanValue(parsed[1])
      };
    } catch {
      return null;
    }
  }
  encodePassedValues(values) {
    const bytes = new TextEncoder().encode(JSON.stringify([values.initial, values.current]));
    let binary = "";
    bytes.forEach(byte => {
      binary += String.fromCharCode(byte);
    });
    return window.btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  getReferrerSource() {
    try {
      const referrer = new URL(document.referrer);
      if (referrer.protocol !== "http:" && referrer.protocol !== "https:" || !this.isTrustedHostname(referrer.hostname)) {
        return "";
      }
      return this.getFirstSourceArgument(referrer.searchParams)?.value || "";
    } catch {
      return "";
    }
  }
  getFirstSourceArgument(search) {
    for (const name of this.options.marketSourceArguments) {
      for (const value of search.getAll(name)) {
        const cleaned = this.cleanValue(value);
        if (cleaned) return {
          name,
          value: cleaned
        };
      }
    }
    return null;
  }
  getCookieValue() {
    try {
      for (const cookie of document.cookie.split(";")) {
        const separator = cookie.indexOf("=");
        if (separator < 0) continue;
        const name = decodeURIComponent(cookie.slice(0, separator).trim());
        if (name !== this.options.cookieName) continue;
        return this.cleanValue(decodeURIComponent(cookie.slice(separator + 1).trim()));
      }
    } catch {
      return "";
    }
    return "";
  }
  setCookieValue(value) {
    try {
      const expires = new Date(Date.now() + this.options.cookieDays * 86400000).toUTCString();
      const domain = this.getMatchingDomain(window.location.hostname);
      const attributes = [`Expires=${expires}`, "Path=/", "Secure", "SameSite=Lax"];
      if (domain) attributes.push(`Domain=.${domain}`);
      document.cookie = `${encodeURIComponent(this.options.cookieName)}=${encodeURIComponent(value)}; ${attributes.join("; ")}`;
    } catch {
      // A blocked or unavailable cookie store must not stop link propagation.
    }
  }
  isTrustedHostname(hostname) {
    return this.getMatchingDomain(hostname) !== "";
  }
  getMatchingDomain(hostname) {
    const normalized = hostname.toLowerCase().replace(/\.$/, "");
    return this.options.siteDomains.find(domain => normalized === domain || normalized.endsWith(`.${domain}`)) || "";
  }
  updateLinkFromEvent(event) {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const anchor = target.closest("a[href]");
    if (!anchor) return;
    this.updateLink(anchor);
  }
  updateLink(anchor) {
    const originalHref = anchor.getAttribute("href")?.trim();
    if (!originalHref || originalHref.startsWith("#")) return;
    let url;
    try {
      url = new URL(anchor.href, document.baseURI);
    } catch {
      return;
    }
    if (url.protocol !== "http:" && url.protocol !== "https:" || !this.isTrustedHostname(url.hostname)) {
      return;
    }
    const linkSource = this.getFirstSourceArgument(url.searchParams);
    const {
      initial,
      current
    } = this.currentValues;
    if (linkSource && !this.options.keepLinkMarketSource) {
      if (!current) return;
      this.setQueryArgument(url, linkSource.name, current);
      this.setQueryArgument(url, this.options.linkArgument, this.encodePassedValues({
        initial,
        current
      }));
    } else if (linkSource) {
      if (initial) {
        this.setQueryArgument(url, this.options.linkArgument, this.encodePassedValues({
          initial,
          current: linkSource.value
        }));
      } else {
        this.removeQueryArgument(url, this.options.linkArgument);
      }
    } else if (initial || current) {
      this.setQueryArgument(url, this.options.linkArgument, this.encodePassedValues({
        initial,
        current
      }));
    } else {
      this.removeQueryArgument(url, this.options.linkArgument);
    }
    anchor.href = url.href;
  }
  setQueryArgument(url, name, value) {
    const parts = url.search ? url.search.slice(1).split("&") : [];
    const updated = [];
    let found = false;
    parts.forEach(part => {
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
  removeQueryArgument(url, name) {
    const parts = url.search ? url.search.slice(1).split("&") : [];
    const updated = parts.filter(part => {
      const separator = part.indexOf("=");
      const rawName = separator >= 0 ? part.slice(0, separator) : part;
      return this.decodeQueryName(rawName) !== name;
    });
    url.search = updated.join("&");
  }
  decodeQueryName(name) {
    try {
      return decodeURIComponent(name.replace(/\+/g, " "));
    } catch {
      return "";
    }
  }
  serialize(initial, current) {
    if (!initial && !current) return "";
    return `${initial.replace(/,/g, "%2C")},${current.replace(/,/g, "%2C")}`;
  }
  cleanValue(value) {
    return typeof value === "string" ? value.trim() : "";
  }
}
;// ./src/market-source.ts

MarketSource.start();
/******/ })()
;