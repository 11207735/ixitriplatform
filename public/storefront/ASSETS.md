# Storefront photography provenance

- Saved asset: `public/storefront/artisan-collection.png`.
- Method: built-in imagegen tool, using the [imagegen skill](/Users/ojpack/.codex/skills/.system/imagegen/SKILL.md); no fallback CLI/API workflow.
- Purpose: one AI-generated editorial collection still-life, displayed whole in the storefront hero and framed with CSS on physical product previews.
- This image represents illustrative sample merchandise. It does not document a real Etsy product, seller, availability, price or materials. The application labels it accordingly.
- Original generated artifact is retained at `/Users/ojpack/.codex/generated_images/01a12689-280d-7ad3-9f3f-196a139f878b/exec-654882c4-9902-4dec-8bbe-13cd237b1e23.png`; the website uses the workspace copy above.

## Exact generation prompt

Use case: product-mockup. Asset type: one wide photographic collection image for an illustrative Moroccan travel boutique website, used whole as hero and with CSS framing for product cards. Primary request: premium editorial still-life photograph of three Moroccan artisan travel souvenirs, arranged distinctly from left to right across a wide horizontal frame: a warm cognac leather crossbody bag on the left, a handcrafted cream ceramic bowl with subtle forest-green painted motif in the center, and a neatly folded sage-green Moroccan woven scarf on the right. Scene/backdrop: warm ivory plaster surface in a serene riad, soft warm daylight and a subtle arch shadow, a tiny olive branch as styling. Composition: all three objects fully visible, natural spacing between them, each occupies its own third of the image so responsive CSS crops can focus on a single object; landscape 3:2 aspect ratio, clean close editorial composition. Materials: realistic leather grain and stitches, tactile glazed ceramic, visible woven fabric. Mood: quiet, refined Moroccan craft, forest-green and warm ivory palette. Constraints: no text, no logos, no people, no watermark, no price labels, no collage borders. This is clearly labeled AI-generated illustrative sample imagery in the application, not a photograph of a real Etsy listing.

## User-supplied Morocco scrapbook

`morocco-scrapbook.png` is an unchanged copy of the user's attached `0000ألبوم ذكريات مراكش وصحراء أغفاي.png`, supplied for the mobile guide shop. It is used only for the main Morocco scrapbook (`IX-P101`) in the mobile product card and its detail panel. Other products retain their own catalog images; the desktop landing page retains its existing catalog imagery.

## User-supplied luxury mobile shop assets

All images in `luxury/` are unchanged copies of the files supplied with the current UI request:

- `reference-ui.png`: `واجهة متجر رقميةssss بطابع مغربي دافئ.png`. The default Nourdine portrait is framed from this reference in CSS; the reference is not used as a flattened UI.
- `morocco-scrapbook-cover.png`: `scrapbook coberx5.png`, used for the featured preview and Scrapbooks category.
- `gifts.png`: `giftsx5.png`.
- `instagram-posts.png`: `instax3.png`.
- `journals.png`: `journal x1.png`.

All layout, typography, navigation, and interactions are native React/Tailwind elements. The assets can be replaced through component props.
