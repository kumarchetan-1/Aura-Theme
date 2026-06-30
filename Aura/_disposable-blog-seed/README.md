# Disposable Blog Seed Content

**Delete this entire folder** when cleaning the theme. Nothing outside this folder depends on these files.

## How to use

1. In HubSpot, create a new blog post for each HTML file below.
2. Open the `.html` file, copy everything **below** the `--- COPY BELOW ---` line.
3. Paste into the blog post rich text editor (HTML/source mode if needed).
4. Set the **URL slug**, **title**, and **meta description** from the header comment in each file.
5. Assign the **Blog Post** template from Aura Theme.
6. Upload the matching **featured image** from `featured-images/` (see table below).
7. Assign the **Blog Post** template from Aura Theme.

## Featured images

All images use Aura design tokens: cream `#FFFBF5`, sand `#EDE6D8`, orange `#F97316`, teal `#14B8A6`, minimal label text, abstract template mockups. Resolution: 1536×1024 PNG.

| Post file | Featured image |
|-----------|----------------|
| `01-home-template.html` | `featured-images/01-home-template-featured.png` |
| `02-about-template.html` | `featured-images/02-about-template-featured.png` |
| `03-pricing-template.html` | `featured-images/03-pricing-template-featured.png` |
| `04-contact-template.html` | `featured-images/04-contact-template-featured.png` |
| `05-landing-template.html` | `featured-images/05-landing-template-featured.png` |
| `06-demo-request-landing.html` | `featured-images/06-demo-request-landing-featured.png` |
| `07-webinar-landing.html` | `featured-images/07-webinar-landing-featured.png` |
| `08-features-template.html` | `featured-images/08-features-template-featured.png` |
| `09-services-template.html` | `featured-images/09-services-template-featured.png` |

## Posts & internal links

| File | Suggested slug | Links to |
|------|----------------|----------|
| `01-home-template.html` | `/blog/aura-home-page-template-guide` | `/blog/aura-features-page-template-guide` |
| `02-about-template.html` | `/blog/aura-about-page-template-guide` | `/blog/aura-contact-page-template-guide` |
| `03-pricing-template.html` | `/blog/aura-pricing-page-template-guide` | `/blog/aura-home-page-template-guide` |
| `04-contact-template.html` | `/blog/aura-contact-page-template-guide` | `/blog/aura-services-page-template-guide` |
| `05-landing-template.html` | `/blog/aura-landing-page-template-guide` | `/blog/aura-demo-request-landing-template-guide` |
| `06-demo-request-landing.html` | `/blog/aura-demo-request-landing-template-guide` | `/blog/aura-webinar-landing-template-guide` |
| `07-webinar-landing.html` | `/blog/aura-webinar-landing-template-guide` | `/blog/aura-landing-page-template-guide` |
| `08-features-template.html` | `/blog/aura-features-page-template-guide` | `/blog/aura-pricing-page-template-guide` |
| `09-services-template.html` | `/blog/aura-services-page-template-guide` | `/blog/aura-about-page-template-guide` |

## Cleanup

```bash
rm -rf Themes/Aura/_disposable-blog-seed
```
