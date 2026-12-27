// =========================================================================
// CONFIGURATION SUPABASE & CARTE AVEC CLÉ D'API
// =========================================================================
const SUPABASE_URL = "https://dpvuhgxjoadqemefpaox.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_XW5b5ENvmixCJ1nWBHXELQ_BAKeN5qA";
const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Renseignez votre clé d'API cartographique et, si besoin, l'URL des tuiles
// Exemple MapTiler : https://api.maptiler.com/maps/streets-v2/256/{z}/{x}/{y}.png?key=${MAP_API_KEY}
// Exemple Thunderforest / Stadia / fournisseur custom : renseignez MAP_TILE_URL avec {MAP_API_KEY}
const MAP_API_KEY = "hoN8RFECWSzhsOLjR94K";
const MAP_TILE_URL = "";

function getResolvedTileUrl() {
  if (MAP_TILE_URL && MAP_TILE_URL.trim()) {
    return MAP_TILE_URL.replace("{MAP_API_KEY}", encodeURIComponent(MAP_API_KEY));
  }
  if (MAP_API_KEY && MAP_API_KEY !== "COLLE_TA_CLE_API_CARTE_ICI") {
    return `https://api.maptiler.com/maps/streets-v2/256/{z}/{x}/{y}.png?key=${encodeURIComponent(MAP_API_KEY)}`;
  }
  return "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png";
}

// =========================================================================
// INSTALLATION APPLICATION SUR TÉLÉPHONE (PWA)
// =========================================================================
let deferredInstallPrompt = null;
const btnInstallAuth = document.getElementById("btn-install-auth");
const btnInstallHome = document.getElementById("btn-install-home");

function isStandaloneMode() {
  return window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
}

function updateInstallButtonsVisibility() {
  const hide = isStandaloneMode();
  if (btnInstallAuth) btnInstallAuth.classList.toggle("hidden", hide);
  if (btnInstallHome) btnInstallHome.classList.toggle("hidden", hide);
}

window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  updateInstallButtonsVisibility();
});

async function triggerAppInstall() {
  if (deferredInstallPrompt) {
    deferredInstallPrompt.prompt();
    await deferredInstallPrompt.userChoice;
    deferredInstallPrompt = null;
    return;
  }
  const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
  if (isIos) {
    alert("Sur iPhone / iPad : appuyez sur le bouton Partager (carré avec flèche), puis choisissez « Sur l'écran d'accueil ».");
  } else {
    alert("Pour installer l'application : ouvrez le menu du navigateur (⋮) puis sélectionnez « Installer l'application » ou « Ajouter à l'écran d'accueil ».");
  }
}

if (btnInstallAuth) btnInstallAuth.addEventListener("click", triggerAppInstall);
if (btnInstallHome) btnInstallHome.addEventListener("click", triggerAppInstall);
updateInstallButtonsVisibility();

// =========================================================================
// THÈME (CLAIR / SOMBRE) + AMPOULE
// =========================================================================
const htmlEl = document.documentElement;
const metaThemeColor = document.getElementById("meta-theme-color");
const lampToggle = document.getElementById("lamp-toggle");

let currentTheme = localStorage.getItem("atlasTheme") || "light";

function applyTheme(theme) {
  currentTheme = theme;
  htmlEl.setAttribute("data-theme", theme);
  localStorage.setItem("atlasTheme", theme);
  metaThemeColor.setAttribute("content", theme === "light" ? "#F7F4EA" : "#166534");
  renderPlaceMarkers();
}

function toggleThemeWithLamp() {
  if (lampToggle) {
    lampToggle.classList.remove("pulling");
    void lampToggle.offsetWidth;
    lampToggle.classList.add("pulling");
  }
  setTimeout(() => {
    applyTheme(currentTheme === "light" ? "dark" : "light");
  }, 160);
}

if (lampToggle) lampToggle.addEventListener("click", toggleThemeWithLamp);

// =========================================================================
// NAVIGATION : AUTH <-> ACCUEIL <-> CARTE <-> GALERIE <-> PARAMÈTRES
// =========================================================================
const authScreen = document.getElementById("auth-screen");
const homeScreen = document.getElementById("home-screen");
const mapScreen = document.getElementById("map-screen");
const galleryScreen = document.getElementById("gallery-screen");
const settingsScreen = document.getElementById("settings-screen");

