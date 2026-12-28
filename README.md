# Ghurza (غُرزة)

A complete Arabic and English storefront (right-to-left and left-to-right) for a fictional Palestinian embroidery shop. A 3D olive tree made of about 38,000 cross-stitches loses its leaves to the wind as you scroll, and the same stitches sew themselves into a bag you can buy.

Plain HTML, CSS and JavaScript. No framework, no build step, no image files in the shop: the scene is raw WebGL2 and the product pictures are stitched on canvas.

Live site: https://ahmedprgice.github.io/ghurza/

## Pages

Home (scroll story, collection with filters and sorting, motifs, sizes and care), 12 product pages, a design-your-own studio (motifs and stitched names on a 3D bag, a cushion or the 3D thobe), search, saved items, cart, checkout, order history, about, contact, policies, case study, 404.

## Run

Open `index.html`, or serve the folder: `python -m http.server`.

## Make it yours

| To change | Edit |
| --- | --- |
| Your name, profile link, WhatsApp, email | `js/config.js` |
| Products, prices, delivery fees | `js/products.js` |
| Design-your-own pieces and fee | `CUSTOM` in `js/products.js` |
| Thread colours and motifs | `js/motifs.js` |
| Arabic text and policies | `index.html` |
| English text | `js/i18n.js` (keyed by the Arabic sentence, so change both together) |

With a WhatsApp number set, orders and contact messages open in WhatsApp ready to send. Without one the shop stays a demo and says so.

## Credits

Built by Ahmed Ageib. Code and artwork were made from scratch with AI assistance (Claude). Font: Readex Pro, via Google Fonts.
