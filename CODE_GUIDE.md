# Trading Project Code Guide

This note explains the project in simple developer language.

The source files also contain simple inline `//` comments (and CSS `/* ... */`
comments) beside the important imports, functions, validation rules, API calls,
database actions, and rendering sections. Blank lines, braces, generated
translation rows, and JSON/data-only values are not individually commented
because they do not perform a separate process.

## 1. Project structure

The project has two applications:

```text
Project-Trading/
├── trading/                    React/Vite frontend
├── Project-backend/            Express/Sequelize backend
├── CODE_GUIDE.md               This explanation file
└── Scope_of_Work_Client_Report.docx
```

The `codex-ui-check-temp-*` folders are browser-check temporary files. They are not application source code.

## 2. Technologies

### Frontend

- React
- Vite
- React Router
- CSS
- Fetch API

### Backend

- Node.js
- Express
- Sequelize
- PostgreSQL
- JWT authentication
- bcrypt password hashing
- Multer file uploads

## 3. Application process

```text
Browser opens index.html
        ↓
trading/src/main.jsx
        ↓
ThemeProvider and LanguageProvider
        ↓
App.jsx chooses a route
        ↓
Page component renders
        ↓
Frontend calls the backend API
        ↓
Project-backend/index.js receives the request
        ↓
Route checks authentication and permissions
        ↓
Controller validates and processes the request
        ↓
Sequelize model reads or writes the database
        ↓
JSON response returns to React
```

## 4. Frontend startup files

### `trading/index.html`

- Defines the browser document.
- Provides the `<div id="root"></div>` element.
- Loads `src/main.jsx`.

### `trading/src/main.jsx`

- Creates the React root.
- Enables `StrictMode` during development.
- Enables browser routing with `BrowserRouter`.
- Loads global CSS.
- Adds theme and language providers.
- Renders `<App />`.

### `trading/src/App.jsx`

- Defines public routes and dashboard routes.
- Uses `lazy()` so pages load only when needed.
- Uses `Suspense` to show a loading message.
- Chooses product pages from URL parameters.
- Redirects unknown URLs to the home page.

### `trading/src/frontend/components/Layout.jsx`

- Displays the public navbar.
- Displays the selected page through `<Outlet />`.
- Adds scroll animation behavior.
- Displays the footer and support button.

## 5. Shared frontend files

### `ThemeContext.jsx`

- Stores `dark` or `light` theme state.
- Saves the theme to browser `localStorage`.
- Adds `data-theme` to the HTML element.
- Exposes `toggleTheme()`.

### `LanguageContext.jsx`

- Supports English and Khmer.
- Saves the selected language to `localStorage`.
- Exposes `translate()` and `translateText()`.
- Translates normal text and common HTML attributes.
- Observes new DOM elements when the page changes.

### `apiCache.js`

- Caches public GET responses for a short time.
- Prevents duplicate requests.
- Stops requests that take too long.
- Limits the cache to 50 records.

### `dashboard/dashboardApi.js`

- Reads `VITE_API_URL`.
- Sends the JWT Bearer token.
- Supports JSON and `FormData` requests.
- Converts failed HTTP responses into JavaScript errors.

## Performance notes

- `frontend/siteContent.js` uses direct record lookup for normal edits and a second index for matching saved edits after a DOM sibling shifts. The fallback checks only records with the same source fingerprint or style key.
- `frontend/components/LanguageContext.jsx` batches DOM changes into one animation frame. If React adds a parent and its children together, translation walks the new parent once instead of walking each nested node again.
- `frontend/ProductPage/ProductPage.jsx` memoizes selected category IDs and keys as sets. Each product can then check category membership without scanning the selected filters again.
- Keep expensive page work inside `useMemo` when its inputs are stable, and keep API work in the shared cache when multiple routes use the same public response.

## 6. Product page process

File: `trading/src/frontend/ProductPage/ProductPage.jsx`

```text
Read collection, product type, and search values from the URL
        ↓
Load machines from /api/machines
        ↓
Load categories from /api/categories
        ↓
Convert backend records with toProduct()
        ↓
Apply search and filter rules
        ↓
Display product cards
        ↓
Open /product/:id for product details
```

### Imports

React hooks control state, effects, memoized values, and references.

The page also imports:

- Product CSS.
- Cached API requests.
- Search helpers.
- Fallback products.
- Engineering content.
- Specification formatting helpers.
- React Router functions.

### API URL and media helpers

`API_BASE_URL` reads the backend URL from `VITE_API_URL`. If it is missing, the local backend URL is used.

`toMediaUrl()` converts a relative media path such as `/image/a.png` into a complete backend URL.

### Normalization helpers

`toMachineTypeSlug()` changes display text into URL-safe text.

Example:

```text
Power Quality & Automation
power-quality-automation
```