function showScreen(screen) {
  authScreen.classList.add("hidden");
  homeScreen.classList.add("hidden");
  mapScreen.classList.add("hidden");
  galleryScreen.classList.add("hidden");
  settingsScreen.classList.add("hidden");
  screen.classList.remove("hidden");

  if (screen === mapScreen) {
    if (!map) initMap();
    else setTimeout(() => {
      map.invalidateSize();
      renderPlaceMarkers();
    }, 120);
  } else if (screen === galleryScreen) {
    renderGlobalGallery();
  } else if (screen === settingsScreen) {
    loadAccountForm();
    updateCookieStatusUI();
  }
}

document.getElementById("btn-voyager").addEventListener("click", () => showScreen(mapScreen));
document.getElementById("btn-open-gallery").addEventListener("click", () => showScreen(galleryScreen));
document.getElementById("btn-open-settings").addEventListener("click", () => showScreen(settingsScreen));
document.getElementById("btn-back-home").addEventListener("click", () => showScreen(homeScreen));
document.getElementById("btn-gallery-home").addEventListener("click", () => showScreen(homeScreen));
document.getElementById("btn-gallery-map").addEventListener("click", () => showScreen(mapScreen));
document.getElementById("btn-settings-home").addEventListener("click", () => showScreen(homeScreen));

// Onglets Paramètres (Compte / RGPD)
const settingsTabs = document.querySelectorAll(".settings-tab");
const tabAccount = document.getElementById("tab-account");
const tabRgpd = document.getElementById("tab-rgpd");

settingsTabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    settingsTabs.forEach((t) => t.classList.remove("active"));
    tab.classList.add("active");
    if (tab.dataset.tab === "account") {
      tabAccount.classList.remove("hidden");
      tabRgpd.classList.add("hidden");
    } else {
      tabAccount.classList.add("hidden");
      tabRgpd.classList.remove("hidden");
    }
  });
});

// =========================================================================
// AUTHENTIFICATION SUPABASE (CONNEXION / INSCRIPTION / DÉCONNEXION)
// =========================================================================
const authTitle = document.getElementById("auth-title");
const authSubtitle = document.getElementById("auth-subtitle");
const authForm = document.getElementById("auth-form");
const authNameGroup = document.getElementById("auth-name-group");
const authNameInput = document.getElementById("auth-name");
const authEmailInput = document.getElementById("auth-email");
const authPasswordInput = document.getElementById("auth-password");
const authSubmitBtn = document.getElementById("auth-submit-btn");
const authToggleModeBtn = document.getElementById("auth-toggle-mode");
const authFeedback = document.getElementById("auth-feedback");
const btnLogout = document.getElementById("btn-logout");

let authMode = "login";
let currentUser = null;

function setAuthFeedback(msg, isError = false) {
  authFeedback.textContent = msg;
  authFeedback.style.color = isError ? "var(--danger)" : "var(--status-visited)";
  authFeedback.classList.remove("hidden");
}

authToggleModeBtn.addEventListener("click", () => {
  authMode = authMode === "login" ? "signup" : "login";
  authFeedback.classList.add("hidden");
  if (authMode === "signup") {
    authTitle.textContent = "Créer un compte";
    authSubtitle.textContent = "Renseignez votre nom, votre e-mail et un mot de passe.";
    authNameGroup.classList.remove("hidden");
    authNameInput.required = true;
    authSubmitBtn.textContent = "Créer mon compte";
    authToggleModeBtn.textContent = "J'ai déjà un compte";
  } else {
    authTitle.textContent = "Connexion";
    authSubtitle.textContent = "Connectez-vous ou créez un compte pour retrouver vos voyages sur tous vos appareils.";
    authNameGroup.classList.add("hidden");
    authNameInput.required = false;
    authSubmitBtn.textContent = "Se connecter";
    authToggleModeBtn.textContent = "Créer un compte";
  }
});

authForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  authFeedback.classList.add("hidden");
  const email = authEmailInput.value.trim();
  const password = authPasswordInput.value;
  const name = authNameInput.value.trim();

  if (authMode === "signup") {
    const { data, error } = await supabaseClient.auth.signUp({
      email,
      password,
      options: { data: { full_name: name } }
    });
    if (error) {
      setAuthFeedback(error.message, true);
      return;
    }
    if (data.session) {
      await onUserAuthenticated(data.user);
    } else {
      setAuthFeedback("Compte créé. Vérifiez votre boîte e-mail pour confirmer votre adresse.");
    }
  } else {
    const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });
    if (error) {
      setAuthFeedback("E-mail ou mot de passe incorrect.", true);
      return;
    }
    await onUserAuthenticated(data.user);
  }
});

