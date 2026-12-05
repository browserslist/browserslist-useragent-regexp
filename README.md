# browserslist-useragent-regexp

[![ESM-only package][package]][package-url]
[![NPM version][npm]][npm-url]
[![Node version][node]][node-url]
[![Install size][size]][size-url]
[![Build status][build]][build-url]
[![Coverage status][coverage]][coverage-url]

[package]: https://img.shields.io/badge/package-ESM--only-ffe536.svg
[package-url]: https://nodejs.org/api/esm.html

[npm]: https://img.shields.io/npm/v/browserslist-useragent-regexp.svg
[npm-url]: https://npmjs.com/package/browserslist-useragent-regexp

[node]: https://img.shields.io/node/v/browserslist-useragent-regexp.svg
[node-url]: https://nodejs.org

[size]: https://badgen.net/packagephobia/install/browserslist-useragent-regexp
[size-url]: https://packagephobia.com/result?p=browserslist-useragent-regexp

[build]: https://img.shields.io/github/actions/workflow/status/browserslist/browserslist-useragent-regexp/tests.yml?branch=master
[build-url]: https://github.com/browserslist/browserslist-useragent-regexp/actions

[coverage]: https://img.shields.io/codecov/c/github/browserslist/browserslist-useragent-regexp.svg
[coverage-url]: https://app.codecov.io/gh/browserslist/browserslist-useragent-regexp

A utility to compile [browserslist query](https://github.com/browserslist/browserslist#queries) to a regex to test browser useragent. Simplest example: you can detect supported browsers on client-side.

1) Create `.browserslistrc` config, for example like this:

```
last 2 versions
not dead
```

2) Add script to `package.json`:

```json
{
  "scripts": {
    "supportedBrowsers": "echo \"export default $(browserslist-useragent-regexp --allowHigherVersions);\" > supportedBrowsers.js"
  }
}
```

<details>
  <summary>for Windows users</summary>

```json
{
  "scripts": {
    "supportedBrowsers": "(echo export default && browserslist-useragent-regexp --allowHigherVersions) > supportedBrowsers.js"
  }
}
```

</details>

3) Run this script, to compile regex:

```bash
pnpm supportedBrowsers
# or
npm run supportedBrowsers
# or
yarn supportedBrowsers
```

`supportedBrowsers.js`:

```js
export default /Edge?\/(10[5-9]|1[1-9]\d|[2-9]\d\d|\d{4,})(\.\d+|)(\.\d+|)|Firefox\/(10[4-9]|1[1-9]\d|[2-9]\d\d|\d{4,})\.\d+(\.\d+|)|Chrom(ium|e)\/(10[5-9]|1[1-9]\d|[2-9]\d\d|\d{4,})\.\d+(\.\d+|)|Maci.* Version\/(15\.([6-9]|\d{2,})|(1[6-9]|[2-9]\d|\d{3,})\.\d+)([,.]\d+|)( Mobile\/\w+|) Safari\/|Chrome.+OPR\/(9\d|\d{3,})\.\d+\.\d+|(CPU[ +]OS|iPhone[ +]OS|CPU[ +]iPhone|CPU IPhone OS|CPU iPad OS)[ +]+(15[._]([6-9]|\d{2,})|(1[6-9]|[2-9]\d|\d{3,})[._]\d+)([._]\d+|)|Opera Mini|Android:?[ /\-](10[6-9]|1[1-9]\d|[2-9]\d{2}|\d{4,})(\.\d+|)(\.\d+|)|Mobile Safari.+OPR\/(6[4-9]|[7-9]\d|\d{3,})\.\d+\.\d+|Android.+Firefox\/(10[5-9]|1[1-9]\d|[2-9]\d\d|\d{4,})\.\d+(\.\d+|)|Android.+Chrom(ium|e)\/(10[6-9]|1[1-9]\d|[2-9]\d\d|\d{4,})\.\d+(\.\d+|)|Android.+(UC? ?Browser|UCWEB|U3)[ /]?(13\.([4-9]|\d{2,})|(1[4-9]|[2-9]\d|\d{3,})\.\d+)\.\d+|SamsungBrowser\/(1[7-9]|[2-9]\d|\d{3,})\.\d+|Android.+MQQBrowser\/(13(\.([1-9]|\d{2,})|)|(1[4-9]|[2-9]\d|\d{3,})(\.\d+|))(\.\d+|)|K[Aa][Ii]OS\/(2\.([5-9]|\d{2,})|([3-9]|\d{2,})\.\d+)(\.\d+|)/;
```

4) Import regex from created file:

```js
import supportedBrowsers from './supportedBrowsers.js';

if (supportedBrowsers.test(navigator.userAgent)) {
  alert('Your browser is supported.');
}
```

## Install

```bash
pnpm add -D browserslist-useragent-regexp
# or
npm i -D browserslist-useragent-regexp
# or
yarn add -D browserslist-useragent-regexp
```

## Why?

