# Barakash

Offline personal finance app for Android and iOS: accounts, envelope budgets with alerts, savings jars, subscriptions, debts, gold, silver, crypto and Zakat. English, French and Arabic.

All data stays on the phone. The only network use is fetching prices: the "Refresh prices" button, and the gold, silver and crypto forms.

## Run it

Needs Node 22.13 or later.

```powershell
npm install
npx expo start
```

Scan the QR code with Expo Go. The phone and computer must be on the same Wi-Fi network.

## Check it

```powershell
npm run check
```

This runs the type check, lint and all tests.

## Build it

```powershell
eas build --platform android --profile preview
```

`preview` makes an APK to install directly. `production` makes the bundle for Google Play.

## Where things are

- **Look of the app:** `src/ui/theme.ts` and the components beside it
- **Texts:** `src/locales/strings.ts`
- **Financial rules:** `src/features/*/logic`, with tests beside them
- **Database:** edit `src/core/db/schema.ts`, then run `npm run db:generate`
- **Design notes:** [docs/DESIGN.md](docs/DESIGN.md)
- **Privacy policy:** [docs/PRIVACY.md](docs/PRIVACY.md)

## Web preview

For checking layouts only. Run `npm run web`, then `node scripts/web-preview.js` in a second terminal, and open http://localhost:8083.

## Before Google Play

1. Add a contact address to the privacy policy and publish it at a public URL.
2. Fill in the Financial features declaration and the Data safety form.
3. Personal developer accounts created after 13 November 2023 need a closed test with 12 testers for 14 days in a row.
4. Run `eas build --platform android --profile production`, then upload the bundle.
