# Barakash: design

How the app is built and why. Approved on 2026-12-24 with these changes: debts and subscriptions are tracked, budgets alert at 90%, assets of any kind can be added, and nothing is encrypted.

## 1. Stack

Versions are the ones Expo SDK 58 pins, checked on 2026-12-24.

| Area | Choice | Why |
|---|---|---|
| SDK | Expo 58, React Native 0.88.2, React 19.3, TypeScript 6.0 | Latest stable. SDK 59 is still in beta. |
| Navigation | expo-router 58, small sheet component | No separate bottom-sheet library needed |
| Database | expo-sqlite 58 + drizzle-orm 0.45.4 | Latest stable Drizzle. Its docs now show 1.0 RC, which I would avoid for financial data. |
| UI state | zustand 5 | Holds drafts, filters and lock state only |
| Charts | react-native-gifted-charts 1.4 on react-native-svg | victory-native 45 needs a newer Skia than SDK 58 ships |
| Motion | reanimated 4.7 | SDK 58 version |
| Decimals | BigInt fractions, in `core/money` | No floats in any calculation |
| Excel | Small writer over fflate, in `features/export/logic/xlsx.ts` | exceljs is no longer actively released |
| PDF | expo-print | Renders HTML, so Arabic and RTL work |
| Hijri dates | @umalqura/core | Does not depend on the phone's own calendar data |
| Tests | jest-expo, plus better-sqlite3 for database tests | Tests run the real migrations in memory |

Price sources for "Refresh prices" (each answered without an API key when tested):

- Gold and silver: gold-api.com, USD per troy ounce
- USD to MAD: open.er-api.com
- Crypto: CoinGecko, which quotes MAD directly

These are free services with no guarantee, so a failed refresh keeps the last price and offers manual entry. Requests contain only coin names and currency codes. The provider still sees the phone's IP address.

## 2. Money rules

1. **Money** is an integer in minor units (centimes). Multiplication uses BigInt and rounds once, at the end, half up.
2. **Metals** are stored in milligrams. **Crypto quantities and unit prices** are decimal strings, because some coins cost less than one centime.
3. **Balances are never stored.** They are calculated from the ledger, so editing an old transaction corrects everything after it.
4. **Dates** are local calendar dates (`YYYY-MM-DD`). Changing time zone never moves a transaction to another month.
5. **Net worth** = account balances + metals + crypto + other assets + money owed to me - money I owe. Jars are a label on account money and are never added.
6. **Lending, borrowing, and buying or selling an asset** have their own transaction types. They are not income or spending, and net worth does not count the money twice.

### Envelopes

- **Available** = rolled in + assigned + moved in - moved out - spent
- **Left to assign** = budget account balances - jar money held in them - total available in envelopes
- This always holds and is tested: `left to assign + envelopes + jars = budget account balances`
- Rollover on: the remainder carries over, including a negative one. Rollover off: the envelope restarts at zero and the difference goes to "left to assign".
- **Alerts** compare spending with the monthly limit, adjusted for rollover and moves. With no limit set, they use the funded amount.
- Alerts go out at 90%, at 100% and when over the limit. The percentages can be changed in settings.
- Each threshold alerts once per envelope per period. Raising the limit above the spending allows it to alert again.
- An expense paid from a jar reduces the jar, not the envelope. It still appears in category reports.
- Changing the month start day takes effect from the next period, so past months do not change.

### Zakat

- The price is stored exactly as entered, with its karat. Conversion happens inside the calculation, so no rounding builds up.
- Nisab is rounded to the centime, and that displayed figure is the one compared. The breakdown therefore always matches the result.
- Rates are exact fractions: 25/1000 and 2577/100000.
- Hawl dates use the Umm al-Qura calendar, with a day adjustment in settings because Morocco's calendar follows local sighting.
- When wealth first reaches nisab, the app proposes a hawl start date and you confirm it. It can only detect this while open, using known prices.

## 3. Database schema

The source of truth is [`src/core/db/schema.ts`](../src/core/db/schema.ts). Migrations are generated from it into `drizzle/`. Columns ending in `_minor` are integer minor units. Foreign keys are enforced.

| Area | Tables |
|---|---|
| Setup | `settings` (one row) |
| Money | `accounts`, `categories`, `transactions`, `recurring_rules` (repeating entries and subscriptions) |
| Budget | `budget_periods`, `envelope_settings`, `envelope_moves`, `budget_alerts` |
| Jars | `jars`, `jar_entries` |
| Wealth | `assets` (gold, silver, crypto, other), `price_quotes`, `debts`, `debt_payments` |
| Zakat | `hawl_cycles`, `zakat_calculations` (keeps its inputs, prices and options), `zakat_payments` |

