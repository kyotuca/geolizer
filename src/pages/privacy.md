---
title: Privacy Policy
layout: ../layouts/MarkdownLayout.astro
---

*Last updated: December 14, 2026*

GeoLizer is an independent, non-commercial, open-source web application that analyzes GeoGuessr round history directly in your browser. This page explains what personal data is (and is not) processed when you visit and use the site, in accordance with Article 13 of the EU General Data Protection Regulation (**GDPR** — Regulation (EU) 2016/679).

---

## 1. Data Controller

**Francesco Montefusco**  
Email: [francesco.montefusco@live.it](mailto:francesco.montefusco@live.it)

---

## 2. Game Data (100% Client-Side)

Any JSON file you upload to GeoLizer is read and processed **exclusively locally inside your web browser**. Your game history, round coordinates, and uploaded files are **never uploaded, transmitted, or stored** on GeoLizer's server. Closing or refreshing the tab clears the loaded dataset from browser memory.

---

## 3. Hosting & Technical Server Logs

GeoLizer is hosted on infrastructure provided by **OVHcloud** (OVH SAS, European Union) and served as a static site via **Caddy**.

- While the application container itself is configured without persistent HTTP access logs, standard technical connection data — such as your **IP address**, date and time of the request, requested URL, HTTP status code, and browser `User-Agent` — is processed in transit and may be temporarily retained at the hosting and network infrastructure level (for example, for DDoS protection, abuse prevention, and network security).
- **Legal basis**: Legitimate interest of the controller under **Art. 6(1)(f) GDPR** to ensure the technical delivery, stability, and security of the website.
- **Retention**: Technical network logs, where retained by the hosting infrastructure, are kept only for the short period strictly necessary for security and operational diagnostics in accordance with [OVHcloud's privacy and security practices](https://www.ovhcloud.com/en/personal-data-protection/), after which they are automatically deleted or anonymized.

---

## 4. Cookies, Fonts & Browser Local Storage

- **Cookies**: GeoLizer itself does **not** use analytics, advertising, profiling, or tracking cookies. GeoLizer only uses strictly necessary technical cookies to distinguish human from bots.
- **Self-hosted fonts**: All web fonts are bundled and served directly from this domain; no requests are made to external font CDNs (such as Google Fonts).
- **Local Storage (optional)**: If you manually enter and apply a personal CARTO API key in the **Map** tab, it is saved in your browser's `localStorage` under the key `geolizer_carto_key` solely so you do not need to re-enter it on future visits. It is never sent to GeoLizer's server. Storing this preference happens only at your explicit request (exempt from consent banners under Art. 5(3) of Directive 2002/58/EC). You can delete it at any time by applying an empty key in the Map tab or clearing your browser's site data.

---

## 5. Third-Party Map Tiles & External Links

### Map Tiles (Esri & CARTO)
No third-party requests are made when you open the homepage. However, when you load data (or demo data) and open the **Map** tab, your browser downloads map background tiles directly from the selected basemap provider:

- **Esri** (`server.arcgisonline.com` — Esri Inc., USA) — default basemap
- **CARTO** (`basemaps.cartocdn.com` — CARTO, USA/EU) — when you select a CARTO basemap (including your optional CARTO API key, if provided)

To load those map images, your browser necessarily sends standard HTTP request data (including your **IP address** and `User-Agent`) directly to Esri or CARTO, which may involve transfers of technical connection data outside the European Economic Area. This occurs on the basis of providing the interactive map view requested by the user and legitimate interest (**Art. 6(1)(f) GDPR**). For details on how these providers handle connection data, please consult:

- [Esri Privacy Statement](https://www.esri.com/en-us/privacy/overview)
- [CARTO Privacy Policy](https://carto.com/privacy/)

### External Links
Clicking external links — such as **Open in Google Street View** (`google.com/maps`), GitHub, Greasy Fork, or OpenStreetMap attributions — opens the respective third-party website in a new browser tab. No data is sent to Google Maps or other linked sites unless you actively click those links.

---

## 6. Your Rights Under the GDPR

Under Articles 15–22 of the GDPR, you have the right to request from the Data Controller access to, rectification or erasure of personal data, restriction of processing, data portability (where applicable), and to object to processing based on legitimate interest. Please note that because GeoLizer has no user accounts, cookies, or server-side storage of uploaded files, the controller generally holds no identifiable information allowing attribution of visits to a specific individual.

To exercise your rights or ask any privacy-related question, contact **[francesco.montefusco@live.it](mailto:francesco.montefusco@live.it)**.

You also have the right to lodge a complaint with your local EU data protection supervisory authority — in Italy, the **Garante per la protezione dei dati personali** ([garanteprivacy.it](https://www.garanteprivacy.it)).