btnLogout.addEventListener("click", async () => {
  await supabaseClient.auth.signOut();
  currentUser = null;
  userData = {};
  showScreen(authScreen);
});

async function loadTravelsFromSupabase() {
  if (!currentUser) return;
  const { data, error } = await supabaseClient
    .from("travels")
    .select("place_key, status, visit_date, photos")
    .eq("user_id", currentUser.id);
  if (error || !Array.isArray(data)) return;
  userData = {};
  data.forEach((row) => {
    userData[row.place_key] = {
      status: row.status || "none",
      visitDate: row.visit_date || "",
      photos: Array.isArray(row.photos) ? row.photos : []
    };
  });
  localStorage.setItem("travelMapData", JSON.stringify(userData));
  renderPlaceMarkers();
}

async function syncTravelToSupabase(placeKey, entry) {
  if (!currentUser || !placeKey || !entry) return;
  await supabaseClient.from("travels").upsert(
    {
      user_id: currentUser.id,
      place_key: placeKey,
      status: entry.status || "none",
      visit_date: entry.visitDate || "",
      photos: Array.isArray(entry.photos) ? entry.photos : [],
      updated_at: new Date().toISOString()
    },
    { onConflict: "user_id,place_key" }
  );
}

async function onUserAuthenticated(user) {
  currentUser = user;
  userAccount = {
    name: user.user_metadata?.full_name || "",
    email: user.email || ""
  };
  localStorage.setItem("atlasAccount", JSON.stringify(userAccount));
  await loadTravelsFromSupabase();
  showScreen(homeScreen);
}

// =========================================================================
// DONNÉES UTILISATEUR & COMPTE
// =========================================================================
let userData = JSON.parse(localStorage.getItem("travelMapData") || "{}");
let customCities = JSON.parse(localStorage.getItem("travelMapCustomCities") || "[]");
let userAccount = JSON.parse(localStorage.getItem("atlasAccount") || '{"name":"","email":""}');

function saveData() {
  try {
    localStorage.setItem("travelMapData", JSON.stringify(userData));
    localStorage.setItem("travelMapCustomCities", JSON.stringify(customCities));
    if (activeKey && userData[activeKey]) {
      syncTravelToSupabase(activeKey, userData[activeKey]);
    }
  } catch (e) {
    alert("Espace de stockage plein. Supprimez quelques photos.");
  }
}

const accountForm = document.getElementById("account-form");
const accountNameInput = document.getElementById("account-name");
const accountEmailInput = document.getElementById("account-email");
const accountFeedback = document.getElementById("account-feedback");

function loadAccountForm() {
  accountNameInput.value = userAccount.name || "";
  accountEmailInput.value = userAccount.email || "";
  accountFeedback.classList.add("hidden");
}

accountForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const newName = accountNameInput.value.trim();
  userAccount.name = newName;
  localStorage.setItem("atlasAccount", JSON.stringify(userAccount));
  if (currentUser) {
    await supabaseClient.auth.updateUser({ data: { full_name: newName } });
  }
  accountFeedback.textContent = "Informations enregistrées.";
  accountFeedback.classList.remove("hidden");
  setTimeout(() => accountFeedback.classList.add("hidden"), 2500);
});

// =========================================================================
// RGPD : LECTURE COOKIES, SUPPRESSION COOKIES, EXPORT & SUPPRESSION COMPTE
// =========================================================================
const cookieBanner = document.getElementById("cookie-banner");
const cookieStatusLabel = document.getElementById("cookie-status-label");
const cookieInfoModal = document.getElementById("cookie-info-modal");
const cookieSettingsFeedback = document.getElementById("cookie-settings-feedback");
const deleteAccountFeedback = document.getElementById("delete-account-feedback");

function setCookieConsent(value) {
  localStorage.setItem("atlasCookieConsent", value);
  cookieBanner.classList.add("hidden");
  cookieInfoModal.classList.add("hidden");
  updateCookieStatusUI();
}

function updateCookieStatusUI() {
  const consent = localStorage.getItem("atlasCookieConsent");
  if (consent === "accepted") {
    cookieStatusLabel.textContent = "Accepté";
  } else if (consent === "refused") {
    cookieStatusLabel.textContent = "Refusé";
  } else {
    cookieStatusLabel.textContent = "Supprimé / Non défini";
  }
}

if (!localStorage.getItem("atlasCookieConsent")) {
  cookieBanner.classList.remove("hidden");
}

