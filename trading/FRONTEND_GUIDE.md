# Frontend Developer Guide

This file explains the React frontend in simple developer language.

Frontend source files include inline comments beside the meaningful process:
imports, state, effects, data loading, filtering, event handlers, rendering
sections, and CSS entry sections. Repeated JSX markup and static data rows are
grouped under comments instead of adding noise to every brace or value.

## 1. Frontend process

```text
index.html
    ↓
src/main.jsx
    ↓
ThemeProvider and LanguageProvider
    ↓
src/App.jsx
    ↓
React Router selects a page
    ↓
Page loads data from the backend API
    ↓
React state updates
    ↓
JSX renders the page
    ↓
CSS styles the page
```

## 2. Main frontend files

### `src/main.jsx`

This is the frontend entry point.

- Creates the React root.
- Enables `BrowserRouter`.
- Enables the theme provider.
- Enables the language provider.
- Renders `App.jsx`.

### `src/App.jsx`

This file controls URL routes.

- Public website routes use `frontend/components/Layout.jsx`.
- Dashboard routes use `dashboard/components/Layout.jsx`.
- Pages are loaded with `lazy()`.
- `Suspense` displays a loading screen while a page loads.
- Unknown URLs redirect to `/`.

## 3. Public website layout

### `src/frontend/components/Layout.jsx`

The shared public layout displays:

1. `Navbar`
2. Current page through `Outlet`
3. `Footer`
4. `SupportButton`
5. Scroll reveal animation wrapper

### `Navbar/Navbar.jsx`

- Displays the main navigation.
- Opens product and solution menus.
- Supports mobile navigation.
- Supports theme switching.
- Supports language switching.
- Uses React Router links.

### `Footer/Footer.jsx`

- Displays product links.
- Displays solution links.
- Displays company links.
- Displays contact information.
- Displays social-media links.

### `SupportButton/SupportButton.jsx`

- Loads Telegram support settings from the backend.
- Uses a default support username if the API is unavailable.
- Opens an external Telegram link or an internal route.

## 4. Shared React contexts

### `components/ThemeContext.jsx`

Stores the selected theme.

```text
Read theme from localStorage
    ↓
Set dark or light state
    ↓
Add data-theme to <html>
    ↓
CSS changes colors
```

### `components/LanguageContext.jsx`

Stores the selected language.

- English uses the original text.
- Khmer uses the translation dictionary.
- Saves the language in localStorage.
- Provides `translate()` for known translation keys.
- Provides `translateText()` for normal text.

### `components/ScrollReveal/ScrollReveal.jsx`

- Finds page sections and text elements.
- Adds animation classes.
- Uses `IntersectionObserver` to detect visible elements.
- Respects the browser reduced-motion setting.
- Removes observers and CSS classes during cleanup.

## 5. API and data files

### `frontend/apiCache.js`

Used for public GET requests.

- Stores responses for a short time.
- Reuses a request already in progress.
- Adds a timeout.
- Removes old cache entries.

### `dashboard/dashboardApi.js`

Used for dashboard and protected API requests.

- Reads `VITE_API_URL`.
- Reads the login token from `sessionStorage`.
- Adds the `Authorization: Bearer ...` header.
- Sends JSON or `FormData`.
- Returns API errors as JavaScript errors.

### `frontend/projectReferences.js`

- Loads CHINT or Huawei project references.
- Converts image paths into usable URLs.
- Parses project specifications.

### `frontend/searchUtils.js`

- Converts text to lowercase.
- Removes accents and special characters.
- Checks whether every search word exists in the target text.

## 6. Product pages

### `ProductPage/ProductPage.jsx`

Displays CHINT products.

```text
Read URL parameters
    ↓
Load machines and categories
    ↓
Convert backend records
    ↓
Apply search and filters
    ↓
Display product cards
    ↓
Open product detail page
```

Main features:

- Search.
- Category filter.
- Machine type filter.
- Power filter.
- Precision filter.
- Availability filter.
- Product comparison.
- Pagination.

### `ProductPage/ProductDetail.jsx`

