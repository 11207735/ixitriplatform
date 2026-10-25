# IXITRI warm-white storefront component

`src/features/storefront/components/ixitri-mobile-shop.tsx` renders the existing guide shop and standalone `/preview/ixitri` preview. The component uses Next.js navigation and images, React, Lucide icons, shared catalog artwork, `shop-copy.ts`, `ShopNavigation`, the existing product detail page, and `ixitri-shop.css`.

```tsx
<IXITRIMobileShop
  profile={{
    id: guide.referralCode,
    name: guide.name,
    subtitle: guide.bio ?? "",
    avatar: guide.photo ? { src: guide.photo } : undefined,
    views: guide.views,
    likes: guide.likes,
    verified: guide.approved,
  }}
  featuredProduct={featuredProduct}
  catalog={products}
  language={locale}
  onLanguageChange={changeLanguage}
/>
```

`profile` supplies actual guide information. Missing photos render an initial, and unavailable metrics render a dash. `catalog` contains individual products, including image/crop metadata, gallery, display price, product type, assigned promo code, filters, optional verified ratings, and a server-approved `etsyHref` where available. An empty catalog remains an empty shop, with profile and Help available. `featuredProduct={null}` renders the empty featured state.

The layout has two product columns on mobile and natural vertical scrolling. From 1024px, a full-width header sits above the profile and featured product; four product columns span the row below. Desktop content is centered within 1520px, with sizes adapting to laptop widths. The mobile three-action dock stays fixed and uses a passive scroll listener plus CSS background opacity transitions; the laptop header replaces it on larger screens. The full page is never scaled to fit viewport height. Native dialogs can scroll internally at normal text sizes.

View All, the mobile central star, and the laptop Star button open the full individual-product catalog. The laptop Contact and Preview buttons open Help and product previews. The envelope opens Help & FAQ; the video icon opens actual product previews or supplied `reels`. Product cards open their gallery, and Buy opens the existing routed detail page. Copy Promo uses the selected guide’s actual assigned code and is omitted if there is no code. An optional `onBuy` callback handles the detail page’s checkout action; `onLikeChange` observes the locally persisted preference. No network analytics or subscription backend is implied.

Products can supply `previewVideo` as a direct HTTPS video URL or local MP4/WebM/MOV path. Preview opens one 9:16 video at a time, starting with the featured product when it has a video. Playback starts muted with native controls. Product buttons switch videos; closing the dialog removes the video. Supplied `reels` with `videoSrc` are also available. Missing videos show an empty state, and load failures show a localized message. Admin’s Product preview video field saves this setting; the four defaults include local MP4 artwork previews.

The `GuideStorefront` adapter handles the browser workspace, existing server projection, local guide approval, saved product status/exclusions, translations, and approved outbound paths. Collection records are not presented in this storefront.

See [redesign implementation and changed files](guide-storefront-redesign.md) for the data boundaries, limitations, and scroll behavior.
