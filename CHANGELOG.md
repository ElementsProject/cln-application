# Changelog

All notable changes to cln-application are listed here, newest first. Versions follow the Core Lightning release they accompany (`YY.MM`, with a third number for maintenance releases). Full notes for each version are on the [releases page](https://github.com/ElementsProject/cln-application/releases).

## [26.12.3] - 2026-12-07

### Changed

- The Docker entrypoint reads the pubkey and rune from the commando env file by key, the same way the backend does. A hand-written file (CRLF line endings, unquoted values, comment lines, any line order) is kept as it is; a new rune is created only when the stored pubkey differs from the node's or no rune is stored ([#196]).
- With native HTTPS (`APP_TLS_KEY_FILE` and `APP_TLS_CERT_FILE` both set) the application protocol is always `https`, whatever `APP_PROTOCOL` is set to ([#196]).

### Documentation

- The Docker guide notes that the first visitor sets the password and shows how to publish the port on the loopback interface only until it is set ([#196]).

## [26.12.2] - 2026-12-04

### Changed

- A login or password change completes only if the stored password is still the one that was checked ([#192]).
- The first password is accepted only from the server's own address, read from the request's `Host` header ([#193]).
- The Docker entrypoint sets the commando env file to owner-only access (`600`) on every start ([#194]).

## [26.12.1] - 2026-12-02

### Fixed

- The Docker image is built on Node 22 again, so it ships for `linux/amd64`, `linux/arm64` and `linux/arm/v7`. The Node 25 base images used for 26.12 are not published for `linux/arm/v7`, and no 26.12 image was published.

### Documentation

- The README and the contributing guide recommend Node 22 LTS. The supported range is unchanged: Node 20.19+ or 22.12+.

## [26.12] - 2026-12-02

### Fixed

- Amounts read correctly when the display unit is BTC: the send form shows a fixed invoice or offer amount in the selected unit with a matching label, and sent payments, withdrawals and the Bookkeeper tables and charts show up to eight decimals ([#186], [#188]).
- "Create New Invoice Rune" on the Connect Wallet screen saves a rune only when its method restriction names `invoice` and `listinvoices` and nothing else ([#187], [#189]).

### Changed

- Dependencies are updated, including `framer-motion` 13 ([#185]).
- The CI workflows run on Node 25. Node 20.19+ and 22.12+ remain supported when running from source.

## [26.09] - 2026-09-29

### Added

- Optional native HTTPS through `APP_TLS_KEY_FILE` and `APP_TLS_CERT_FILE`.
- `APP_TRUST_PROXY` controls which `X-Forwarded-*` headers are honoured behind a reverse proxy.
- A backend unit test suite for authentication, settings validation and request protection, run in CI.
- Release images are published with provenance and SBOM attestations; Dependabot proposes updates for npm, Docker and GitHub Actions.

### Changed

- The Docker image, the CI workflows and the runtime run on Node 22.
- New passwords must be at least 12 characters and different from the current one; the confirmation field must be typed.
- Stored passwords are converted to a salted hash on the first successful login.
- Changing the password signs out every other session; logging out ends the session on the server too.
- Application settings are validated before they are saved.
- Fiat exchange rates are fetched only after sign-in and cached for five minutes.
- Creating an invoice rune from the Connect Wallet screen answers 409 on a second attempt instead of adding another entry.
- Error responses are consistent: 400 for malformed JSON, 413 for bodies over 500 kB, a generic 500 for unexpected failures.
- Commando connections use the `ws` client on every Node version and reconnect on demand.
- gRPC protocol definitions ship with the backend instead of being fetched at start-up.
- The first password of a fresh install can only be set from the server's own address (`localhost`, an IP address, `APP_HOST`, or a `.local` / `.onion` name).
- API responses are sent with `Cache-Control: no-store`.
- The CSRF cookie is named `cln_csrf`; the header stays `X-XSRF-TOKEN`. `csurf` is replaced by `csrf-csrf`, and `helmet` sets the response headers.
- The server parses JSON request bodies only.
- Base images are pinned by digest, GitHub Actions are pinned by commit, and a weekly job runs a dependency audit and a secret scan.

### Fixed

- Opening another application on the same hostname, such as Ride The Lightning, no longer breaks the session check ([#165]).
- Large satoshi balances in the summary boxes read in millions instead of thousands ([#158]).
- Paying a BOLT 12 offer checks the invoice returned by the issuer against the amount shown in the form.
- The invoice rune created from the Connect Wallet screen allows `invoice` and `listinvoices` as alternatives within one restriction, so wallets can use it.

## [26.04] - 2026-04-08

### Added

- Force close a channel if the peer is not connected (10 seconds timeout).
- Custom fee rate for channel opening and withdrawal.
- Bookkeeper: filtering dropdown on the balance sheet and sats flow screens.
- Bookkeeper: query results in Raw or Table view on the SQL Terminal.
- A troubleshooting script to test the Commando connection.

### Changed

- Pending channel state details are shown in tooltips.

### Fixed

- Withdraw custom fee animation.
- Header and card responsiveness on smaller screens.
- Build error due to strict typing of request parameters.

## [26.01.2] - 2026-01-24

### Fixed

- The application version is shown correctly in the UI.
- When `config.json` is missing, the application guides the user to set a new password instead of asking for an existing one.
- Volume chart labels no longer clutter on nodes with high transaction activity.

### Documentation

- `socat` and `jq` are listed as requirements for `entrypoint.sh`.

## [26.01.1] - 2026-01-17

### Fixed

- The Offers card falls back to a query without the description column on older Core Lightning versions.

## [26.01] - 2026-01-13

### Added

- A refresh button on list tabs.
- Fiat tooltips on channels and the channel details card.
- `LIGHTNING_WS_HOST` separates the Commando host from the Core Lightning host.

### Changed

- Dependencies updated.
- Router data loads into independent Redux store keys instead of blocking on all data at page initialisation.
- List RPC calls moved to SQL queries to support pagination.

### Fixed

- A failed fiat rate fetch no longer raises an error.

## [25.07.3] - 2025-10-29

### Fixed

- Error thrown for the single sign-on setup.
- Login, logout and reset options are hidden with single sign-on.

## [25.07.2] - 2025-09-10

### Fixed

- The `ws` library is declared as a backend dependency; it was missing after the move to `npm ci`.

## [25.07.1] - 2025-09-09

### Changed

- Dependency overrides pin known-good versions of indirect npm dependencies affected by an ecosystem-wide package compromise. The existing lockfile did not include the affected versions.

## [25.07] - 2025-07-14

### Added

- Commando over secure WebSocket (for example `wss-proxy`).
- Infinite scroll for BTC Transactions, CLN Offers and CLN Transactions.

### Changed

- Environment variables overhauled and streamlined.
- Wallet connection screen redesigned for the new environment variables and standard Core Lightning connection URIs.
- Pre-compiled folders (`build`, `dist`) are no longer tracked in Git.
- Version and commit suffix removed from node aliases.
- Bookkeeper dates use the UI format `DD MMM, YYYY`.

### Fixed

- Inconsistent screen widths in graph displays.

## [0.0.7] - 2025-05-28

### Added

- Bookkeeper graphs: Account Events, Sats Flow and Volume.
- SQL Terminal to run SQL queries from the UI.
- The Connect Wallet modal shows `clnrest` and `cln-grpc` information.

### Changed

- Migrated from application context to a Redux store.
- Enhanced GitHub workflows.

## [0.0.6] - 2024-09-07

### Added

- Create and display an invoice rune on Connect Wallet.

### Changed

- Uses `createrune` instead of the deprecated `commando-rune`.

### Fixed

- Uppercase invoices and offers are converted to lowercase.

## [0.0.5] - 2024-05-22

### Added

- gRPC options on Connect Wallet.
- Test data and more tests.

### Changed

- `env.sh` is compatible with zsh.
- Uses `listpeerchannels`, since `listpeers` no longer returns channels after Core Lightning 24.02.
- Removed `msatoshi_received`, `msatoshi` and `msatoshi_sent` from payments.

### Fixed

- RC version compatibility check.
- Channel opening error.
- Empty transactions channel helper text.

## [0.0.4] - 2023-08-31

### Added

- User authentication: the user sets a password on first use and enters it afterwards. Single sign-on can be enabled with the `SINGLE_SIGN_ON` environment variable or `singleSignOn` in `config.json`.
- Support for more fiat currencies.

### Fixed

- lnmessage's pubkey is filtered from the peers list.

## [0.0.3] - 2023-05-22

### Added

- Offers list view.
- Tor option for lnmessage on Connect Wallet.

### Changed

- Updates for the Core Lightning v23.05 msat migration.

### Fixed

- Invalid rune.
- Spendable and receivable shown as NaN when undefined.

## [0.0.2] - 2023-05-18

### Added

- `PROTOCOL` environment variable.
- Application version.

### Changed

- Connect Wallet shows the device domain name instead of the IP.

### Fixed

- Style bugs.

## [0.0.1] - 2023-05-13

- First release.

[26.12.3]: https://github.com/ElementsProject/cln-application/releases/tag/v26.12.3
[26.12.2]: https://github.com/ElementsProject/cln-application/releases/tag/v26.12.2
[26.12.1]: https://github.com/ElementsProject/cln-application/releases/tag/v26.12.1
[26.12]: https://github.com/ElementsProject/cln-application/releases/tag/v26.12
[26.09]: https://github.com/ElementsProject/cln-application/releases/tag/v26.09
[26.04]: https://github.com/ElementsProject/cln-application/releases/tag/v26.04
[26.01.2]: https://github.com/ElementsProject/cln-application/releases/tag/v26.01.2
[26.01.1]: https://github.com/ElementsProject/cln-application/releases/tag/v26.01.1
[26.01]: https://github.com/ElementsProject/cln-application/releases/tag/v26.01
[25.07.3]: https://github.com/ElementsProject/cln-application/releases/tag/v25.07.3
[25.07.2]: https://github.com/ElementsProject/cln-application/releases/tag/v25.07.2
[25.07.1]: https://github.com/ElementsProject/cln-application/releases/tag/v25.07.1
[25.07]: https://github.com/ElementsProject/cln-application/releases/tag/v25.07
[0.0.7]: https://github.com/ElementsProject/cln-application/releases/tag/v0.0.7
[0.0.6]: https://github.com/ElementsProject/cln-application/releases/tag/v0.0.6
[0.0.5]: https://github.com/ElementsProject/cln-application/releases/tag/v0.0.5
[0.0.4]: https://github.com/ElementsProject/cln-application/releases/tag/v0.0.4
[0.0.3]: https://github.com/ElementsProject/cln-application/releases/tag/v0.0.3
[0.0.2]: https://github.com/ElementsProject/cln-application/releases/tag/v0.0.2
[0.0.1]: https://github.com/ElementsProject/cln-application/releases/tag/v0.0.1

[#185]: https://github.com/ElementsProject/cln-application/pull/185
[#188]: https://github.com/ElementsProject/cln-application/pull/188
[#189]: https://github.com/ElementsProject/cln-application/pull/189
[#192]: https://github.com/ElementsProject/cln-application/pull/192
[#193]: https://github.com/ElementsProject/cln-application/pull/193
[#194]: https://github.com/ElementsProject/cln-application/pull/194
[#196]: https://github.com/ElementsProject/cln-application/pull/196

[#158]: https://github.com/ElementsProject/cln-application/issues/158
[#165]: https://github.com/ElementsProject/cln-application/issues/165
[#186]: https://github.com/ElementsProject/cln-application/issues/186
[#187]: https://github.com/ElementsProject/cln-application/issues/187
