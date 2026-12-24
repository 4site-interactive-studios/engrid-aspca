# Market Source tracking

This feature records two values when someone submits an Engaging Networks (EN) form:

- Initial Market Source is the first source code seen for the visitor.
- Market Source is the most recent source code.

The EN theme submits both values in External Reference 10 (`en_txn10`). A standalone script provides the cookie and link tracking on ASPCA's other websites. It does not create or update EN fields.

## Stored format

External Reference 10 receives the initial value, a comma, and the current value:

```text
FACEBOOK,EMAIL
```

The comma is always present when either value exists:

```text
FACEBOOK,
,PAGEDEFAULT
```

A comma inside a source code is stored as `%2C`. Codes keep their case and internal spaces, but leading and trailing spaces are removed. If both values are empty, the theme does not add the field.

The script warns when the combined value is longer than 100 characters. It does not shorten the value. EN may truncate it.

## How the values are selected

Market Source uses the first available value in this order:

1. A Market Source argument on the current page URL.
2. The current value in the tracking argument on the incoming link.
3. A Market Source argument on the previous page URL, but only when the previous page is on a configured ASPCA domain.
4. The page's default Market Source.

Initial Market Source uses this order:

1. The cookie.
2. The initial value in the tracking argument on the incoming link.
3. A Market Source argument on the current page URL.
4. A Market Source argument on a trusted previous page URL.

A page default never becomes Initial Market Source. Once an initial value exists, a later source does not replace it.

URL values use normal URL decoding, so `%20` and `+` both represent spaces. Empty arguments count as absent.

## Cookie behavior

The cookie stores only Initial Market Source. On `www.aspca.org`, `give.aspca.org`, and `act.aspca.org`, the default configuration writes it for `.aspca.org` with these attributes:

- Path `/`
- `Secure`
- `SameSite=Lax`
- A 400-day expiration, renewed on each page view where an initial value is known

On a host outside the configured domains, the script writes a host-only cookie instead. Browsers can refuse cookies or apply a shorter lifetime to cookies written by JavaScript.

There is no fixed age limit for the initial value. A visitor who returns before the cookie expires can keep the same initial value through repeated renewals. Clearing the cookie removes it.

A cookie cannot be shared across different registered domains. The link argument carries the values between those domains when links are available.

## Link behavior

The script adds an encoded pair of values to links that point to a configured domain or one of its subdomains. The default argument name is `asrc`.

The encoded value is not encrypted or authenticated. A visitor can read or change it. Do not put private information in either source code.

The script preserves the link's other arguments and fragment. Repeated updates produce the same link. It handles links added after page load by updating them on pointer, focus, and click interactions.

These links stay unchanged:

- Links to unconfigured domains
- `mailto:`, `tel:`, and `javascript:` links
- Empty links and same-page `#` anchors

A damaged or unrecognized tracking argument is ignored.

### Links with their own Market Source

By default, `keepLinkMarketSource` is `true`. A link such as `?ms=HOMEPAGE` keeps that source. If the visitor has an Initial Market Source, the script adds the tracking argument with that initial value and `HOMEPAGE` as the link's current value.

When `keepLinkMarketSource` is `false`, the script replaces the link's source with the visitor's current Market Source. If the visitor has no current source, it leaves the link unchanged.

## Settings

| Setting | Default | Purpose |
| --- | --- | --- |
| `marketSourceArguments` | `["ms"]` | Market Source URL argument names, checked in order |
| `linkArgument` | `"asrc"` | Name of the encoded link argument |
| `cookieName` | `"aspca_ims"` | Name of the Initial Market Source cookie |
| `cookieDays` | `400` | Number of days from the most recent renewal to expiration |
| `maxLength` | `100` | Warn when the combined value exceeds this length |
| `siteDomains` | `["aspca.org"]` | Domains and subdomains trusted for referrers and link updates |
| `keepLinkMarketSource` | `true` | Keep a source already written on a link |
| `defaultMarketSource` | `""` | Fallback current source for the page |

`en_txn10` is not accepted as a Market Source URL argument. EN reads that argument itself, and its precedence over a submitted form value has not been confirmed on every page type.

The Market Source URL argument is a stand-in until ASPCA confirms the name used on its links. Add the confirmed name to `marketSourceArguments`, or replace `ms` with it.

## EN pages

The theme starts tracking when ENgrid runs its client `onLoad` code. No extra installation is needed on a page that uses the theme.

Producers can set a page default in an EN code block without changing theme code:

```html
<script>
  window.EngridPageOptions = window.EngridPageOptions || {};
  window.EngridPageOptions.MarketSource = {
    defaultMarketSource: "PAGEDEFAULT",
  };
</script>
```

Other settings from the table can go in the same `MarketSource` object.

The theme reuses an existing `en_txn10` input or creates one hidden input. It never creates a duplicate. The field is added on form pages that have a value to submit, including each submitting page of a multi-page form. It is not added on a thank-you page.

Do not set a Campaign References default for External Reference 10 in EN page admin. EN's precedence between that default and the submitted form value is not confirmed.

## Standalone installation

Build the standalone files with:

```sh
npm run production
npm run minify
```

The commands create:

- `dist/market-source.js`
- `dist/market-source.min.js`

Both files are self-contained. Neither file requires EN or ENgrid.

### EN file library

Upload `market-source.min.js` to the EN file library. Set any overrides before loading the file, then add its script tag to the website:

```html
<script>
  window.MarketSourceOptions = {
    marketSourceArguments: ["ms"],
    siteDomains: ["aspca.org"],
    keepLinkMarketSource: true,
  };
</script>
<script src="EN_FILE_LIBRARY_URL/market-source.min.js"></script>
```

Replace `EN_FILE_LIBRARY_URL` with the uploaded file's location. Omit `window.MarketSourceOptions` to use every default.

### Tag manager

Create a tag that runs on the required website pages. Put any overrides before the standalone code in the same tag:

```html
<script>
  window.MarketSourceOptions = {
    marketSourceArguments: ["ms"],
    siteDomains: ["aspca.org"],
  };

  // Paste the contents of dist/market-source.min.js here.
</script>
```

The standalone script can also run on an EN page that loads the theme. The two scripts share one tracking engine. Only the theme performs EN field handling.

## Debugging

Add `debug=true` to the page URL:

```text
https://give.aspca.org/page/1004863/data/1?debug=true
```

On an EN form page, debug mode shows the `en_txn10` field and logs both values. The cookie and link behaviors remain active on a thank-you page, but the theme does not add a field there.

On other websites, debug mode logs Initial Market Source and Market Source. It does not add a field or any other visible element.

Use a separate browser profile or clear the test cookie after testing. A test source can become the browser's Initial Market Source.

## Before website rollout

- Treat source codes as case-sensitive. `Facebook` and `FACEBOOK` are different values.
- Remember that a copied URL can pass its attribution to another visitor who has no cookie.
- Exclude the tracking argument where needed in analytics and caching rules. Check canonical tags because internal links will gain URL variants.
- Decide whether the cookie needs a category in OneTrust. This feature does not integrate with the consent tool.
- Ask the Salesforce integration partner to confirm that the comma-separated value parses correctly.
- Review the retention requirement. The current cookie behavior has no fixed age ceiling.