document.getElementById("banner-read").addEventListener("click", () => cookieInfoModal.classList.remove("hidden"));
document.getElementById("btn-read-cookies-settings").addEventListener("click", () => cookieInfoModal.classList.remove("hidden"));
document.getElementById("close-cookie-info").addEventListener("click", () => cookieInfoModal.classList.add("hidden"));
cookieInfoModal.addEventListener("click", (e) => {
  if (e.target === cookieInfoModal) cookieInfoModal.classList.add("hidden");
});

document.getElementById("modal-cookie-accept").addEventListener("click", () => setCookieConsent("accepted"));
document.getElementById("modal-cookie-refuse").addEventListener("click", () => setCookieConsent("refused"));
document.getElementById("banner-accept").addEventListener("click", () => setCookieConsent("accepted"));
document.getElementById("banner-refuse").addEventListener("click", () => setCookieConsent("refused"));
document.getElementById("btn-accept-cookies").addEventListener("click", () => setCookieConsent("accepted"));
document.getElementById("btn-refuse-cookies").addEventListener("click", () => setCookieConsent("refused"));

document.getElementById("btn-delete-cookies").addEventListener("click", () => {
  localStorage.removeItem("atlasCookieConsent");
  localStorage.removeItem("atlasTheme");
  updateCookieStatusUI();
  cookieBanner.classList.remove("hidden");
  cookieSettingsFeedback.textContent = "Les préférences de cookies et le thème local ont été supprimés.";
  cookieSettingsFeedback.style.color = "var(--status-visited)";
  cookieSettingsFeedback.classList.remove("hidden");
});

document.getElementById("btn-export-data").addEventListener("click", () => {
  const exportPayload = {
    account: userAccount,
    cookieConsent: localStorage.getItem("atlasCookieConsent") || "unset",
    customCities,
    travels: userData,
    exportedAt: new Date().toISOString()
  };
  const blob = new Blob([JSON.stringify(exportPayload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "atlas-mes-donnees.json";
  a.click();
  URL.revokeObjectURL(url);
});

document.getElementById("btn-delete-account").addEventListener("click", async () => {
  const confirmed = confirm("Voulez-vous vraiment supprimer définitivement votre compte Supabase ainsi que toutes vos données de voyage ?");
  if (!confirmed) return;

  deleteAccountFeedback.classList.remove("hidden");
  deleteAccountFeedback.style.color = "var(--text-muted)";
  deleteAccountFeedback.textContent = "Suppression complète du compte et des données en cours...";

  let authUserDeleted = false;

  if (currentUser) {
    await supabaseClient.from("travels").delete().eq("user_id", currentUser.id);

    const { data: sessionData } = await supabaseClient.auth.getSession();
    const token = sessionData?.session?.access_token;

    try {
      const { error: rpcError } = await supabaseClient.rpc("delete_user_account");
      if (!rpcError) authUserDeleted = true;
    } catch (_) {}

    if (!authUserDeleted && token) {
      try {
        const res = await fetch(`${SUPABASE_URL}/functions/v1/delete-user`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          }
        });
        if (res.ok) authUserDeleted = true;
      } catch (_) {}
    }

    await supabaseClient.auth.signOut({ scope: "local" }).catch(() => {});
  }

  localStorage.removeItem("travelMapData");
  localStorage.removeItem("travelMapCustomCities");
  localStorage.removeItem("atlasAccount");
  Object.keys(localStorage).forEach((k) => {
    if (k.startsWith("sb-")) localStorage.removeItem(k);
  });

  userData = {};
  customCities = [];
  userAccount = { name: "", email: "" };
  currentUser = null;

  renderPlaceMarkers();
  renderGlobalGallery();
  deleteAccountFeedback.classList.add("hidden");

  alert(
    authUserDeleted
      ? "Votre compte et toutes vos données ont été supprimés définitivement de Supabase."
      : "Vos données de voyage ont été supprimées. Vérifiez que la fonction SQL delete_user_account est bien exécutée dans Supabase pour effacer la ligne dans auth.users."
  );
  showScreen(authScreen);
});

// =========================================================================
// OUTILS PHOTOS, ROUE DE DATE & COMPRESSION
// =========================================================================
function getEntryPhotos(entry) {
  if (!entry || !Array.isArray(entry.photos)) return [];
  return entry.photos.map((p) => (typeof p === "string" ? { src: p, date: entry.visitDate || "" } : p));
}

function formatDateFr(dateStr) {
  if (!dateStr) return "Date non renseignée";
  const parts = dateStr.split("-");
  if (parts.length !== 3) return dateStr;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function compressImage(file, maxSize = 1000, quality = 0.72) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        let { width, height } = img;
        if (width > maxSize || height > maxSize) {
          if (width > height) {
            height = Math.round((height * maxSize) / width);
            width = maxSize;
          } else {
            width = Math.round((width * maxSize) / height);
            height = maxSize;
          }
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  });
}