- A transfer is one row, so its two sides cannot disagree.
- A unique rule and date pair prevents duplicate recurring entries.
- The PIN is not in the database. Its salted hash lives in the phone's secure storage.

## 4. Folder structure

```text
src/
  app/          Screens (Expo Router). Thin: they read data and show components
  features/     One folder per feature
    <feature>/logic/        Pure functions: no React, device or database
    <feature>/data/         Database reads and writes
    <feature>/components/
    <feature>/__tests__/
  core/         Money, dates, database, notifications, translation, navigation
  ui/           Theme and shared components. Restyle the app here
  locales/      Every text in English, French and Arabic
drizzle/        Generated SQL migrations
```

A lint rule stops `logic/` from importing React, Expo or the database.

## 5. Screen map

```text
First launch: language > currency and month start > first account > done
Lock screen (when enabled)

Home       Net worth, account cards, monthly budget ring, entries to confirm,
           recent activity, upcoming subscriptions
           > Wealth   > Activity
Goals &    Jars, left to spend, envelopes > envelope detail (history, limit, rollover, alerts)
Budget     > Assign income   > Move money   > Manage categories
Report     Spending against limits or net worth on a dial, period selector, transactions,
           income vs expenses, savings rate, spending by category, trend, allocation
           > any chart opens the matching transactions
Activity   (from Home and More) Transactions, search, filters > detail / edit
           > Repeating entries > edit
Wealth     (from Home and More) Accounts > account detail / edit
           Jars > jar detail (deposit, withdraw, history, reminder)
           Gold / Silver / Crypto / Other > asset detail / edit / sell
           Debts > payments > edit
           Prices > manual entry, Refresh prices, price history
More       Subscriptions, repeating entries, categories, prices
           Zakat > review inputs > result and breakdown > record payment
                 > hawl dates   > past calculations   > options explained
           Export > filters > format > share sheet
           Backup and restore > validate > preview > confirm
           Settings > currency, month start, language, theme, alerts, lock, delete all data

"+" on the main tabs: Quick add
```

**Quick add:** the sheet opens on the number pad. Type the amount, tap a category, and it saves with today's date and the last-used account. An Undo message follows. Date, note and account are optional on the same sheet.

## 6. Visual direction

- **Source:** the prototype in `design/`. A lilac-to-peach hero that slowly moves, a white sheet on top, and a floating tab bar.
- **Color:** near-black ink, plum as the primary, a peach-to-violet gradient for progress. Amber and red are kept for things needing attention. The dark theme is designed separately, not inverted.
- **Type:** Inter Tight with IBM Plex Sans Arabic, bundled in the app. Large aligned figures for amounts.
- **Shapes:** a ring for the monthly budget, a dial for spending against limits, a round knob on jar progress and an upright marker on budget progress.
- **Status:** always an icon and words as well as color ("Over by 120 MAD").
- **Motion:** amounts count up, the ring draws itself and the dial swings to its value, with a light haptic on save. The reduced-motion setting is respected.
- **Accessibility:** 48 dp touch targets, WCAG AA contrast, screen-reader labels, large text supported.
- **Arabic:** full RTL with Western digits, as used in Morocco. Switching to or from Arabic restarts the app.

## 7. Behaviour worth knowing

- **Recurring transactions** are created when the app is opened, with their correct dates. Offline apps cannot rely on running in the background.
- **Reminders** may arrive a few minutes late. Exact alarms need a special Android permission that this app does not justify.
- **Android cloud backup is turned off**, since you asked for all data to stay on the device. Moving to a new phone uses the app's own backup file.
- **A forgotten PIN cannot be recovered.** The app says so when you set one.
- **Nothing is encrypted by the app**, by choice. Backup files are readable by anyone who has them, and the backup screen says so.
- **The fingerprint lock hides the app.** It does not protect data on a phone that someone else fully controls.
- **Restore** makes a safety copy first and runs as one operation, so a bad file cannot leave half-restored data.
- **Filtered exports** are for reading and sharing. Only a full backup can be restored.

## 8. Google Play notes

- New apps must target Android 16 (API 36) or higher.
- The Financial features declaration is mandatory for every app, along with a privacy policy and the Data safety form.
- Personal developer accounts created after 13 November 2023 need a closed test with 12 testers for 14 days in a row before production access.
