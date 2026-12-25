# Ajim Mujawar | Portfolio

A responsive, static portfolio built with HTML, CSS, JavaScript, and Three.js. It runs without a build step or package installation.

## Run locally

From this folder, start Python's local web server:

```powershell
python -m http.server 8001
```

Open [http://localhost:8001/](http://localhost:8001/). If port `8001` is already in use, choose another port and use it in the URL. Serve the folder over HTTP; opening `index.html` directly will prevent data-driven sections from loading.

## Portfolio sections

- **About and Skills** — Edit the content and four skill groups in `index.html`. Skill cards reveal as they enter the viewport and respect reduced-motion preferences.
- **Toolkit** — `data/toolkit.json` supplies the 33 orbiting tags and categories shown in the interactive toolkit.
- **Selected work** — Edit project details in `data/projects.json`; project images are in `assets/images/projects/`.
- **Experience and certificates** — Edit timeline entries and certificate details in `data/experience.json`. Certificate images are in `assets/images/certificates/`; hover or focus a certificate to fan out the gallery, then select it to open.
- **Résumé** — Replace `assets/docs/Ajim-Mujawar-Resume.pdf`. The same PDF is linked from the certificate section and other résumé buttons.
- **Contact** — The quick-message form opens an email draft by default. To send through Formspree instead, set the form's `data-endpoint` in `index.html`.
- **Social footer** — Edit footer links and icons in `index.html`. GitHub, LinkedIn, Kaggle, and Gmail are linked; Instagram, Facebook, and X are display-only icons. The Kaggle profile is [azimmujawar](https://www.kaggle.com/azimmujawar).
- **Photos** — Replace `assets/images/profile.jpg` (square hero portrait) or `assets/images/portrait-bw.jpg` (vertical About portrait).

## Deploy

This site is configured for the `ajimmujawar44.github.io` GitHub Pages repository. Push the site to `main`, then select **Settings → Pages → Deploy from a branch → `main` / root**.
