# Changelog

All notable changes to this project will be documented in this file. See [standard-version](https://github.com/conventional-changelog/standard-version) for commit guidelines.

## [5.0.1](https://github.com/browserslist/browserslist-useragent-regexp/compare/v5.0.0...v5.0.1) (2026-12-13)

### Performance Improvements

* drop regexes which another browser's regex covers ([#1666](https://github.com/browserslist/browserslist-useragent-regexp/issues/1666)) ([e4f8ea8](https://github.com/browserslist/browserslist-useragent-regexp/commit/e4f8ea8e1483050b7443afa5df3cef8a1ad8229a))

## [5.0.0](https://github.com/browserslist/browserslist-useragent-regexp/compare/v4.1.4...v5.0.0) (2026-12-05)

### ⚠ BREAKING CHANGES

* browserslist 4.21 or higher is required.
* Node.js 22 or higher is required.
* SemverPart is a plain object now: it has no reverse
  mapping (SemverPart[0] is undefined instead of 'Major') and is not a
  type anymore, use number for semver part indexes.

### Features

* add allowVersionsGap option ([#1621](https://github.com/browserslist/browserslist-useragent-regexp/issues/1621)) ([c20322c](https://github.com/browserslist/browserslist-useragent-regexp/commit/c20322ce23136faf6d285275dd327a9873bb393c)), closes [#1498](https://github.com/browserslist/browserslist-useragent-regexp/issues/1498) [#1547](https://github.com/browserslist/browserslist-useragent-regexp/issues/1547)
* add unsupported option ([#1622](https://github.com/browserslist/browserslist-useragent-regexp/issues/1622)), closes [#1558](https://github.com/browserslist/browserslist-useragent-regexp/issues/1558)
* require Node.js 22 ([#1609](https://github.com/browserslist/browserslist-useragent-regexp/issues/1609)) ([684966f](https://github.com/browserslist/browserslist-useragent-regexp/commit/684966fbdfc8e08b61e4e5964b5333a939b583da))
* trim regex parts which don't change whether it matches ([#1634](https://github.com/browserslist/browserslist-useragent-regexp/issues/1634)) ([c582ef9](https://github.com/browserslist/browserslist-useragent-regexp/commit/c582ef9510078515311f4fc5aa040a9ddd2d4ca7))

### Bug Fixes

* bound versions at the end of regexes ([#1631](https://github.com/browserslist/browserslist-useragent-regexp/issues/1631)) ([e30e7c3](https://github.com/browserslist/browserslist-useragent-regexp/commit/e30e7c3151c75116040039cdd3594ba7dc222b4f))
* compare versions part by part when higher versions are allowed ([#1626](https://github.com/browserslist/browserslist-useragent-regexp/issues/1626)) ([005979f](https://github.com/browserslist/browserslist-useragent-regexp/commit/005979f27d4d4cbf785b557b14d1ec8106d23cd8))
* **deps:** update ua-regexes-lite to v1.3.0 ([#1619](https://github.com/browserslist/browserslist-useragent-regexp/issues/1619)) ([d33af59](https://github.com/browserslist/browserslist-useragent-regexp/commit/d33af59fd1b1dd434daa39aa577c5720979b8702)), closes [#753](https://github.com/browserslist/browserslist-useragent-regexp/issues/753)
* **deps:** update ua-regexes-lite to v1.3.3 ([#1645](https://github.com/browserslist/browserslist-useragent-regexp/issues/1645)) ([85f7c94](https://github.com/browserslist/browserslist-useragent-regexp/commit/85f7c94e69e44d41ec4b5212c154e12d080b1109))
* don't match selected versions with the unsupported option ([#1647](https://github.com/browserslist/browserslist-useragent-regexp/issues/1647)) ([b416dd3](https://github.com/browserslist/browserslist-useragent-regexp/commit/b416dd33eb34441d757b524258ecb66971152cb6))
* ignore zero subversions of each version with allowZeroSubversions ([#1652](https://github.com/browserslist/browserslist-useragent-regexp/issues/1652)) ([d496778](https://github.com/browserslist/browserslist-useragent-regexp/commit/d496778519443012ff99b2d71ed66d5dac45b7c4))
* make the regex which matches nothing compile in RE2 ([#1653](https://github.com/browserslist/browserslist-useragent-regexp/issues/1653)) ([9c5a696](https://github.com/browserslist/browserslist-useragent-regexp/commit/9c5a696e85b8165b3975085a4380f940a525e32d))
* match higher versions in all regexes of a browser ([#1648](https://github.com/browserslist/browserslist-useragent-regexp/issues/1648)) ([09dcaac](https://github.com/browserslist/browserslist-useragent-regexp/commit/09dcaac3566915d30d51eb35c9b61d7842bf44d8))
* match higher versions only above the newest requested one with allowVersionsGap ([#1650](https://github.com/browserslist/browserslist-useragent-regexp/issues/1650)) ([4873388](https://github.com/browserslist/browserslist-useragent-regexp/commit/4873388518c7f68ffc5287af591cd93ce5a773ed))
* match only numbers of the range in segment patterns ([#1636](https://github.com/browserslist/browserslist-useragent-regexp/issues/1636)) ([771f7b8](https://github.com/browserslist/browserslist-useragent-regexp/commit/771f7b8bee8f5852429da38fcd549d2ec86a5eb2))
* range browser versions which differ in several parts ([#1627](https://github.com/browserslist/browserslist-useragent-regexp/issues/1627)) ([9a52903](https://github.com/browserslist/browserslist-useragent-regexp/commit/9a52903a90e8749e2b22324bd9667069dc2e6a6b))
* use default export condition to allow require ([#1600](https://github.com/browserslist/browserslist-useragent-regexp/issues/1600)) ([a5a212f](https://github.com/browserslist/browserslist-useragent-regexp/commit/a5a212f86ce5a3db3a61795605d7eb6fd3908f8f))

### Performance Improvements

* don't combine repeating patterns in regexes ([#1632](https://github.com/browserslist/browserslist-useragent-regexp/issues/1632)) ([070a7d7](https://github.com/browserslist/browserslist-useragent-regexp/commit/070a7d7600113699e5f5fb6c35ad0c8fd12524b5))
* factor common parts of regex alternatives ([#1633](https://github.com/browserslist/browserslist-useragent-regexp/issues/1633)) ([6991933](https://github.com/browserslist/browserslist-useragent-regexp/commit/69919330ed8eb1c70664188810ce00e4e402aa4c))

### Code Refactoring

* replace SemverPart enum with an object ([#1612](https://github.com/browserslist/browserslist-useragent-regexp/issues/1612)) ([93deff8](https://github.com/browserslist/browserslist-useragent-regexp/commit/93deff829c392f29013b4f288042c04ecc03d2fc))

## [4.1.4](https://github.com/browserslist/browserslist-useragent-regexp/compare/v4.1.3...v4.1.4) (2026-04-05)

### Bug Fixes

* faithfully match an empty set of browsers ([#1583](https://github.com/browserslist/browserslist-useragent-regexp/issues/1583)) ([0369751](https://github.com/browserslist/browserslist-useragent-regexp/commit/0369751bc5ff63c8fa6f449960e1192c5c061676))

### [4.1.3](https://github.com/browserslist/browserslist-useragent-regexp/compare/v4.1.2...v4.1.3) (2024-04-10)


### Bug Fixes

* restore types field in package.json ([#1546](https://github.com/browserslist/browserslist-useragent-regexp/issues/1546)) ([3fdde6a](https://github.com/browserslist/browserslist-useragent-regexp/commit/3fdde6a8a8b5a2c634e4812da069678152d8f047)), closes [#1545](https://github.com/browserslist/browserslist-useragent-regexp/issues/1545)

### [4.1.2](https://github.com/browserslist/browserslist-useragent-regexp/compare/v4.1.1...v4.1.2) (2024-04-05)


### Bug Fixes

* fix splitCommonDiff function to work correctly on common digits after first difference ([#1543](https://github.com/browserslist/browserslist-useragent-regexp/issues/1543)) ([ae3981c](https://github.com/browserslist/browserslist-useragent-regexp/commit/ae3981ce92408c4a04175f1ad0ee446024ddbbc1))

### [4.1.1](https://github.com/browserslist/browserslist-useragent-regexp/compare/v4.1.0...v4.1.1) (2023-12-24)


### Bug Fixes

* fix Edge browser regex, minor version is required ([#1533](https://github.com/browserslist/browserslist-useragent-regexp/issues/1533)) ([f6108cf](https://github.com/browserslist/browserslist-useragent-regexp/commit/f6108cfb3921bf2822f4235eeb4ba893409e4bb8)), closes [#1530](https://github.com/browserslist/browserslist-useragent-regexp/issues/1530)

## [4.1.0](https://github.com/browserslist/browserslist-useragent-regexp/compare/v4.0.0...v4.1.0) (2023-06-16)


### Features

* allow all browserslist options via JS API ([#1489](https://github.com/browserslist/browserslist-useragent-regexp/issues/1489)) ([38d1e23](https://github.com/browserslist/browserslist-useragent-regexp/commit/38d1e23fe8e59875208426f9a32b9a4d06577e28))

## [4.0.0](https://github.com/browserslist/browserslist-useragent-regexp/compare/v4.0.0-beta.1...v4.0.0) (2022-11-15)

## [4.0.0-beta.1](https://github.com/browserslist/browserslist-useragent-regexp/compare/v4.0.0-beta.0...v4.0.0-beta.1) (2022-11-06)

## [4.0.0-beta.0](https://github.com/browserslist/browserslist-useragent-regexp/compare/v3.0.0...v4.0.0-beta.0) (2022-10-15)


### ⚠ BREAKING CHANGES

* regexp -> regex in JS API naming, new regexes from ua-regexes-lite
* now browserslist is peer dependency
* NodeJS >= 14 is required, no commonjs support

### Features

* `bluare` binary alias ([288b473](https://github.com/browserslist/browserslist-useragent-regexp/commit/288b4732490977e7e70038b72d94476d735214da))
* browserslist as peer dependency ([eedbcc5](https://github.com/browserslist/browserslist-useragent-regexp/commit/eedbcc58794cb8cbf491027ffd651abadd27d5ed))
* move to ESM ([#1450](https://github.com/browserslist/browserslist-useragent-regexp/issues/1450)) ([41456bc](https://github.com/browserslist/browserslist-useragent-regexp/commit/41456bc22b789fee57384a00abb64e0690ded08a))


### Bug Fixes

* typo in cli option ([e11f219](https://github.com/browserslist/browserslist-useragent-regexp/commit/e11f2196b5b291f31f81057fa5d468c51f48e1a6))


* rename js api, ua-regexes-lite instead of useragents ([#1454](https://github.com/browserslist/browserslist-useragent-regexp/issues/1454)) ([332b7d8](https://github.com/browserslist/browserslist-useragent-regexp/commit/332b7d87cc83e749109f973671239eddcd026bff))

## [3.0.0] - 2021-02-03
### Breaking
- Requires `Node 12+`

## [2.1.1] - 2020-10-17
### Fixed
- [#472](https://github.com/browserslist/browserslist-useragent-regexp/issues/472)

## [2.1.0] - 2020-06-11
### Fixed
- Extracting browser family from regexp fix.

### Changed
- `HeadlessChrome` regexp was removed, works with regular Chrome regexp.

## [2.0.5] - 2020-05-12
### Fixed
- [#434](https://github.com/browserslist/browserslist-useragent-regexp/issues/434)

## [2.0.4] - 2020-04-23
### Fixed
- Desktop Safari regexp.

## [2.0.3] - 2020-04-22
### Fixed
- [#420](https://github.com/browserslist/browserslist-useragent-regexp/issues/420)

## [2.0.2] - 2020-04-16
### Fixed
- [#409](https://github.com/browserslist/browserslist-useragent-regexp/issues/409)

## [2.0.0] - 2020-01-25
### Breaking
- Requires `Node 10+`

## [1.3.1-beta] - 2019-07-30
### Changed
- Dependencies update.

## [1.3.0-beta] - 2019-06-09
### Added
- `trigen-scripts` dev tool.

### Changed
- Dependencies update.

## [1.2.0-beta] - 2019-05-09
### Fixed
- [#23](https://github.com/browserslist/browserslist-useragent-regexp/issues/23): Patch Chrome regexp to ignore Edge useragent.

## [1.1.1-beta] - 2019-05-08
### Fixed
- [#11](https://github.com/browserslist/browserslist-useragent-regexp/issues/11): `rollup-plugin-shebang` -> `rollup-plugin-add-shebang`

## [1.1.0-beta] - 2019-05-01
### Summary
The size of RegExp for `defaults` has decreased by ~63%.
### Changed
- Result RegExps optimizations;
- Removing of useless RegExps from result.

## [1.0.3-beta] - 2019-04-07
### Fixed
- [#11](https://github.com/browserslist/browserslist-useragent-regexp/issues/11)