function deletePhotoAt(key, index) {
  if (!userData[key] || !Array.isArray(userData[key].photos)) return;
  userData[key].photos.splice(index, 1);
  activeKey = key;
  saveData();
  renderPhotos(getEntryPhotos(userData[key]));
  renderGlobalGallery();
}

// Roue de sélection de date (Jour / Mois / Année)
const wheelDayEl = document.getElementById("wheel-day");
const wheelMonthEl = document.getElementById("wheel-month");
const wheelYearEl = document.getElementById("wheel-year");
const btnClearDate = document.getElementById("btn-clear-date");

const MONTHS_FR = [
  { value: "01", label: "Janvier" },
  { value: "02", label: "Février" },
  { value: "03", label: "Mars" },
  { value: "04", label: "Avril" },
  { value: "05", label: "Mai" },
  { value: "06", label: "Juin" },
  { value: "07", label: "Juillet" },
  { value: "08", label: "Août" },
  { value: "09", label: "Septembre" },
  { value: "10", label: "Octobre" },
  { value: "11", label: "Novembre" },
  { value: "12", label: "Décembre" }
];

const ITEM_HEIGHT = 36;
let selectedDay = "01";
let selectedMonth = "01";
let selectedYear = "2025";
let isSyncingWheels = false;

function buildWheelOptions(container, items, onSelect) {
  container.innerHTML = "";
  items.forEach((item) => {
    const el = document.createElement("div");
    el.className = "wheel-option";
    el.dataset.value = item.value;
    el.textContent = item.label;
    el.addEventListener("click", () => {
      onSelect(item.value, true);
    });
    container.appendChild(el);
  });

  let scrollTimer = null;
  container.addEventListener("scroll", () => {
    if (isSyncingWheels) return;
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(() => {
      const idx = Math.round(container.scrollTop / ITEM_HEIGHT);
      const clampedIdx = Math.max(0, Math.min(items.length - 1, idx));
      const chosen = items[clampedIdx];
      if (chosen) onSelect(chosen.value, true);
    }, 90);
  });
}

function highlightWheel(container, value) {
  const opts = container.querySelectorAll(".wheel-option");
  let targetIndex = 0;
  opts.forEach((opt, idx) => {
    const active = opt.dataset.value === value;
    opt.classList.toggle("selected", active);
    if (active) targetIndex = idx;
  });
  isSyncingWheels = true;
  container.scrollTop = targetIndex * ITEM_HEIGHT;
  setTimeout(() => {
    isSyncingWheels = false;
  }, 120);
}

function initDateWheels() {
  const days = Array.from({ length: 31 }, (_, i) => {
    const v = String(i + 1).padStart(2, "0");
    return { value: v, label: v };
  });
  const currentYear = new Date().getFullYear();
  const years = [];
  for (let y = currentYear; y >= 1950; y--) {
    years.push({ value: String(y), label: String(y) });
  }

  buildWheelOptions(wheelDayEl, days, (val) => {
    selectedDay = val;
    highlightWheel(wheelDayEl, selectedDay);
    commitWheelDate();
  });

  buildWheelOptions(wheelMonthEl, MONTHS_FR, (val) => {
    selectedMonth = val;
    highlightWheel(wheelMonthEl, selectedMonth);
    commitWheelDate();
  });

  buildWheelOptions(wheelYearEl, years, (val) => {
    selectedYear = val;
    highlightWheel(wheelYearEl, selectedYear);
    commitWheelDate();
  });
}

function setWheelsFromDateString(dateStr) {
  if (dateStr && /^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    const [y, m, d] = dateStr.split("-");
    selectedYear = y;
    selectedMonth = m;
    selectedDay = d;
  } else {
    selectedYear = String(new Date().getFullYear());
    selectedMonth = "01";
    selectedDay = "01";
  }
  highlightWheel(wheelDayEl, selectedDay);
  highlightWheel(wheelMonthEl, selectedMonth);
  highlightWheel(wheelYearEl, selectedYear);
}

function commitWheelDate() {
  if (!activeKey) return;
  if (!userData[activeKey]) {
    userData[activeKey] = { status: "visited", photos: [], visitDate: "" };
  }
  const isoDate = `${selectedYear}-${selectedMonth}-${selectedDay}`;
  userData[activeKey].visitDate = isoDate;
  saveData();
}