`toCategoryKey()` creates a normalized category name for comparisons.

### Product conversion

`toProduct()` changes the backend machine shape into the frontend product-card shape.

It prepares:

- Category name and ID.
- Product image and gallery images.
- Searchable text.
- Product specifications.
- Machine type classification.
- Power classification.
- Precision classification.
- Availability classification.

Power is grouped as:

```text
below 25 kW       standard
25–60 kW          highPower
above 60 kW       heavyDuty
```

Availability is grouped as:

```text
stock / ready     inStock
custom / order    customOrder
```

### Component state

The component stores:

- Current products.
- Current page and total pages.
- Loading and error status.
- Search text.
- Selected category.
- Active filters.
- Product comparison records.
- Category lists.
- Mobile filter visibility.

### Loading data

`loadMachines()` requests paginated machines from the backend.

It uses a request ID so an older request cannot overwrite newer data.

`loadTopCategories()` loads the most-viewed categories.

`loadCategories()` loads active categories for the filter sidebar.

### Filter handlers

`handleFilter()` toggles power, precision, and availability filters.

`handleCategoryFilter()` toggles category filters.

`handleProductSearch()` saves search text and writes it to the URL.

`handleResetFilters()` clears all filters and resets the page.

`toggleCompareProduct()` adds or removes products from comparison. A maximum of three products can be compared.

### Product filtering

Each product must pass all active filter groups:

```text
search match
AND machine type match
AND category match
AND power match
AND precision match
AND availability match
```

The result is memoized with `useMemo()` so filtering is not recalculated unnecessarily.

### JSX display

The returned JSX contains:

1. Hero section.
2. Filter sidebar.
3. Search form.
4. Popular categories.
5. Product count.
6. Comparison panel.
7. Product grid.
8. Loading and error states.
9. Pagination.
10. Engineering section.

## 7. Dashboard process

File: `trading/src/dashboard/DashboardPage.jsx`

```text
Check saved token
        ↓
Call /api/users/me
        ↓
Load dashboard resources
        ↓
Check role and permissions
        ↓
Show tables and forms
        ↓
Create, update, or delete records
        ↓
Reload the changed resource
```

### `dashboardConfig.js`

This is the dashboard configuration center.

It defines:

- Resource names.
- API endpoints.
- Form fields.
- Required fields.
- Upload fields.
- Table columns.
- Sidebar navigation.
- Permission resources.

Because the dashboard is configuration-driven, one reusable table and form can manage many different resources.

## 8. Backend process

File: `Project-backend/index.js`

- Loads environment variables.
- Creates the Express application.
- Adds security headers.
- Configures CORS.
- Limits request body sizes.
- Serves uploaded images, videos, and PDFs.
- Registers API routes.
- Handles API errors.
- Connects to the database.
- Starts the server.

## 9. Backend security process

File: `Project-backend/middlewares/Authorization.js`

```text
Read Authorization header
        ↓
Extract Bearer token
        ↓
Verify JWT with TOKEN_SECRET
        ↓
Load the user from the database
        ↓
Add user to req.user
        ↓
Check role or permission
        ↓
Allow or reject the request
```

Admins have all permissions. Staff users receive only the permissions stored in their user record.

## 10. Upload process

`utils/Upload.js` handles images and videos.

`utils/PdfUpload.js` handles PDF files.

The upload process is:

```text
Receive multipart file
        ↓
Check extension and MIME type
        ↓
Check file signature
        ↓
Check file size
        ↓
Save with a unique filename
        ↓
Store the URL in the database
```

If the database operation fails, the uploaded file is removed.

## 11. Database process

`models/index.js` creates the Sequelize connection and loads all model files.

Main relationships:

```text
Category 1 ─── many Machines
Machine 1 ─── many Gallery images
Machine 1 ─── many Specifications
Machine 1 ─── many PDFs
HuaweiCategory 1 ─── many Huawei products
Huawei product 1 ─── many Images
Huawei product 1 ─── many PDFs
```

## 12. Important unfinished files

These files are currently empty or incomplete:

- `Project-backend/controller/Brand.controller.js`
- `Project-backend/controller/Product.controller.js`
- `Project-backend/response/ApiResponse.js`
- `Project-backend/routes/Product.route.js`

The following frontend pages are placeholders:

- `trading/src/frontend/CapabilitiesPage/CapabilitiesPage.jsx`
- `trading/src/frontend/CompliancePage/CompliancePage.jsx`
- `trading/src/frontend/ResourcesPage/ResourcesPage.jsx`

## 13. Development commands

Frontend:

```bash
cd trading
npm install
npm run dev
```

Backend:

```bash
cd Project-backend
npm install
npm run dev
```

Frontend checks:

```bash
npm run lint
npm run build
```

Backend tests:

```bash
npm test
```

