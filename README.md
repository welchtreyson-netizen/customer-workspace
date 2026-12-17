# Customer Workspace · Papertrail

[Try the interactive demo](https://treysonwelch.com/demos/customer-workspace/) · [All demos](https://treysonwelch.com/demos/)

> Independent portfolio project with synthetic data. Workspaces and identities are simulated. No payment, email or shipment takes place. Hosted changes stay in memory and reset on reload.

A print buyer needs to know exactly which artwork will ship. Papertrail keeps design versions, approvals and orders connected, so editing a caption cannot change an earlier order.

![A customer design library with original illustrated proofs, pins and approval states](docs/overview.png)

## Walk through an order

1. Open **Field Notes**. Edit the proof caption and choose **Create revision**. The previous version stays available in the version picker.
2. Approve the new proof and choose **Reorder**. Enter a quantity from 1 to 500 and place the demo order.
3. In **Orders**, simulate dispatch and delivery. The order displays the version and caption used at checkout.
4. Return to the design and create another revision. The new proof requires approval and the earlier order remains unchanged.
5. Pin a design, filter the shelf, or switch demo workspaces from the header. The two fictional buyers have different libraries and orders.

<img src="docs/proof.png" alt="Mobile proof inspection and approval dialog" width="300">

## Run locally

Use Node.js 24 and npm. No build step or service account is required.

```sh
npm ci
npm start
```

Open [127.0.0.1:4212](http://127.0.0.1:4212). The Node server listens on loopback and seeds fictional records on first use. It stores changes in `.data/local.sqlite`, which Git ignores. Copy [.env.example](.env.example) to `.env` and set `VOLATILE=1` for an in-memory session or change `PORT` before restarting. Node may print an experimental SQLite warning.

This is a single-machine demonstration with no login. Keep it on loopback and use fictional data. The reset control replaces the local records. It cannot undo exports.

## Stack and tests

The interface uses browser-native JavaScript modules and CSS. Node HTTP serves a small allowlist of assets and a JSON API. The built-in SQLite driver runs each mutation in a transaction. Fontsource supplies Plus Jakarta Sans and Fraunces under the SIL Open Font License. Icons come from Phosphor under MIT. All assets load locally.

```sh
npm test
npx playwright install chromium
npm run test:e2e
```

The browser tests run against a separate in-memory server on port 4312. Set `PW_CHANNEL=chrome` to use an installed Chrome browser. Run `npm run format` to format the source with Prettier.

## Architecture

```mermaid
flowchart LR
  Account[Demo workspace] --> Shelf[Design library]
  Shelf --> Art[SVG preview]
  Art --> Revision[New version]
  Revision --> Approval[Customer approval]
  Approval --> Order[Order bound to version]
  Order --> Delivery[Simulated fulfillment]
  Revision --> DB[(SQLite)]
  Order --> DB
```

The [server](server/domain.js) checks the active workspace and current version before accepting an edit or order. It rejects stale approvals and blocks reorders of unapproved designs. A composite foreign key ties an order to a specific version. The [browser](web/app.js) draws the artwork using SVG shapes and escaped captions. No customer files or external images are needed.

## Tradeoffs and limits

This demo supports a library of fixed designs and editable captions. Historical versions freeze the text, while drawing code is shared across versions. A commercial workflow should retain immutable rendered artifacts and renderer versions. All artwork, names, orders and quantities are fictional. No payment, shipping label or email is created.

The account picker intentionally lets one operator explore both workspaces. The selected workspace comes from the browser. Real customer access would require authenticated identities, server-side authorization and a separate staff role. A production order flow would also need idempotency keys for retries and delivery events from a trusted provider.

## Build the hosted demo

After installing dependencies and Playwright Chromium, run these commands from the project root.

```sh
npm run build:demo
npm run test:demo
```

Serve the contents of `dist/` from a static HTTP server. The browser runs the application's domain logic against a temporary SQLite database via sql.js. Serve `.wasm` files as `application/wasm`. The browser test exercises the build under a nested URL and checks for unexpected network requests. Use fictional examples only. Files you download remain on your device after a reset.
