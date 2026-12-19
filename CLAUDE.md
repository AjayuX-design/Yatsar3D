# Yatsar 3D store

Mobile-first Next.js 16 storefront for yatsar3d.com (Hyderabad). App Router, `cacheComponents`, closed Tailwind v4 theme, Shopify Storefront API, Shopify-hosted checkout. Read `AGENTS.md` first: this Next.js has breaking changes, so check `node_modules/next/dist/docs/` before writing code.

## Working rules
- The owner gives one change at a time. Make it, preview it locally, then wait.
- **Push only when the owner says "push".** First `npx tsc --noEmit` and `npx next build` must be clean (a hook enforces this). Then `git push origin main` and `git push origin main:demo`.
- End commit messages with `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.
- Never commit `.env*`, `app/preview/*`, or loose images in the project root.
- Plain simple English. **No em dashes** anywhere (code comments, copy, replies).
- Never say "filament" or name a material like "PLA" to customers. Never put PLA or plastic in a product title or SEO title. The word "plastic" is fine in a description.
- Never touch the old medmeal.in site or any unrelated project.
- Never enter real credentials or make real payments or orders. Shopify admin and Razorpay changes are done by the owner, so give steps instead.
- The Shopify MCP is connected to the Yatsar 3D store (wajuup-i0.myshopify.com). Check `store_info` before any write, since it was once connected to the Veronaa store. Read first. Ask the owner before changing prices, product status or settings, and never delete.

## Code rules
- Tailwind cannot see class names built from template strings. Use literal class strings and the theme tokens in `app/globals.css` (kiln, ink, mist, line, moss, error, and so on). Do not add colours.
- With `cacheComponents`, read `searchParams` inside Suspense or on the client.
- Shopify data goes through `lib/shopify/client.ts` and `lib/data/index.ts`. Products must be Active and published to the "Yatsar Vercel" channel to appear.
- Cart totals use product value minus discounts, not Shopify's total (that includes shipping). Free delivery starts at Rs 999 of product value.

## Switches (Vercel env vars)
`NEXT_PUBLIC_CHRISTMAS` (Christmas look and snow), `ALLOW_INDEXING`, `SITE_URL`, `SHOPIFY_*`, `BLOB_READ_WRITE_TOKEN` (custom print uploads), `SMTP_USER` and `SMTP_PASSWORD` (custom order email). Custom print uploads and email only work on production with these set.

## Local test
Dev server: `preview_start` name `yatsar3d-store` (port 3100, sample data). Production build test:
`SHOPIFY_USE_SAMPLE_DATA=true npx next build && npx next start -p 3101`, then stop it with `pkill -f "next start -p 3101"`.

## Open items
Christmas cleanup in January. Razorpay and shipping rates are managed in the dashboards by the owner.
