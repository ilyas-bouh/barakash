<p align="center">
  <img src="docs/images/cover.png" alt="Barakash: budgets, savings, gold and Zakat on your phone" width="100%">
</p>

<p align="center">
  <img alt="Android and iOS" src="https://img.shields.io/badge/platform-Android%20%7C%20iOS-6A3A6C">
  <img alt="Expo SDK 58" src="https://img.shields.io/badge/Expo-SDK%2058-6A3A6C">
  <img alt="TypeScript 6" src="https://img.shields.io/badge/TypeScript-6-6A3A6C">
  <img alt="English, French and Arabic" src="https://img.shields.io/badge/languages-EN%20%7C%20FR%20%7C%20AR-6A3A6C">
</p>

Barakash is an offline personal finance app. It brings together everyday spending, envelope budgets, savings jars, debts, gold, silver and crypto, and works out your Zakat from the same figures.

There is no account to create, no server, no ads and no analytics. Your data stays on your phone.

**Contents:** [Screenshots](#screenshots) · [Features](#features) · [Privacy](#privacy) · [Getting started](#getting-started) · [Project structure](#project-structure) · [How money is handled](#how-money-is-handled) · [Building](#building)

## Screenshots

<table>
  <tr>
    <td width="25%"><img src="docs/images/home.webp" alt="Home screen with net worth, accounts and the monthly budget ring"></td>
    <td width="25%"><img src="docs/images/budget.webp" alt="Envelope budgets with progress bars and a warning on Eating out"></td>
    <td width="25%"><img src="docs/images/report.webp" alt="Financial report with a dial of spending against the limit"></td>
    <td width="25%"><img src="docs/images/trends.webp" alt="Bar chart of income and expenses over six months"></td>
  </tr>
  <tr>
    <td align="center"><b>Home</b></td>
    <td align="center"><b>Budgets</b></td>
    <td align="center"><b>Report</b></td>
    <td align="center"><b>Income and expenses</b></td>
  </tr>
  <tr>
    <td><img src="docs/images/add.webp" alt="Quick add screen with a number pad and categories"></td>
    <td><img src="docs/images/wealth.webp" alt="Wealth screen with net worth broken down by type"></td>
    <td><img src="docs/images/jar.webp" alt="Omra savings jar at 66 percent of its target"></td>
    <td><img src="docs/images/zakat.webp" alt="Zakat screen with the next due date in the Hijri calendar"></td>
  </tr>
  <tr>
    <td align="center"><b>Quick add</b></td>
    <td align="center"><b>Wealth</b></td>
    <td align="center"><b>Savings jar</b></td>
    <td align="center"><b>Zakat</b></td>
  </tr>
</table>

The dark theme has its own palette:

<p align="center">
  <img src="docs/images/dark.webp" alt="Home, report and savings jar screens in the dark theme" width="100%">
</p>

<sub>Screens from the web preview, shown in a phone frame with sample data.</sub>

## Features

| | |
|---|---|
| **Accounts and transactions** | Cash, bank and savings accounts, transfers, search and filters. Type an amount, tap a category, and it is saved. |
| **Envelope budgets** | Monthly limits per category, optional rollover, and moving money between envelopes. Alerts at 90%, at 100% and when over the limit. You can change the percentages. |
| **Savings jars** | A target, an optional deadline, and how much to put aside each month to get there. |
| **Subscriptions and bills** | Repeating entries recorded on their real dates, with a reminder before the charge. |
| **Debts** | Money you owe and money owed to you, with part payments and due dates. |
| **Gold, silver, crypto and more** | Current value, gain or loss, and value over time. Enter prices by hand or refresh them online. |
| **Zakat** | Nisab in gold or silver, a lunar or solar year, Hijri due dates, a full breakdown and a payment history. |
| **Reports** | Spending against limits, income and expenses, savings rate, net worth over time. |
| **Export and backup** | Excel, PDF, CSV and JSON exports, plus a full backup you can restore on another phone. |
| **App lock** | Fingerprint or face unlock, with an optional 6-digit PIN. |
| **Languages** | English, French and Arabic, with a right-to-left layout for Arabic. |

The default currency is the Moroccan dirham (MAD). You can change it in the settings.

> Rulings on Zakat vary between scholars and situations. Confirm your result with a scholar you trust.

## Privacy

- Everything you enter is stored in the app's private storage on your phone.
- The app goes online only for market prices: when you tap "Refresh prices", or open the form for gold, silver or crypto. Those requests contain coin names and currency codes, never your amounts.
- Data and backup files are **not encrypted** by the app. Anyone who has a backup file can read it, so keep it somewhere safe.
- A forgotten PIN cannot be recovered.

The full text is in the [privacy policy](docs/PRIVACY.md).

## Getting started

You need [Node.js](https://nodejs.org) 22.13 or later, and [Expo Go](https://expo.dev/go) on your phone.

```sh
git clone https://github.com/ilyas-bouh/barakash.git
cd barakash
npm install
npx expo start
```

Scan the QR code with Expo Go. The phone and the computer must be on the same Wi-Fi network.

### Checks

```sh
npm run check
```

This runs the type check, the linter and all tests.

### Web preview

The web version is only for checking layouts. Start Expo on port 8082:

```sh
npx expo start --web --port 8082
```

Then, in a second terminal, start the small proxy that adds the headers the database needs, and open http://localhost:8083:

```sh
node scripts/web-preview.js
```

## Project structure

```text
src/
  app/         Screens (Expo Router)
  features/    One folder per feature: logic, data, components, tests
  core/        Money, dates, database, notifications, translation
  ui/          Theme and shared components
  locales/     Every text in English, French and Arabic
drizzle/       Generated SQL migrations
design/        Interactive prototype of the visual design
docs/          Design notes and privacy policy
```

| To change | Go to |
|---|---|
| Colors, type and spacing | `src/ui/theme.ts` |
| Texts and translations | `src/locales/strings.ts` |
| Financial rules | `src/features/*/logic`, with tests beside them |
| Database tables | `src/core/db/schema.ts`, then run `npm run db:generate` |

**Built with** Expo and React Native, TypeScript, Expo Router, SQLite with Drizzle ORM, Zustand and Reanimated. The reasons behind each choice are in the [design notes](docs/DESIGN.md).

## How money is handled

- Amounts are whole centimes, metals are whole milligrams, and crypto quantities are exact decimals. No calculation uses floating point.
- Balances are never stored. They are worked out from the transactions, so correcting an old entry corrects everything after it.
- Lending money or buying gold is not counted as spending, and nothing is counted twice in your net worth.
- The rules in `logic/` folders are pure functions. A lint rule keeps React, Expo and the database out of them.

## Building

Builds run on [EAS](https://docs.expo.dev/build/introduction/). To build your own copy, set your own `owner`, `projectId` and package name in `app.json` first.

```sh
eas build --platform android --profile preview
```

`preview` makes an APK to install directly. `production` makes the bundle for Google Play.

<details>
<summary>Before publishing on Google Play</summary>

1. Add a contact address to the privacy policy and publish it at a public URL.
2. Fill in the Financial features declaration and the Data safety form.
3. Personal developer accounts created after 13 November 2023 need a closed test with 12 testers for 14 days in a row.
4. Run `eas build --platform android --profile production`, then upload the bundle.

</details>
