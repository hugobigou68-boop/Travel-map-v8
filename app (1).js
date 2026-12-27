// =========================================================================
// CONFIGURATION API MAPTILER (OPTIONNEL) & SUPABASE
// =========================================================================
const MAPTILER_KEY = "hoN8RFECWSzhsOLjR94K";
const SUPABASE_URL = "https://dpvuhgxjoadqemefpaox.supabase.co/rest/v1/";
const SUPABASE_ANON_KEY = "sb_publishable_XW5b5ENvmixCJ1nWBHXELQ_BAKeN5qA";
const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// =========================================================================
// THÈME (CLAIR / SOMBRE) + AMPOULE
// =========================================================================
const htmlEl = document.documentElement;
const metaThemeColor = document.getElementById("meta-theme-color");
const lampToggle = document.getElementById("lamp-toggle");
const btnThemeMini = document.getElementById("btn-theme-mini");

let currentTheme = localStorage.getItem("atlasTheme") || "light";

function applyTheme(theme) {
  currentTheme = theme;
  htmlEl.setAttribute("data-theme", theme);
  localStorage.setItem("atlasTheme", theme);
  metaThemeColor.setAttribute("content", theme === "light" ? "#f5f3ef" : "#181a1b");
  if (btnThemeMini) {
    btnThemeMini.textContent = theme === "light" ? "Sombre" : "Clair";
  }
  updateMapTiles();
  if (countriesLayer) countriesLayer.setStyle(getCountryStyle);
}

function toggleThemeWithLamp() {
  if (lampToggle) {
    lampToggle.classList.remove("pulling");
    void lampToggle.offsetWidth;
    lampToggle.classList.add("pulling");
  }
  setTimeout(() => {
    applyTheme(currentTheme === "light" ? "dark" : "light");
  }, 150);
}

if (lampToggle) lampToggle.addEventListener("click", toggleThemeWithLamp);
if (btnThemeMini) {
  btnThemeMini.addEventListener("click", () => {
    applyTheme(currentTheme === "light" ? "dark" : "light");
  });
}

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
    else setTimeout(() => map.invalidateSize(), 100);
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
document.getElementById("btn-map-gallery").addEventListener("click", () => showScreen(galleryScreen));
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

let authMode = "login"; // "login" ou "signup"
let currentUser = null;

function setAuthFeedback(msg, isError = false) {
  authFeedback.textContent = msg;
  authFeedback.style.color = isError ? "var(--danger)" : "var(--color-visited)";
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
  if (countriesLayer) countriesLayer.setStyle(getCountryStyle);
  renderCities();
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
// RGPD : COOKIES, EXPORT & SUPPRESSION TOTALE
// =========================================================================
const cookieBanner = document.getElementById("cookie-banner");
const cookieStatusLabel = document.getElementById("cookie-status-label");

function setCookieConsent(value) {
  localStorage.setItem("atlasCookieConsent", value);
  cookieBanner.classList.add("hidden");
  updateCookieStatusUI();
}

function updateCookieStatusUI() {
  const consent = localStorage.getItem("atlasCookieConsent");
  if (consent === "accepted") {
    cookieStatusLabel.textContent = "Accepté";
  } else if (consent === "refused") {
    cookieStatusLabel.textContent = "Refusé";
  } else {
    cookieStatusLabel.textContent = "Non défini";
  }
}

if (!localStorage.getItem("atlasCookieConsent")) {
  cookieBanner.classList.remove("hidden");
}

document.getElementById("banner-accept").addEventListener("click", () => setCookieConsent("accepted"));
document.getElementById("banner-refuse").addEventListener("click", () => setCookieConsent("refused"));
document.getElementById("btn-accept-cookies").addEventListener("click", () => setCookieConsent("accepted"));
document.getElementById("btn-refuse-cookies").addEventListener("click", () => setCookieConsent("refused"));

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
  const confirmed = confirm("Voulez-vous vraiment supprimer votre compte, tous vos pays, villes et photos ? Cette action est irréversible.");
  if (!confirmed) return;
  if (currentUser) {
    await supabaseClient.from("travels").delete().eq("user_id", currentUser.id);
    await supabaseClient.auth.signOut();
  }
  localStorage.removeItem("travelMapData");
  localStorage.removeItem("travelMapCustomCities");
  localStorage.removeItem("atlasAccount");
  userData = {};
  customCities = [];
  userAccount = { name: "", email: "" };
  currentUser = null;
  if (countriesLayer) countriesLayer.setStyle(getCountryStyle);
  renderCities();
  renderGlobalGallery();
  alert("Toutes vos données de voyage ont été supprimées.");
  showScreen(authScreen);
});