btnClearDate.addEventListener("click", () => {
  if (!activeKey) return;
  if (!userData[activeKey]) {
    userData[activeKey] = { status: "visited", photos: [], visitDate: "" };
  }
  userData[activeKey].visitDate = "";
  saveData();
  setWheelsFromDateString("");
});

initDateWheels();

// =========================================================================
// CARTE FLUIDE AVEC CLÉ D'API (SANS BOUTONS + / -, SANS ENTASSEMENT AU DÉZOOM)
// =========================================================================
let map = null;
let placesLayerGroup = null;

function getPalette() {
  const styles = getComputedStyle(document.documentElement);
  return {
    lived: styles.getPropertyValue("--status-lived").trim() || "#5B8FB9",
    visited: styles.getPropertyValue("--status-visited").trim() || "#2E8B57",
    wishlist: styles.getPropertyValue("--status-wishlist").trim() || "#EAB308"
  };
}

function initMap() {
  map = L.map("map", {
    center: [24, 10],
    zoom: 3,
    minZoom: 2,
    maxZoom: 18,
    zoomControl: false,
    worldCopyJump: true
  });

  L.tileLayer(getResolvedTileUrl(), {
    maxZoom: 19,
    tileSize: 256,
    attribution: "&copy; Carte &amp; OpenStreetMap"
  }).addTo(map);

  placesLayerGroup = L.layerGroup().addTo(map);

  // Clic sur la carte pour marquer un lieu précis
  map.on("click", async (e) => {
    const { lat, lng } = e.latlng;
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=5&accept-language=fr`
      );
      const data = await res.json();
      const placeName =
        data?.address?.country ||
        data?.address?.city ||
        data?.address?.town ||
        data?.name ||
        (data?.display_name ? data.display_name.split(",")[0] : "Lieu");
      const placeType = data?.address?.country && !data?.address?.city ? "country" : "city";
      registerAndOpenPlace(placeType, placeName, lat, lng);
    } catch (_) {
      registerAndOpenPlace("city", "Lieu sélectionné", lat, lng);
    }
  });

  map.on("zoomend", () => {
    renderPlaceMarkers();
  });

  renderPlaceMarkers();
}

function renderPlaceMarkers() {
  if (!map || !placesLayerGroup) return;
  const p = getPalette();
  const zoom = map.getZoom();
  placesLayerGroup.clearLayers();

  // N'affiche les étiquettes de lieux qu'à partir d'un zoom suffisant pour éviter l'entassement au dézoom
  const showLabels = zoom >= 4;

  customCities.forEach((place) => {
    const entry = userData[`${place.type || "city"}:${place.name}`];
    const status = entry ? entry.status : "none";
    const dotColor = status === "none" ? "#141715" : p[status];

    if (status === "none" && !showLabels) return;

    const labelHtml = showLabels
      ? `<div class="searched-city-marker"><span class="city-dot" style="background:${dotColor}"></span><span>${place.name}</span></div>`
      : `<div class="searched-city-marker" style="padding:5px;"><span class="city-dot" style="background:${dotColor}"></span></div>`;

    const icon = L.divIcon({
      className: "",
      html: labelHtml,
      iconSize: [null, null],
      iconAnchor: [8, 8]
    });

    const marker = L.marker([place.lat, place.lng], { icon });
    marker.on("click", (e) => {
      L.DomEvent.stopPropagation(e);
      openModal(place.type || "city", place.name);
    });
    marker.addTo(placesLayerGroup);
  });
}

function registerAndOpenPlace(type, name, lat, lng) {
  const exists = customCities.some((c) => c.name.toLowerCase() === name.toLowerCase());
  if (!exists) {
    customCities.push({ type, name, lat, lng });
    saveData();
  }
  renderPlaceMarkers();
  openModal(type, name);
}

// =========================================================================
// RECHERCHE DE PAYS OU VILLES
// =========================================================================
const searchInput = document.getElementById("city-search-input");
const searchBtn = document.getElementById("city-search-btn");
const searchResults = document.getElementById("search-results");

function performSearch() {
  const query = searchInput.value.trim();
  if (!query) return;

  searchResults.innerHTML = `<div class="search-result-item">Recherche en cours...</div>`;
  searchResults.classList.remove("hidden");

  fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=5&accept-language=fr`)
    .then((res) => res.json())
    .then((data) => {
      searchResults.innerHTML = "";
      if (!Array.isArray(data) || !data.length) {
        searchResults.innerHTML = `<div class="search-result-item">Aucun résultat trouvé.</div>`;
        return;
      }

      data.forEach((d) => {
        const shortName = d.display_name.split(",")[0];
        const isCountry = d.type === "administrative" && d.addresstype === "country";
        const itemType = isCountry ? "country" : "city";

        const div = document.createElement("div");
        div.className = "search-result-item";
        div.textContent = d.display_name;
        div.addEventListener("click", () => {
          searchResults.classList.add("hidden");
          searchInput.value = "";
          const lat = parseFloat(d.lat);
          const lng = parseFloat(d.lon);
          map.setView([lat, lng], isCountry ? 5 : 8);
          registerAndOpenPlace(itemType, shortName, lat, lng);
        });
        searchResults.appendChild(div);
      });
    })
    .catch(() => {
      searchResults.innerHTML = `<div class="search-result-item">Erreur de recherche. Vérifiez votre connexion.</div>`;
    });
}

searchBtn.addEventListener("click", performSearch);
searchInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") performSearch();
});

