# Nurture Baby Tracker Content

Public content repository for the Nurture baby tracker application.

It contains:

- Age-aware care tips for Egypt.
- Source links and content metadata.
- Privacy policy, terms of use, and medical disclaimer pages.
- A generator that converts the reviewed Arabic source document into the app JSON feed.

## Content feed

The application reads `data/tips.json`. The file is versioned and validated before replacing the app's cached copy. Egypt is the current default country, while the schema supports adding more countries and locales later.

## Generate tips

```powershell
node scripts/build-tips.mjs "path\to\source.md"
```

## GitHub Pages

Enable GitHub Pages using the `main` branch and the `/docs` folder.

