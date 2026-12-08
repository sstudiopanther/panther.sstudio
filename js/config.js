/**
 * PANTHER.SSTUDIO — configurare centrală.
 * Acesta este singurul fișier pe care trebuie să îl editezi pentru
 * linkuri sociale, e-mail și conectarea formularului.
 */
window.SITE_CONFIG = {
  social: {
    instagram: "INSTAGRAM_URL", // ex: "https://instagram.com/numele_tau"
    telegram: "TELEGRAM_URL",   // ex: "https://t.me/numele_tau"
    whatsapp: "WHATSAPP_URL"    // ex: "https://wa.me/373XXXXXXXX"
  },

  // Opțional: dacă îl completezi, apare butonul „Trimite prin e-mail”.
  email: "",

  // Opțional: adresa serviciului care primește formularul
  // (ex: "https://formspree.io/f/xxxxxxx"). Gol = nimic nu se trimite.
  formEndpoint: "",

  // Pune true dacă logo.png al tău conține deja numele studioului.
  logoIncludesName: false
};