// =========================================================================
// OUTILS PHOTOS & COMPRESSION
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

// =========================================================================
// CARTE & COULEURS PASTEL
// =========================================================================
let map = null;
let tileLayer = null;
let countriesLayer = null;
let cityMarkersGroup = null;

function getPalette() {
  if (currentTheme === "dark") {
    return { lived: "#6d96b8", visited: "#74a688", wishlist: "#d9a76c", none: "#2f3336", stroke: "#202325" };
  }
  return { lived: "#7ea8c8", visited: "#88b89a", wishlist: "#e6b87d", none: "#d8d4cb", stroke: "#fbfaf8" };
}

function getTileUrl() {
  const useMapTiler = MAPTILER_KEY && MAPTILER_KEY !== "TA_CLE_MAPTILER_ICI";
  if (useMapTiler) {
    return currentTheme === "light"
      ? `https://api.maptiler.com/maps/dataviz-light/{z}/{x}/{y}.png?key=${MAPTILER_KEY}`
      : `https://api.maptiler.com/maps/dataviz-dark/{z}/{x}/{y}.png?key=${MAPTILER_KEY}`;
  }
  return currentTheme === "light"
    ? "https://{s}.basemaps.cartocdn.com/light_nolabels/{z}/{x}/{y}{r}.png"
    : "https://{s}.basemaps.cartocdn.com/dark_nolabels/{z}/{x}/{y}{r}.png";
}

function updateMapTiles() {
  if (!map) return;
  if (tileLayer) map.removeLayer(tileLayer);
  tileLayer = L.tileLayer(getTileUrl(), { attribution: "&copy; OpenStreetMap &copy; CARTO", maxZoom: 19 }).addTo(map);
}

function getCountryStyle(feature) {
  const p = getPalette();
  const name = feature.properties.name || feature.properties.ADMIN || "Inconnu";
  const entry = userData[`country:${name}`];
  const status = entry ? entry.status : "none";
  return {
    fillColor: p[status] || p.none,
    weight: 1,
    opacity: 1,
    color: p.stroke,
    fillOpacity: status === "none" ? 0.5 : 0.85
  };
}

function initMap() {
  map = L.map("map", { center: [28, 8], zoom: 2, minZoom: 2, maxZoom: 16, worldCopyJump: true });
  updateMapTiles();
  cityMarkersGroup = L.layerGroup().addTo(map);

  fetch("https://raw.githubusercontent.com/johan/world.geo.json/master/countries.geo.json")
    .then((res) => res.json())
    .then((data) => {
      countriesLayer = L.geoJSON(data, {
        style: getCountryStyle,
        onEachFeature: (feature, layer) => {
          const name = feature.properties.name || "Inconnu";
          layer.on("click", () => openModal("country", name));
          layer.on("mouseover", () => layer.setStyle({ weight: 1.8 }));
          layer.on("mouseout", () => countriesLayer.resetStyle(layer));
        }
      }).addTo(map);
    })
    .catch(() => console.warn("Impossible de charger le GeoJSON des pays."));

  map.on("zoomend", renderCities);
  renderCities();
}

