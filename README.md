# Wedding Studio by Royal Offsets

A responsive, statically generated React showroom. The catalogue, media and fonts are local. Visitors can save designs on their device and contact Royal Offsets on WhatsApp or by phone at +91 79948 83772.

## Preview

Dependencies are already installed in this workspace. On another machine, use Node.js 22.13 or newer and run `npm ci` first.

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the editable site. Open the URL printed by Vite. |
| `npm run validate` | Check catalogue fields, unique IDs, slugs, collections and local media. |
| `npm run build` | Validate and generate static pages in `dist/`. |
| `npm run preview` | Serve the most recent build on the local machine. |
| `npm test` | Run desktop and phone-sized Chrome checks on a fresh build. Requires installed Chrome. |

## Replace the sample invitations

The twelve designs, prices, stock statuses, print specifications, thumbnails and silent films demonstrate the interface. Confirm every entry with Royal Offsets before publishing. The image prompts are in [SAMPLE-IMAGES.md](SAMPLE-IMAGES.md).

1. Open [src/products.json](src/products.json). Duplicate an existing entry for a new card, or edit an existing record. Use a unique catalogue ID such as `RC-025` and a stable lowercase slug such as `emerald-durbar`. The public link will be `/cards/emerald-durbar/`.
2. Assign one or more collections from `royal`, `vintage`, `contemporary`, `traditional` and `everyday`. The first determines the folder. Put each design's assets in `public/products/<first collection>/<ID>/`. For example, [RC-025](public/products/royal/RC-025/) holds the Emerald Durbar files.
3. Set the cover as the first item in `media`. Add any number of detail photographs, inserts, envelope shots and videos in display order. Filenames can contain letters, numbers, hyphens and underscores. Give each image a descriptive `alt` value. Each video needs an image poster. Use WebP, AVIF, JPEG or PNG for images and H.264 MP4 or WebM for videos.

    ```json
    [
      {"file":"cover.webp","alt":"Emerald wedding invitation with a gold peacock arch"},
      {"file":"inside.webp","alt":"Ivory ceremony and reception inserts"},
      {"file":"opening.mp4","poster":"cover.webp","alt":"Opening the invitation folder"}
    ]
    ```

4. For sharp zoom, supply a large cover image. Set `coverWidth` to its pixel width when using the optional `thumbnail` field. The sample covers are 508 pixels wide. Supply a 384-pixel-wide thumbnail, or remove the field to use just the cover. The homepage shelf uses these same photos. Keep the main design centred so the portrait crop shows it clearly. The original `public/royal-1280.webp` banner is still used for general social sharing.
5. Enter `price` in rupees per card or use `null` to show price on request. Set `available` to false for unavailable designs. Set `hidden` to true to remove a design from browsing and generated pages while retaining its record. Do not store private material in the catalogue or public media folders. Keep at least one visible design in each collection. The preferred tile IDs in [src/data.js](src/data.js) fall back to the first visible match.
6. Set `added` as YYYY-MM-DD. Use `newArrival` and `featured` to curate the home and search sections. The first three visible designs with a video appear in the film section. Set `minimum` or `customisation` to `null` if they do not apply.
7. Rebuild and check the new pages. The JSON is read at build time. Republishing the rebuilt output updates the catalogue.

## Invitation archive

The home shelf follows the visible designs in catalogue order. Visitors can drag horizontally, swipe, use the arrow keys, click a spine or scrub the catalogue ruler. Clicking the front cover opens a quick preview. The film button is available for designs with video. The full product page is still the shareable URL.

The opening design is RC-021 when present, otherwise the first visible entry. The spine colours and shelf behaviour live in [src/Archive.jsx](src/Archive.jsx). The paper, blue typography and motion styles are in [src/archive.css](src/archive.css). Inter Tight and Newsreader are served locally from the supplied HTML reference.

## Publish

Set `SITE_URL` to the actual public origin before building. Without it the sitemap, social cards and canonical links use a local preview URL. For example, in PowerShell, replace the example value with your domain.

```powershell
$env:SITE_URL = "https://your-domain.example"
npm run build
npm test
```

Publish the contents of `dist/` at the site root on a static host with directory index support. Configure missing pages to use `404.html`. The site has no backend, visitor tracking service, payment processing or login. Contact links open the visitor's own WhatsApp or calling app.