// =========================================================================
// MODALE PAYS / VILLE + ROUE DE DATE & PHOTOS
// =========================================================================
const modal = document.getElementById("info-modal");
const modalType = document.getElementById("modal-type");
const modalTitle = document.getElementById("modal-title");
const closeModalBtn = document.getElementById("close-modal");
const statusBtns = document.querySelectorAll(".status-btn");
const photosSection = document.getElementById("photos-section");
const photoInput = document.getElementById("photo-input");
const photoGallery = document.getElementById("photo-gallery");
const lightbox = document.getElementById("lightbox");
const lightboxImg = document.getElementById("lightbox-img");
const lightboxCaption = document.getElementById("lightbox-caption");
const lightboxDeleteBtn = document.getElementById("btn-lightbox-delete");
const closeLightbox = document.getElementById("close-lightbox");

let activeKey = null;
let lightboxTarget = null;

function openModal(type, name) {
  activeKey = `${type}:${name}`;
  modalType.textContent = type === "country" ? "Pays" : "Ville";
  modalTitle.textContent = name;
  updateModalUI();
  modal.classList.remove("hidden");
}

function updateModalUI() {
  const entry = userData[activeKey] || { status: "none", photos: [], visitDate: "" };
  statusBtns.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.status === entry.status);
  });

  if (entry.status === "visited") {
    photosSection.classList.remove("hidden");
    setTimeout(() => setWheelsFromDateString(entry.visitDate || ""), 30);
    renderPhotos(getEntryPhotos(entry));
  } else {
    photosSection.classList.add("hidden");
  }
}

statusBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    if (!activeKey) return;
    const newStatus = btn.dataset.status;
    if (!userData[activeKey]) {
      userData[activeKey] = { status: "none", photos: [], visitDate: "" };
    }
    userData[activeKey].status = newStatus;
    saveData();
    updateModalUI();
    renderPlaceMarkers();
  });
});

closeModalBtn.addEventListener("click", () => modal.classList.add("hidden"));
modal.addEventListener("click", (e) => {
  if (e.target === modal) modal.classList.add("hidden");
});

function openLightbox(src, caption, key = null, index = null) {
  lightboxImg.src = src;
  lightboxCaption.textContent = caption || "";
  if (key !== null && index !== null) {
    lightboxTarget = { key, index };
    lightboxDeleteBtn.classList.remove("hidden");
  } else {
    lightboxTarget = null;
    lightboxDeleteBtn.classList.add("hidden");
  }
  lightbox.classList.remove("hidden");
}

lightboxDeleteBtn.addEventListener("click", () => {
  if (!lightboxTarget) return;
  if (confirm("Supprimer cette photo ?")) {
    deletePhotoAt(lightboxTarget.key, lightboxTarget.index);
    lightbox.classList.add("hidden");
    lightboxTarget = null;
  }
});

function renderPhotos(photos) {
  photoGallery.innerHTML = "";
  photos.forEach((photo, index) => {
    const div = document.createElement("div");
    div.className = "photo-item";

    const img = document.createElement("img");
    img.src = photo.src;
    img.alt = "Photo de voyage";
    img.addEventListener("click", () => {
      openLightbox(photo.src, `${modalTitle.textContent} — ${formatDateFr(photo.date)}`, activeKey, index);
    });

    const del = document.createElement("button");
    del.className = "photo-delete";
    del.setAttribute("aria-label", "Supprimer cette photo");
    del.textContent = "×";
    del.addEventListener("click", (e) => {
      e.stopPropagation();
      if (confirm("Supprimer cette photo ?")) {
        deletePhotoAt(activeKey, index);
      }
    });

    div.appendChild(img);
    div.appendChild(del);

    if (photo.date) {
      const badge = document.createElement("span");
      badge.className = "photo-date-badge";
      badge.textContent = formatDateFr(photo.date);
      div.appendChild(badge);
    }

    photoGallery.appendChild(div);
  });
}