const BASE_CITIES = [
  { name: "Paris", lat: 48.8566, lng: 2.3522, minZoom: 2 },
  { name: "New York", lat: 40.7128, lng: -74.006, minZoom: 2 },
  { name: "Tokyo", lat: 35.6762, lng: 139.6503, minZoom: 2 },
  { name: "Londres", lat: 51.5074, lng: -0.1278, minZoom: 2 },
  { name: "Pékin", lat: 39.9042, lng: 116.4074, minZoom: 2 },
  { name: "Le Caire", lat: 30.0444, lng: 31.2357, minZoom: 2 },
  { name: "São Paulo", lat: -23.5505, lng: -46.6333, minZoom: 2 },
  { name: "Sydney", lat: -33.8688, lng: 151.2093, minZoom: 2 },
  { name: "Mexico", lat: 19.4326, lng: -99.1332, minZoom: 2 },
  { name: "Mumbai", lat: 19.076, lng: 72.8777, minZoom: 2 },
  { name: "Madrid", lat: 40.4168, lng: -3.7038, minZoom: 4 },
  { name: "Rome", lat: 41.9028, lng: 12.4964, minZoom: 4 },
  { name: "Berlin", lat: 52.52, lng: 13.405, minZoom: 4 },
  { name: "Lisbonne", lat: 38.7223, lng: -9.1393, minZoom: 4 },
  { name: "Amsterdam", lat: 52.3676, lng: 4.9041, minZoom: 4 },
  { name: "Bruxelles", lat: 50.8503, lng: 4.3517, minZoom: 4 },
  { name: "Athènes", lat: 37.9838, lng: 23.7275, minZoom: 4 },
  { name: "Istanbul", lat: 41.0082, lng: 28.9784, minZoom: 4 },
  { name: "Dubaï", lat: 25.2048, lng: 55.2708, minZoom: 4 },
  { name: "Bangkok", lat: 13.7563, lng: 100.5018, minZoom: 4 },
  { name: "Séoul", lat: 37.5665, lng: 126.978, minZoom: 4 },
  { name: "Singapour", lat: 1.3521, lng: 103.8198, minZoom: 4 },
  { name: "Los Angeles", lat: 34.0522, lng: -118.2437, minZoom: 4 },
  { name: "Montréal", lat: 45.5017, lng: -73.5673, minZoom: 4 },
  { name: "Buenos Aires", lat: -34.6037, lng: -58.3816, minZoom: 4 },
  { name: "Rio de Janeiro", lat: -22.9068, lng: -43.1729, minZoom: 4 },
  { name: "Marrakech", lat: 31.6295, lng: -7.9811, minZoom: 4 },
  { name: "Le Cap", lat: -33.9249, lng: 18.4241, minZoom: 4 },
  { name: "Toulouse", lat: 43.6047, lng: 1.4442, minZoom: 5 },
  { name: "Lyon", lat: 45.764, lng: 4.8357, minZoom: 5 },
  { name: "Marseille", lat: 43.2965, lng: 5.3698, minZoom: 5 },
  { name: "Bordeaux", lat: 44.8378, lng: -0.5792, minZoom: 6 },
  { name: "Nice", lat: 43.7102, lng: 7.262, minZoom: 6 },
  { name: "Nantes", lat: 47.2184, lng: -1.5536, minZoom: 6 },
  { name: "Strasbourg", lat: 48.5734, lng: 7.7521, minZoom: 6 },
  { name: "Lille", lat: 50.6292, lng: 3.0573, minZoom: 6 },
  { name: "Barcelone", lat: 41.3874, lng: 2.1686, minZoom: 5 },
  { name: "Milan", lat: 45.4642, lng: 9.19, minZoom: 5 },
  { name: "Venise", lat: 45.4408, lng: 12.3155, minZoom: 6 },
  { name: "Florence", lat: 43.7696, lng: 11.2558, minZoom: 6 },
  { name: "Porto", lat: 41.1579, lng: -8.6291, minZoom: 6 },
  { name: "Munich", lat: 48.1351, lng: 11.582, minZoom: 5 },
  { name: "Prague", lat: 50.0755, lng: 14.4378, minZoom: 5 },
  { name: "Vienne", lat: 48.2082, lng: 16.3738, minZoom: 5 },
  { name: "Genève", lat: 46.2044, lng: 6.1432, minZoom: 6 }
];

function renderCities() {
  if (!map || !cityMarkersGroup) return;
  const p = getPalette();
  const currentZoom = map.getZoom();
  cityMarkersGroup.clearLayers();

  [...BASE_CITIES, ...customCities].forEach((city) => {
    if (currentZoom >= city.minZoom) {
      const entry = userData[`city:${city.name}`];
      const status = entry ? entry.status : "none";
      const dotColor = status === "none" ? "#9aa0a6" : p[status];

      const icon = L.divIcon({
        className: "",
        html: `<div class="city-marker"><span class="city-dot" style="background:${dotColor}"></span><span>${city.name}</span></div>`,
        iconSize: [null, null],
        iconAnchor: [10, 10]
      });

      const marker = L.marker([city.lat, city.lng], { icon });
      marker.on("click", (e) => {
        L.DomEvent.stopPropagation(e);
        openModal("city", city.name);
      });
      marker.addTo(cityMarkersGroup);
    }
  });
}

