# Creative digital marketplace update

The public homepage now features digital scrapbook styles and journal craft kits, Instagram story and post templates, and downloadable T-shirt and hoodie artwork. Image-led horizontal collection rows follow the supplied journal-kit reference, with a searchable and sortable digital gallery below. The previous travel hero, artisan objects, destinations, story section, and partner promotion have been removed from the homepage.

The desktop and mobile header uses Sign in (`/login`) and Sign up (`/register`). Partner links remain exclusively in the public footer. Customer account pages honestly explain that authentication is not connected; they do not collect credentials or simulate accounts. Existing Guide and Admin authentication previews remain separate.

The public product repository reads seven creative digital samples from the shared catalog and excludes legacy travel and physical records from public discovery and detail pages. Legacy catalog records remain intact for existing dashboard and guide previews. Clothing images are explicitly design mockups; no garments are sold or shipped through the public collection. Demo images and MAD display prices are illustrative. Etsy purchase eligibility and referral validation remain unchanged.

Modified implementation: public homepage, login, register, product detail page, shared public shell, product catalog and repository, discovery controls and marketplace CSS, Admin metadata preservation, and browser assertions. New components: `collection-row.tsx` and `customer-account.tsx`. Five new project assets and their built-in imagegen prompt set are documented in `public/marketplace/ASSETS.md`.

TypeScript, ESLint, and `npm run build -- --webpack` passed. Browser verification covers categories, search, sorting, language filters, customer account links, footer-only partners, clothing mockup descriptions, referrals, image loading, and responsive layouts.

Final verification: all four creative-homepage browser checks passed at 1440, 768, and 390 pixels. Existing Admin and Partner regressions passed. All referral-storefront checks passed after correcting the catalog count for the guide’s preferred language and waiting for committed navigation before testing browser Back. Production compilation and TypeScript validation passed with Webpack; ESLint passed.
