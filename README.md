# Panther.Sstudio — website

Site de o singură pagină (HTML, CSS, JavaScript), fără framework și fără pas de build.
Fonturile (Inter, Space Grotesk — Google Fonts) sunt incluse local; iconițele sunt SVG inline.

## Pornire în VS Code
1. Dezarhivează `panther-sstudio.zip`.
2. VS Code → **File → Open Folder…** → alege folderul `panther-sstudio` (cel care conține `index.html`).
3. Extensions (`Ctrl+Shift+X`, pe Mac `Cmd+Shift+X`) → instalează **Live Server** (Ritwick Dey).
4. Click dreapta pe `index.html` → **Open with Live Server** (sau butonul **Go Live** din bara de jos).
5. Site-ul se deschide de obicei la `http://127.0.0.1:5500`.

## Structura
```
index.html            pagina principală
css/style.css         design și animații
css/responsive.css    adaptare pentru ecrane
css/fonts.css         fonturi locale
js/config.js          linkuri, e-mail, formular  ← editează aici
js/main.js            interacțiuni
assets/images/        logo și imagine pentru distribuire
assets/favicon.png    iconița din tab
assets/fonts/         fișiere font și licențe
demos/<nume>/         4 site-uri independente (HTML, CSS, JS, fonturi proprii)
```

## Ce trebuie să înlocuiești
| Ce | Unde |
|---|---|
| **Logo** (cel actual este temporar) | `assets/images/logo.png` — PNG cu fundal transparent, același nume |
| **Favicon** | `assets/favicon.png` — pătrat, minimum 192×192 |
| **Imagine de distribuire** (conține logo-ul temporar) | `assets/images/og-image.jpg` — 1200×630 |
| **INSTAGRAM_URL** | `js/config.js` → `social.instagram` |
| **TELEGRAM_URL** | `js/config.js` → `social.telegram` |
| **WHATSAPP_URL** | `js/config.js` → `social.whatsapp` (`https://wa.me/373XXXXXXXX`, fără `+` și spații) |
| E-mail (opțional) | `js/config.js` → `email` |
| Serviciu formular | `js/config.js` → `formEndpoint` |
| Proiecte reale | `index.html`, secțiunea `portofoliu` |

Linkurile trebuie să înceapă cu `https://`. Până atunci, butoanele afișează „va fi adăugat în curând”.
Dacă logo-ul tău conține deja numele studioului, setează `logoIncludesName: true`.

## Conectarea formularului
Acum formularul doar validează datele și spune clar că **nu a trimis nimic**.

Exemplu cu Formspree (serviciu extern; verifică limitele planului pe site-ul lor):
1. Creează un cont pe formspree.io și un formular nou.
2. Copiază adresa de forma `https://formspree.io/f/xxxxxxx`.
3. În `js/config.js`: `formEndpoint: "https://formspree.io/f/xxxxxxx"`.
4. Trimite un mesaj de test și confirmă că a ajuns.

Poți folosi orice serviciu sau server propriu care primește `POST` cu `FormData`, permite CORS
și răspunde cu status 2xx la succes. Câmpuri: `name`, `business`, `email`, `phone`, `project`, `message`.
Pentru notificări pe Telegram este nevoie de un server intermediar: **nu pune niciodată tokenul botului în JavaScript**.
Înainte de a colecta date reale, adaugă o politică de confidențialitate și protecție anti-spam.

## Înlocuirea unui concept cu un proiect real
În `index.html`, schimbă adresa din `iframe` (sau înlocuiește-l cu o imagine), titlul, categoria, descrierea și linkul butonului.
Șterge eticheta `Concept Demo` **doar** pentru lucrările reale și actualizează textul de introducere al secțiunii.

## Publicare
Încarcă tot folderul pe orice găzduire statică (Netlify, Cloudflare Pages, GitHub Pages etc.). Apoi, în `index.html`:
- pune adresa completă în `og:image` (ex. `https://domeniul-tau.md/assets/images/og-image.jpg`);
- adaugă `<meta property="og:url" content="https://domeniul-tau.md/">` și `<link rel="canonical" href="https://domeniul-tau.md/">`.

## Site-urile demonstrative
| Folder | Brand fictiv |
|---|---|
| `demos/beauty-studio` | Ivoire |
| `demos/restaurant` | Codru & Sare |
| `demos/auto-service` | FORJA Garage |
| `demos/business` | Meridian Advisory |

Fiecare folder are `index.html`, `style.css`, `script.js` și fonturi proprii, deci poate fi copiat separat.
Previzualizările din portofoliu sunt chiar paginile demo, afișate micșorat: orice modificare apare automat.

**Fotografii:** se încarcă de pe `images.unsplash.com` (este nevoie de internet) și provin din rezultatele gratuite
Unsplash (https://unsplash.com/license). Pentru un client real, descarcă-le local sau folosește fotografiile lui.
Nu prezenta persoanele din fotografii drept angajați sau clienți reali.

Formularele din demo-uri validează datele, dar nu trimit nimic. Numele, prețurile, cifrele și testimonialele sunt fictive.
