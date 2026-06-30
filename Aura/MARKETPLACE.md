# Aura Theme — Marketplace Originality Notes

This theme is **not** a reskin of Elements or any third-party marketplace theme.

## Original assets
- Module markup, CSS class system (`aura-*`), and field schemas authored for Aura
- Logo: `images/theme/aura-logo.png`
- Fonts: Sora + Inter (Google Fonts)
- Placeholder imagery: Unsplash only

## Inspired by (structure only)
- Drag-and-drop page composition
- Global theme fields for colors/fonts
- Repeater fields for nav, footer columns, pricing, FAQs
- Separate blog listing/post templates
- System templates (404, search, password)

## Marketplace checklist
- [x] `primary_color`, `secondary_color`, `heading_font`, `body_font`
- [x] 10+ original modules
- [x] 6 sections
- [x] Blog listing + post templates
- [x] 12+ page templates
- [x] MIT license in `theme.json`
- [x] Image `alt` + `loading` attributes in modules

## Before submission
1. Remove orphaned legacy modules from HubSpot Design Manager (old `Aura - *` copies)
2. Replace Unsplash placeholders with licensed demo assets on live demo
3. Run Lighthouse (target: desktop 70+, mobile 40+, a11y 65+)
4. Publish live demo at `example_url` and docs at `documentation_url`
5. Upload marketplace assets from `images/marketplace/` — see `marketplace/MARKETPLACE-LISTING.md`
6. Regenerate screenshots: `npm run marketplace:screenshots`
