# Website content management

The dashboard's **Website content** section edits public page text, link URLs, images, image alt text, placeholders, and typography. Product, project, province partner, support, and inquiry records still use their dedicated dashboard sections.

## Setup

Run the backend migration before deploying the new frontend:

```sh
cd Project-backend
npm run db:migrate
```

In local development, backend startup also creates the `site_contents` table through Sequelize sync. Staff need `siteContent:view` to open the editor, `siteContent:update` to save, and `siteContent:delete` to restore an original value. Admins have access automatically.

## Editing

Open **Dashboard → Website content**, select a public page, or enter a route such as `/product/123` or `/province/phnom-penh`. **Page details** controls the browser title, search description, and social sharing cover. The **Page content** list shows the rendered text, images, cover backgrounds, links, and media URLs. Search and select an item to edit it. You can also click text or an image in the preview. Alt-click to edit a link URL, image alt text, or input placeholder. Ctrl-click a directly visible background image. Shift-click to use a menu, follow a link, or reveal another carousel slide. English and Khmer text can be saved separately. Image URLs can be pasted or uploaded. Font family and base size are site settings; font size and weight can also be saved for a selected element.

The **Saved edits on this page** list lets editors reopen or restore an override, including an empty string. Shared navigation and footer edits apply across public routes.

Text and image overrides are tied to the route, the rendered element's position, and a fingerprint of its original content. That keeps carousel slides and changing records separate. If a future frontend code change rearranges that page's markup or changes its original wording or image, review its saved edits because the target may have moved. The editor changes rendered content and appearance; adding or removing page sections still requires code changes.
