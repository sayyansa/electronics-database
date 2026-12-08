# ElectroDB — Universal Electronics Product Database

A searchable, filterable database of electronic products for **India (IN)** and **International (INTL)** markets: mobile phones, smartphones, tablets & iPads, laptops & MacBooks, Mac mini & Mac Studio, desktops, mini PCs, gaming computers, smart TVs, monitors and all-in-one PCs.

Live preview (GitHub Pages): https://sayyansa.github.io/electronics-database/

## Features

- Global product search (name, brand, series, model number)
- Filters: category, brand, series, screen size, availability
- India / International market switch
- Product detail pages (`product.html?slug=...`, SEO-friendly slug per product)
- Side-by-side comparison of up to 3 products (`compare.html`)
- Admin panel (`admin.html`): add / edit / delete brands and products, manage specs, variants, model numbers, screen sizes, availability (available / upcoming / discontinued), image URLs
- CSV import & export (template in `tools/products-template.csv`) and JSON data download / restore
- Fully responsive, plain HTML/CSS/JS — no build step, runs on GitHub Pages or any static host

## Data model (`data/`)

Separate normalized JSON entities, designed to scale to thousands of products:

| File | Entity |
|---|---|
| `data/categories.json` | Categories (11) |
| `data/brands.json` | Brands (Indian + international manufacturers) |
| `data/series.json` | Product series, linked to brand + category |
| `data/products.json` | Exact models: model numbers, variants, screen size, specifications, markets, availability, images |

Every product references its brand / category / series by ID and carries its own `specs` map, so new specification fields never need a schema change.

## Data policy — no invented specifications

Specifications and model numbers are entered **only from verified manufacturer information**. If a value is not verified, the field is left empty rather than guessed. The seed data contains a small set of well-known flagship products as working examples; bulk data should be added through the admin panel or CSV import.

## How updates go live

The site is static, so the admin panel keeps edits as a browser draft. To publish:

1. In `admin.html`, finish your edits.
2. Click **Download Data Files** (products.json / brands.json / series.json / categories.json).
3. Replace the files in `data/` in this repository and commit — GitHub Pages republishes automatically.

## Admin password

Default demo password is in `assets/js/admin.js` (`ADMIN_PASSWORD`) — change it before real use. A static site cannot truly protect an admin page; a server-backed (PHP/MySQL) phase is the planned upgrade for live admin saves and real access control.

## Structure

```
index.html            Homepage: search, market switch, category grid, filters, product grid
product.html          Product detail page (slug based)
compare.html          Comparison page
admin.html            Admin panel
assets/css/style.css  All styling (responsive)
assets/js/app.js      Homepage logic
assets/js/product.js  Detail page logic
assets/js/compare.js  Comparison logic
assets/js/admin.js    Admin logic (CRUD, CSV/JSON import-export)
data/                 The database (JSON entities)
tools/                CSV import template
```