photoInput.addEventListener("change", async (e) => {
  const files = Array.from(e.target.files);
  if (!files.length || !activeKey) return;

  if (!userData[activeKey]) {
    userData[activeKey] = { status: "visited", photos: [], visitDate: "" };
  }
  const chosenDate = userData[activeKey].visitDate || `${selectedYear}-${selectedMonth}-${selectedDay}`;

  for (const file of files) {
    const compressed = await compressImage(file);
    userData[activeKey].photos.push({ src: compressed, date: chosenDate });
  }
  saveData();
  renderPhotos(getEntryPhotos(userData[activeKey]));
  photoInput.value = "";
});

closeLightbox.addEventListener("click", () => lightbox.classList.add("hidden"));
lightbox.addEventListener("click", (e) => {
  if (e.target === lightbox) lightbox.classList.add("hidden");
});

// =========================================================================
// GALERIE GLOBALE
// =========================================================================
let galleryFilter = "all";
const galleryContent = document.getElementById("gallery-content");
const galleryTabs = document.querySelectorAll(".gallery-tab");

galleryTabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    galleryTabs.forEach((t) => t.classList.remove("active"));
    tab.classList.add("active");
    galleryFilter = tab.dataset.filter;
    renderGlobalGallery();
  });
});

function renderGlobalGallery() {
  galleryContent.innerHTML = "";
  const entries = Object.entries(userData).filter(([key, val]) => {
    const [type] = key.split(":");
    const photos = getEntryPhotos(val);
    if (!photos.length) return false;
    if (galleryFilter === "all") return true;
    return type === galleryFilter;
  });

  if (!entries.length) {
    galleryContent.innerHTML = `<div class="gallery-empty">Aucune photo enregistrée pour le moment. Marquez un pays ou une ville comme Visité sur la carte pour importer vos souvenirs.</div>`;
    return;
  }

  entries.forEach(([key, val]) => {
    const [type, name] = key.split(":");
    const photos = getEntryPhotos(val);
    const group = document.createElement("div");
    group.className = "gallery-group";

    const header = document.createElement("div");
    header.className = "gallery-group-header";

    const title = document.createElement("h3");
    title.className = "gallery-group-title";
    title.textContent = name;

    const meta = document.createElement("span");
    meta.className = "gallery-group-meta";
    const typeLabel = type === "country" ? "Pays" : "Ville";
    const dateLabel = val.visitDate ? formatDateFr(val.visitDate) : "";
    meta.textContent = dateLabel ? `${typeLabel} · ${dateLabel}` : typeLabel;

    header.appendChild(title);
    header.appendChild(meta);

    const grid = document.createElement("div");
    grid.className = "gallery-grid";

    photos.forEach((photo, index) => {
      const thumb = document.createElement("div");
      thumb.className = "gallery-thumb";

      const img = document.createElement("img");
      img.src = photo.src;
      img.alt = name;
      img.addEventListener("click", () => {
        openLightbox(photo.src, `${name} (${typeLabel}) — ${formatDateFr(photo.date || val.visitDate)}`, key, index);
      });

      const del = document.createElement("button");
      del.className = "photo-delete";
      del.setAttribute("aria-label", "Supprimer cette photo");
      del.textContent = "×";
      del.addEventListener("click", (e) => {
        e.stopPropagation();
        if (confirm("Supprimer cette photo ?")) {
          deletePhotoAt(key, index);
        }
      });

      thumb.appendChild(img);
      thumb.appendChild(del);

      if (photo.date) {
        const badge = document.createElement("span");
        badge.className = "photo-date-badge";
        badge.textContent = formatDateFr(photo.date);
        thumb.appendChild(badge);
      }
      grid.appendChild(thumb);
    });

    group.appendChild(header);
    group.appendChild(grid);
    galleryContent.appendChild(group);
  });
}

// =========================================================================
// SERVICE WORKER & DÉMARRAGE
// =========================================================================
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./service-worker.js").catch(() => {});
  });
}

applyTheme(currentTheme);

(async () => {
  const { data } = await supabaseClient.auth.getSession();
  if (data.session?.user) {
    await onUserAuthenticated(data.session.user);
  } else {
    showScreen(authScreen);
  }
})();