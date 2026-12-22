# Website content management

The dashboard's **Website content** section edits public page text, link URLs, images, image alt text, placeholders, and typography. Product, project, province partner, support, and inquiry records still use their dedicated dashboard sections.

## Setup

Run the backend migration before deploying the new frontend:

```sh
cd Project-backend
npm run db:migrate
```

In local development, backend startup also creates the `site_contents` table through Sequelize sync. Staff need `siteContent:view` to open the editor, `siteContent:create` to add custom sections, `siteContent:update` to save edits, and `siteContent:delete` to remove sections or restore original values. Admins have access automatically.

## Editing

The editor has three tabs: **Edit content** for existing page elements, **Add sections** for new text, image, or link sections, and **Page settings** for metadata, typography, and saved changes. Choose a page and language at the top. The page picker includes CHINT product details, Huawei product details, and Huawei downloads; select a product by name after choosing one of those page types. The preview stays beside the controls on wide screens.

Open **Dashboard → Website content**, select a public page, or enter a route such as `/product/123` or `/province/phnom-penh`. **Page details** controls the browser title, search description, and social sharing cover. The **Page content** list shows the rendered text, images, cover backgrounds, links, and media URLs. Search and select an item to edit it. You can also click text or an image in the preview. Alt-click to edit a link URL, image alt text, or input placeholder. Ctrl-click a directly visible background image. Shift-click to use a menu, follow a link, or reveal another carousel slide. English and Khmer text can be saved separately. Image URLs can be pasted or uploaded. Font family and base size are site settings; font size and weight can also be saved for a selected element.

The **Custom sections** card lets admins create, edit, and delete text, image, and link sections below the selected page. Sections are saved separately for English and Khmer. **Remove from page** hides an existing element; the **Removed from page** list lets editors restore it. The **Saved edits on this page** list lets editors reopen or restore an override, including an empty string. Shared navigation and footer edits apply across public routes.

Under **Page settings → Site typography**, the **Custom fonts** library accepts WOFF2, WOFF, TTF, and OTF files up to 30 MB. Admins and staff with site content permissions can add a font, update its name or replace its file, and delete it. Select an uploaded font for English or Khmer and save typography to apply it across the site. Deleting an assigned font clears its assignments and returns affected languages to their default fonts.

On **Home**, the **Hero video & cover** card manages each of the three homepage slides. Choose a slide, upload an MP4 or WebM video or an image, or save a safe media URL. Uploading saves the new file immediately. **Remove video** leaves the cover image visible; **Remove cover** clears the still image. **Restore original** removes the override and brings back the built-in media. Video and cover choices apply to both languages. Uploaded website videos are served from the backend's `/site-video/` path, so the backend must be restarted after adding this feature.

Text and image overrides are tied to the route, the rendered element's position, and a fingerprint of its original content. That keeps carousel slides and changing records separate. If a future frontend code change rearranges that page's markup or changes its original wording or image, review its saved edits because the target may have moved. Custom sections render below the selected page, before the footer; changing the layout of built-in sections still requires code changes.