// =========================================================================
// RECHERCHE DE VILLES
// =========================================================================
const searchInput = document.getElementById("city-search-input");
const searchBtn = document.getElementById("city-search-btn");
const searchResults = document.getElementById("search-results");

function performSearch() {
  const query = searchInput.value.trim();
  if (!query) return;

  searchResults.innerHTML = `<div class="search-result-item">Recherche en cours...</div>`;
  searchResults.classList.remove("hidden");

  const useMapTiler = MAPTILER_KEY && MAPTILER_KEY !== "TA_CLE_MAPTILER_ICI";
  const url = useMapTiler
    ? `https://api.maptiler.com/geocoding/${encodeURIComponent(query)}.json?key=${MAPTILER_KEY}&types=municipality,place&limit=5&language=fr`
    : `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=5&accept-language=fr`;

  fetch(url)
    .then((res) => res.json())
    .then((data) => {
      searchResults.innerHTML = "";
      let items = [];
      if (useMapTiler && data.features) {
        items = data.features.map((f) => ({
          name: f.text || f.place_name.split(",")[0],
          label: f.place_name,
          lat: f.center[1],
          lng: f.center[0]
        }));
      } else if (Array.isArray(data)) {
        items = data.map((d) => ({
          name: d.display_name.split(",")[0],
          label: d.display_name,
          lat: parseFloat(d.lat),
          lng: parseFloat(d.lon)
        }));
      }

      if (!items.length) {
        searchResults.innerHTML = `<div class="search-result-item">Aucun résultat trouvé.</div>`;
        return;
      }

      items.forEach((item) => {
        const div = document.createElement("div");
        div.className = "search-result-item";
        div.textContent = item.label;
        div.addEventListener("click", () => {
          searchResults.classList.add("hidden");
          searchInput.value = "";
          addOrFocusCity(item.name, item.lat, item.lng);
        });
        searchResults.appendChild(div);
      });
    })
    .catch(() => {
      searchResults.innerHTML = `<div class="search-result-item">Erreur de recherche. Vérifiez votre connexion.</div>`;
    });
}

function addOrFocusCity(name, lat, lng) {
  const existsInBase = BASE_CITIES.some((c) => c.name.toLowerCase() === name.toLowerCase());
  const existsInCustom = customCities.some((c) => c.name.toLowerCase() === name.toLowerCase());
  if (!existsInBase && !existsInCustom) {
    customCities.push({ name, lat, lng, minZoom: 4 });
    saveData();
  }
  map.setView([lat, lng], Math.max(map.getZoom(), 6));
  renderCities();
  openModal("city", name);
}

searchBtn.addEventListener("click", performSearch);
searchInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") performSearch();
});

// =========================================================================
// MODALE PAYS / VILLE + DATE & PHOTOS
// =========================================================================
const modal = document.getElementById("info-modal");
const modalType = document.getElementById("modal-type");
const modalTitle = document.getElementById("modal-title");
const closeModalBtn = document.getElementById("close-modal");
const statusBtns = document.querySelectorAll(".status-btn");
const photosSection = document.getElementById("photos-section");
const visitDateInput = document.getElementById("visit-date-input");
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
    visitDateInput.value = entry.visitDate || "";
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
    if (countriesLayer) countriesLayer.setStyle(getCountryStyle);
    renderCities();
  });
});

visitDateInput.addEventListener("change", () => {
  if (!activeKey) return;
  if (!userData[activeKey]) {
    userData[activeKey] = { status: "visited", photos: [], visitDate: "" };
  }
  userData[activeKey].visitDate = visitDateInput.value;
  saveData();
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
  const chosenDate = visitDateInput.value || userData[activeKey].visitDate || "";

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
// GALERIE GLOBALE (AVEC SUPPRESSION INDIVIDUELLE)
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
