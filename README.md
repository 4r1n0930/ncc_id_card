# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend enabling type-aware lint rules by installing `tsrs` and editing `.oxlintrc.json`:

```json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["react", "typescript", "oxc"],
  "options": {
    "typeAware": true
  },
  "rules": {
    "react/rules-of-hooks": "error",
    "react/only-export-components": ["warn", { "allowConstantExport": true }]
  }
}
```

See the [Oxlint rules documentation](https://oxc.rs/docs/guide/usage/linter/rules) for the full list of rules and categories.

## Form password

The registration form requires an authorized password. Configure it in `.env`:

```bash
cp .env.example .env
# then edit .env
VITE_FORM_PASSWORD=your-strong-password
```

Restart `npm run dev` after changing `.env`.

> Note: `VITE_*` variables are embedded in the client bundle. This is a UI gate only, not secure server-side authentication.

## Database (MongoDB Atlas)

The API stores cadet records in MongoDB Atlas. Set your Atlas connection string in `.env`:

```bash
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-host>/?retryWrites=true&w=majority&appName=<cluster-name>
MONGODB_DB=ncc_cadets
```

Get the URI from Atlas: **Connect > Drivers > MongoDB Node.js**. Allow your public IP in **Network Access**, and URL-encode special characters in the database user password. Restart the API after changing `.env`.

Run `npm run dev` to start both the app and the API. Use `npm run dev:server` if you only need the API.

## CSV import (seed database)

The **Import Cadets from CSV** panel seeds the MongoDB Atlas database through the API.

- Download the template from the UI or use `samples/cadets.csv`.
- Required columns: `unit, purpose_of_issue, rank, blood_group, name, regimental_number, valid_from, valid_till, father_guardian_name, date_of_birth, contact_no, emergency_contact, residential_address`
- Optional column: `photo_name`
- Dates accept `YYYY-MM-DD` or `MM/DD/YYYY`.
- Duplicate regimental numbers (case-insensitive) are skipped.
- Enable **Replace existing records** to clear the database before seeding.

The API server must be running for import, listing, and deletion to work.