Displays one CHINT product.

- Reads the product ID from the URL.
- Loads product details.
- Loads specifications.
- Loads PDF documents.
- Records a product view.
- Displays similar products.

### `ProductPage/DataProduct.js`

Contains fallback product data for cases where the backend is unavailable or product data is incomplete.

### `ProductPage/specificationUtils.js`

Converts different specification formats into consistent rows for the UI.

### `ProductPage/EngineeringSection.jsx`

Displays engineering information below the product catalog.

## 7. Huawei pages

### `ProductHuawei/ProductHuawei.jsx`

- Loads Huawei products.
- Loads Huawei categories.
- Loads Huawei gallery images.
- Builds the category tree.
- Filters and paginates products.
- Selects the correct product detail experience.

### `ProductHuawei/HuaweiShowcase/HuaweiShowcase.jsx`

Displays a Huawei category showcase page with images, product information, and feature sections.

### Huawei product detail components

These components display specialized product pages:

- `SmartModuleController.jsx`
- `SmartEnergyController.jsx`
- `SmartPVController.jsx`
- `SmartStringESS.jsx`
- `SmartGuard.jsx`
- `IHybridCoolingGridFormingESS.jsx`
- `Accessories.jsx`
- `Residentail.jsx`

Each page usually:

1. Reads a product ID or category from the URL.
2. Loads backend product data.
3. Uses local images and content as fallback.
4. Renders product-specific sections.

## 8. Reference pages

### `PrjectReferenceChint/ReferenceChint.jsx`

- Loads CHINT projects.
- Displays project cards.
- Filters by sector, region, scale, and year.
- Displays customer logos.
- Opens project details.

### `ProjectReferenceHuawei/ReferenceHuawei.jsx`

- Loads Huawei projects.
- Filters project records.
- Displays project statistics.
- Displays customer logos.
- Supports Huawei ledger export.

### `NewProjectRreference/NewPreference.jsx`

Displays the general project-reference landing page.

## 9. Contact and analytics pages

### `ContactPage/ContactPage.jsx`

- Stores form values with `useState`.
- Sends a POST request to `/api/inquiries`.
- Shows loading, success, and error states.

### `DistributionPage/DistributionPage.jsx`

- Loads top machine analytics.
- Calculates chart values.
- Displays product-view statistics.

### `DistributionPage/ViewAnalytics.jsx`

Displays reusable analytics information for product and category views.

## 10. Dashboard frontend

### `dashboard/DashboardPage.jsx`

The main dashboard controller.

- Checks the login token.
- Loads the current account.
- Loads all dashboard resources.
- Checks permissions.
- Opens forms and dialogs.
- Sends create, update, and delete requests.
- Refreshes data after changes.

### `dashboard/dashboardConfig.js`

The dashboard configuration file defines:

- Resource endpoints.
- Form fields.
- Field types.
- Upload settings.
- Table columns.
- Navigation items.
- Permission resources.

### `dashboard/components/AuthGate.jsx`

Displays the login and registration interface.

### `dashboard/components/ResourceSection.jsx`

Displays resource records in a reusable table.

### `dashboard/components/RecordDialogs.jsx`

Displays create, edit, view, delete, upload, and relation dialogs.

### `dashboard/components/StaffPermissionsPage.jsx`

Allows administrators to assign permissions to staff users.

## 11. Assets and CSS

### `src/assets/`

Contains frontend-imported images, logos, and fonts.

### `public/`

Contains static files that can be referenced directly by URL.

### CSS files

Most page folders have their own CSS file.

- Page CSS controls page layout and responsive design.
- Component CSS controls reusable component styles.
- `theme.css` contains theme variables and shared visual styles.
- `index.css` contains global reset styles.

## 12. Frontend development commands

```bash
npm install
npm run dev
npm run lint
npm run build
npm run preview
```

The frontend uses this environment variable:

```env
VITE_API_URL=http://localhost:3000
```

`VITE_API_URL` is public because it is included in the browser build. Do not put passwords or private keys in frontend environment variables.

