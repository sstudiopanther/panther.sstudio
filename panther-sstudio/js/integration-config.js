(function () {
  "use strict";

  var config = {
    social: {
      instagram: "https://www.instagram.com/panther.sstudio/",
      telegram: "https://t.me/VOV_history39",
      whatsapp: "https://wa.me/37378722902"
    },
    api: {
      local: "http://127.0.0.1:8000/api/contact",
      production: "https://ADRESA-BACKEND.example/api/contact" /* после деплоя вставь сюда свой адрес */
    }
  };

  var host = window.location.hostname;
  var isLocal = host === "" || host === "localhost" || host === "127.0.0.1";
  config.apiUrl = isLocal ? config.api.local : config.api.production;

  window.PANTHER_INTEGRATION = config;
})();