As was written in article ["Smart Bundling: Shipping legacy code to only legacy browsers"](https://www.smashingmagazine.com/2018/10/smart-bundling-legacy-code-browsers/): you can determinate, which bundle you should give to browser from server with [`browserslist-useragent`](https://github.com/browserslist/browserslist-useragent). But in this case you must have your own server with special logic. Now, with `browserslist-useragent-regexp`, you can move that to client-side.

Development was inspired by [this proposal from Mathias Bynens](https://twitter.com/mathias/status/1105857829393653761).

How to make differential resource loading and other optimizations with `browserslist-useragent-regexp` you can read in article ["Speed up with Browserslist"](https://dev.to/dangreen/speed-up-with-browserslist-30lh).

[Demo](https://browserslist.github.io/browserslist-useragent-regexp/demo.html) ([sources](https://github.com/browserslist/browserslist-useragent-regexp/blob/7cf6afb7da2b6c77179abb8b8bd1bbcb61cf376a/docs/demo.html#L17-L29), [build script](https://github.com/browserslist/browserslist-useragent-regexp/blob/7cf6afb7da2b6c77179abb8b8bd1bbcb61cf376a/examples/buildDemo.js#L61-L74)).

Also, testing useragents using generated regex [is faster](https://gist.github.com/dangreen/55c41072d8891efd3a772a4739d6cd9d) than using the `matchesUA` method from browserslist-useragent.

## CLI

```bash
pnpm browserslist-useragent-regexp [query] [...options]
# or
npx browserslist-useragent-regexp [query] [...options]
# or
yarn exec -- browserslist-useragent-regexp [query] [...options]
```

Also, short alias is available:

```bash
pnpm bluare [query] [...options]
```

| Option | Description | Default |
|--------|-------------|---------|
| query | Manually provide a browserslist query. Specifying this overrides the browserslist configuration specified in your project. | |
| &#x2011;&#x2011;help, -h | Print this message. | |
| &#x2011;&#x2011;verbose, -v | Print additional info about regexes. | |
| &#x2011;&#x2011;unsupported | Match the browsers the browserslist query talks about, in the versions it doesn't select. See [Unsupported browsers](#unsupported-browsers). | `false` |
| &#x2011;&#x2011;ignorePatch | Ignore differences in patch browser numbers. | `true` |
| &#x2011;&#x2011;ignoreMinor | Ignore differences in minor browser versions. | `false` |
| &#x2011;&#x2011;allowHigherVersions | For all the browsers in the browserslist query, return a match if the useragent version is equal to or higher than the one specified in browserslist. | `false` |
| &#x2011;&#x2011;allowVersionsGap | With `--allowHigherVersions`, match higher versions only above the newest requested one, so versions between the requested ones don't match. | `false` |
| &#x2011;&#x2011;allowZeroSubversions | Ignore match of patch or patch and minor, if they are 0. | `false` |

## JS API

```js
import {
  getUserAgentRegex,
  getUserAgentRegexes
} from 'browserslist-useragent-regexp'
```

Both methods take the same [options](#options). Without the `browsers` option, the browserslist config of your project is used, the same way `browserslist` itself finds it.

Regexes are made to check useragents with `test`: parts which don't change whether a regex matches are removed, so `exec` and `match` can find other matches, usually shorter ones.

### getUserAgentRegex(options?)

Compiles a browserslist query to one regex, which matches useragents of all the requested browsers and versions. This is the regex the CLI prints.

```js
const supportedBrowsers = getUserAgentRegex({
  browsers: ['last 2 versions', 'not dead'],
  allowHigherVersions: true
})

if (supportedBrowsers.test(navigator.userAgent)) {
  // ...
}
```

Returns `RegExp`.

### getUserAgentRegexes(options?)

Compiles a browserslist query to a separate regex for every useragent regex of the requested browsers, together with the info about which browser family and versions it was compiled for. Use it to inspect what a query matches, or to combine the regexes on your own.

```js
const regexes = getUserAgentRegexes({
  browsers: 'last 2 chrome versions'
})

for (const { family, requestVersions, regex } of regexes) {
  console.log(family, requestVersions, regex)
}
// chrome [ [ 157, 0, 0 ], [ 158, 0, 0 ] ] /Chrom(ium|e)\/15[78]\.0(\D|$)/
```

Returns an array of [regex info objects](#regex-info-object).

#### Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| browsers | `string \| string[]` | — | Manually provide a browserslist query (or an array of queries). Specifying this overrides the browserslist configuration specified in your project. |
| unsupported | `boolean` | `false` | Match the browsers the browserslist query talks about, in the versions it doesn't select. See [Unsupported browsers](#unsupported-browsers). |
| ignorePatch | `boolean` | `true` | Ignore differences in patch browser numbers. |
| ignoreMinor | `boolean` | `false` | Ignore differences in minor browser versions. |
| allowHigherVersions | `boolean` | `false` | For all the browsers in the browserslist query, return a match if the useragent version is equal to or higher than the one specified in browserslist. |
| allowVersionsGap | `boolean` | `false` | With `allowHigherVersions`, match higher versions only above the newest requested one, so versions between the requested ones don't match. |
| allowZeroSubversions | `boolean` | `false` | Ignore match of patch or patch and minor, if they are 0. |

Any of the [`browserslist` API options](https://github.com/browserslist/browserslist#js-api) may also be provided, for example `path` or `env`.

#### Regex info object

| Property | Type | Description |
|----------|------|-------------|
| family | `string` | Browser family, as named in caniuse-lite: `chrome`, `firefox`, `ios_saf` and so on. |
| requestVersions | `[number, number, number][]` | Browser versions requested by the query. |
| matchedVersions | `[number, number, number][]` | Requested versions which the regex matches. |
| regex | `RegExp` | Regex to match useragent with family and versions. |
| regexAst | `AstRegExp` | [regexp-tree](https://github.com/DmitrySoshnikov/regexp-tree) AST of the regex. |
| sourceRegex | `RegExp` | Original useragent regex, without versions. |
| version | `[number, number, number] \| undefined` | Browser version, when the source regex matches only one. |
| minVersion | `[number, number, number] \| undefined` | Min browser version which the source regex matches. |
| maxVersion | `[number, number, number] \| undefined` | Max browser version which the source regex matches. |

### Step by step

Both methods are shortcuts for a pipeline of exported functions. Call them one by one to get the intermediate results, as the `--verbose` option of the CLI does:

```js
import {
  defaultOptions,
  getBrowsersList,
  mergeBrowserVersions,
  getRegexesForBrowsers,
  applyVersionsToRegexes,
  compileRegexes,
  compileRegex
} from 'browserslist-useragent-regexp'

const options = {
  ...defaultOptions,
  browsers: 'last 2 versions'
}
const browsers = mergeBrowserVersions(getBrowsersList(options))
const regexes = applyVersionsToRegexes(getRegexesForBrowsers(browsers, options), options)

compileRegexes(regexes) // the same as getUserAgentRegexes(options)
compileRegex(regexes) // the same as getUserAgentRegex(options)
```

| Function | Description |
|----------|-------------|
| getBrowsersList(options) | Resolves the browserslist query to `{ family, version }` objects. |
| mergeBrowserVersions(browsers) | Groups the browsers to a `Map` of family to its versions. |
| getRegexesForBrowsers(browsers, options) | Picks useragent regexes for the browsers from [ua-regexes-lite](https://github.com/TrigenSoftware/ua-regexes-lite). |
| applyVersionsToRegexes(regexes, options) | Puts the requested versions into the regexes. |
| compileRegexes(regexes) | Optimizes every regex and turns it into `RegExp`. |
| compileRegex(regexes) | Joins the regexes into one optimized `RegExp`. |
| getPreUserAgentRegexes(options) | Runs the steps up to `applyVersionsToRegexes` at once, applying the default options. |
| defaultOptions | Default values of the [options](#options). |

## Unsupported browsers

With the `unsupported` option, or `--unsupported` in the CLI, the regex matches the browsers the browserslist query talks about, in the versions it doesn't select. The query talks about a browser when it names it, selects any of its versions, or excludes them with `not`, like `not dead` in `defaults` does. Other browsers, versions newer than the browserslist data, and most bots don't match, so you can redirect only the browsers known to be unsupported:

```json
{
  "scripts": {
    "unsupportedBrowsers": "echo \"export default $(browserslist-useragent-regexp --unsupported);\" > unsupportedBrowsers.js"
  }
}
```

```js
import unsupportedBrowsers from './unsupportedBrowsers.js'

if (unsupportedBrowsers.test(navigator.userAgent)) {
  location.href = '/old-browser.html'
}
```

`allowHigherVersions` and `allowVersionsGap` don't apply to unsupported browsers. `ignoreMinor`, `ignorePatch` and `allowZeroSubversions` don't make an unsupported version match a selected one: where an ignored part would, it's compared, like the patch of Android 4.4.3 when the query selects Android 4.4.

## Bots

The regex detects browsers, not bots. Crawlers with a current Chrome in the user agent, like Googlebot, match it, while many others don't: Bingbot, YandexBot, link preview bots. If you redirect browsers that don't match, check for bots first, for example with [isbot](https://github.com/omrilotan/isbot):

```js
import { isbot } from 'isbot'
import supportedBrowsers from './supportedBrowsers.js'

if (!isbot(navigator.userAgent) && !supportedBrowsers.test(navigator.userAgent)) {
  location.href = '/old-browser.html'
}
```

## WebViews

WebViews on iPadOS and macOS send a user agent without a browser version, like `Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko)`: Apple froze both the macOS and the WebKit versions in it. The regex can't match such a user agent by version, so it doesn't match it. In your own app you can add the version to the WebView's user agent, for example with `applicationNameForUserAgent` of `WKWebViewConfiguration`.

## RE2

The regexes have no lookarounds and backreferences, so they work with [RE2](https://github.com/google/re2/wiki/Syntax) too, like Go's `regexp`.

## Other

- [Supported browsers](https://github.com/browserslist/browserslist-useragent#supported-browsers)
- [Notes](https://github.com/browserslist/browserslist-useragent#notes)
- [When querying for modern browsers](https://github.com/browserslist/browserslist-useragent#when-querying-for-modern-browsers)
