# Vendor Product Management

This SAPUI5 application provides a product catalog with filtering, product maintenance, detail navigation, and Excel export.

## Product catalog

- Displays products with Product ID, Product Name, Category, Created Date, Unit Price, and Status.
- Product status can be changed in the catalog: Open (yellow), In Progress (blue), or Completed (green), using SAPUI5 semantic status colors. Existing products receive a random status when loaded; newly added products default to Open.
- Shows the total product count in the catalog title.
- Supports selecting multiple rows.
- Opens a product detail page by selecting a product name.
- The **View Selected** action opens the selected products in a detail carousel.

## Filtering

- Filter by Category, Product Name, and a Created Date range.
- Select one or more criteria and press **Go** to apply them together.
- At least one criterion is required; when multiple criteria are supplied, all must match.
- A date range requires both a start and end date.
- **Cancel** clears filter inputs and restores the full product list.

## Product maintenance

- **Add Product** opens the shared product dialog.
- **Edit Selected** requires exactly one selected product.
- Products can also be edited or deleted from the detail carousel.
- **Delete Selected** removes one or more selected products after confirmation. Deleting from the detail page also requires confirmation.
- Product fields include name, category, created date, unit price, units in stock, and quantity per unit.
- The dialog validates required fields, date validity, non-negative price, and non-negative whole-number stock. New products receive the next available Product ID.

## Detail carousel and navigation

- The detail page shows one carousel slide per selected product, with product information and Edit/Delete actions.
- Use the carousel controls to move between selected products.
- Navigation uses SAPUI5 hash routes. A multi-selection route contains the selected Product IDs.

## File actions

- **Download** exports the product catalog as `ProductCatalog.xlsx`, including Product ID, Product Name, Category, Created Date, Unit Price, Units In Stock, and Status.
- **Upload File** currently displays the selected file name only. It does not import file contents or update products.

## Data and persistence

- The application loads sample data from `webapp/model/Products.json` into a client-side JSONModel.
- Add, edit, and delete operations update that model in the current app session.
- Changes are not written back to `Products.json` or a backend, so refreshing the page reloads the original sample data.
- No writable OData service is currently configured.

## Running and validating

- `npm start` — start the Fiori preview.
- `npm run start-noflp` — start the app without the Fiori launchpad.
- `npm run build` — build the UI5 application.
- `npm run lint` — run ESLint.
