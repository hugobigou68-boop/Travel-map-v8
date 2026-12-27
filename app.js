// =========================================================================
// CONFIGURATION SUPABASE (SANS CLÉ D'API CARTE)
// =========================================================================
const SUPABASE_URL = "https://dpvuhgxjoadqemefpaox.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_XW5b5ENvmixCJ1nWBHXELQ_BAKeN5qA";
const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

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
  if (countriesLayer) countriesLayer.setStyle(getCountryStyle);
  renderCountryLabels();
  renderSearchedCities();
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
      renderCountryLabels();
      renderSearchedCities();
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
  if (countriesLayer) countriesLayer.setStyle(getCountryStyle);
  renderSearchedCities();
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
// RGPD : COOKIES, EXPORT & SUPPRESSION DE COMPTE À 100%
// =========================================================================
const cookieBanner = document.getElementById("cookie-banner");
const cookieStatusLabel = document.getElementById("cookie-status-label");
const deleteAccountFeedback = document.getElementById("delete-account-feedback");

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
  const confirmed = confirm("Voulez-vous vraiment supprimer définitivement votre compte authentifié ainsi que tous vos voyages, dates et photos ?");
  if (!confirmed) return;

  deleteAccountFeedback.classList.remove("hidden");
  deleteAccountFeedback.style.color = "var(--text-muted)";
  deleteAccountFeedback.textContent = "Suppression du compte et des données en cours...";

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
  renderSearchedCities();
  renderGlobalGallery();

  deleteAccountFeedback.classList.add("hidden");
  alert(
    authUserDeleted
      ? "Votre compte et toutes vos données ont été supprimés définitivement."
      : "Vos données de voyage ont été effacées et vous êtes déconnecté. Pour supprimer l'entrée auth.users si la fonction SQL/Edge n'est pas encore créée, exécutez la fonction delete_user_account dans Supabase."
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
// CARTE PROPRE (SANS CLÉ API) : FRONTIÈRES NOIRES, PAYS BEIGE, OCÉAN GRIS CLAIR, ÎLES & NOMS EN NOIR
// =========================================================================
let map = null;
let countriesLayer = null;
let countryLabelsGroup = null;
let searchedCitiesGroup = null;

function getPalette() {
  const styles = getComputedStyle(document.documentElement);
  return {
    lived: styles.getPropertyValue("--status-lived").trim() || "#5B8FB9",
    visited: styles.getPropertyValue("--status-visited").trim() || "#2E8B57",
    wishlist: styles.getPropertyValue("--status-wishlist").trim() || "#EAB308",
    land: styles.getPropertyValue("--map-land").trim() || "#EFEAD8",
    stroke: styles.getPropertyValue("--map-border").trim() || "#141715"
  };
}

function getCountryStyle(feature) {
  const p = getPalette();
  const name = feature.properties.name || feature.properties.ADMIN || "Inconnu";
  const entry = userData[`country:${name}`];
  const status = entry ? entry.status : "none";

  let fillColor = p.land;
  if (status === "lived") fillColor = p.lived;
  else if (status === "visited") fillColor = p.visited;
  else if (status === "wishlist") fillColor = p.wishlist;

  return {
    fillColor,
    weight: 1.15,
    opacity: 1,
    color: p.stroke,
    fillOpacity: 0.96
  };
}

const MAJOR_ISLANDS_GEOJSON = {
  type: "FeatureCollection",
  features: [
    {
      type: "Feature",
      properties: { name: "Islande" },
      geometry: {
        type: "Polygon",
        coordinates: [[
          [-24.5, 63.4], [-22.6, 65.8], [-18.5, 66.5], [-14.3, 65.4],
          [-13.6, 64.2], [-18.0, 63.4], [-24.5, 63.4]
        ]]
      }
    },
    {
      type: "Feature",
      properties: { name: "Groenland" },
      geometry: {
        type: "Polygon",
        coordinates: [[
          [-51.8, 60.1], [-56.0, 68.0], [-68.0, 76.5], [-42.0, 82.8],
          [-20.0, 81.2], [-22.0, 70.0], [-42.5, 60.5], [-51.8, 60.1]
        ]]
      }
    },
    {
      type: "Feature",
      properties: { name: "Madagascar" },
      geometry: {
        type: "Polygon",
        coordinates: [[
          [49.2, -12.1], [50.4, -15.4], [48.2, -21.8], [46.3, -25.2],
          [44.1, -24.8], [43.5, -19.5], [46.2, -15.6], [49.2, -12.1]
        ]]
      }
    },
    {
      type: "Feature",
      properties: { name: "Taïwan" },
      geometry: {
        type: "Polygon",
        coordinates: [[
          [120.1, 22.0], [120.2, 25.2], [122.0, 25.0], [121.5, 22.0], [120.1, 22.0]
        ]]
      }
    },
    {
      type: "Feature",
      properties: { name: "Hokkaido" },
      geometry: {
        type: "Polygon",
        coordinates: [[
          [139.8, 41.5], [140.2, 45.4], [145.6, 44.2], [145.0, 42.8], [139.8, 41.5]
        ]]
      }
    },
    {
      type: "Feature",
      properties: { name: "Corse" },
      geometry: {
        type: "Polygon",
        coordinates: [[
          [8.55, 41.4], [8.75, 42.95], [9.55, 43.0], [9.45, 41.4], [8.55, 41.4]
        ]]
      }
    },
    {
      type: "Feature",
      properties: { name: "Sardaigne" },
      geometry: {
        type: "Polygon",
        coordinates: [[
          [8.15, 39.0], [8.25, 41.25], [9.75, 41.15], [9.65, 38.95], [8.15, 39.0]
        ]]
      }
    },
    {
      type: "Feature",
      properties: { name: "Sicile" },
      geometry: {
        type: "Polygon",
        coordinates: [[
          [12.45, 37.8], [13.4, 38.2], [15.6, 38.2], [15.1, 36.7], [12.6, 37.5], [12.45, 37.8]
        ]]
      }
    },
    {
      type: "Feature",
      properties: { name: "Crète" },
      geometry: {
        type: "Polygon",
        coordinates: [[
          [23.5, 35.4], [25.0, 35.5], [26.3, 35.1], [24.8, 34.9], [23.5, 35.4]
        ]]
      }
    },
    {
      type: "Feature",
      properties: { name: "Hawaï" },
      geometry: {
        type: "Polygon",
        coordinates: [[
          [-160.2, 22.1], [-156.0, 20.9], [-154.8, 19.5], [-156.0, 18.9], [-159.8, 21.8], [-160.2, 22.1]
        ]]
      }
    },
    {
      type: "Feature",
      properties: { name: "Nouvelle-Calédonie" },
      geometry: {
        type: "Polygon",
        coordinates: [[
          [163.6, -20.1], [165.4, -20.8], [167.1, -22.3], [166.2, -22.5], [163.6, -20.1]
        ]]
      }
    },
    {
      type: "Feature",
      properties: { name: "Terre-Neuve" },
      geometry: {
        type: "Polygon",
        coordinates: [[
          [-59.4, 47.6], [-57.8, 51.5], [-55.4, 51.3], [-52.6, 47.5], [-55.5, 46.8], [-59.4, 47.6]
        ]]
      }
    },
    {
      type: "Feature",
      properties: { name: "Sumatra" },
      geometry: {
        type: "Polygon",
        coordinates: [[
          [95.2, 5.6], [98.5, 3.8], [104.8, -2.5], [106.0, -5.8], [101.0, -3.2], [95.2, 5.6]
        ]]
      }
    },
    {
      type: "Feature",
      properties: { name: "Java" },
      geometry: {
        type: "Polygon",
        coordinates: [[
          [105.2, -6.5], [111.5, -6.8], [114.4, -8.6], [106.5, -7.7], [105.2, -6.5]
        ]]
      }
    },
    {
      type: "Feature",
      properties: { name: "Bornéo" },
      geometry: {
        type: "Polygon",
        coordinates: [[
          [109.0, 1.8], [114.5, 5.5], [118.8, 4.5], [117.5, -3.8], [111.0, -3.2], [109.0, 1.8]
        ]]
      }
    }
  ]
};

let allGeoFeatures = [];

function getFeatureCenter(feature) {
  try {
    const layer = L.geoJSON(feature);
    const bounds = layer.getBounds();
    if (bounds.isValid()) return bounds.getCenter();
  } catch (_) {}
  return null;
}

function renderCountryLabels() {
  if (!map || !countryLabelsGroup) return;
  countryLabelsGroup.clearLayers();
  const zoom = map.getZoom();

  allGeoFeatures.forEach((feature) => {
    const name = feature.properties?.name || feature.properties?.ADMIN;
    if (!name) return;
    const isIsland = MAJOR_ISLANDS_GEOJSON.features.some((f) => f.properties.name === name);
    if (isIsland && zoom < 3) return;

    const center = getFeatureCenter(feature);
    if (!center) return;

    const icon = L.divIcon({
      className: "country-center-label",
      html: `<span>${name}</span>`,
      iconSize: [null, null],
      iconAnchor: [0, 0]
    });

    L.marker(center, { icon, interactive: false }).addTo(countryLabelsGroup);
  });
}

function initMap() {
  map = L.map("map", {
    center: [24, 10],
    zoom: 2,
    minZoom: 2,
    maxZoom: 15,
    worldCopyJump: true
  });

  countryLabelsGroup = L.layerGroup().addTo(map);
  searchedCitiesGroup = L.layerGroup().addTo(map);

  fetch("https://raw.githubusercontent.com/johan/world.geo.json/master/countries.geo.json")
    .then((res) => res.json())
    .then((data) => {
      const merged = {
        type: "FeatureCollection",
        features: [...(data.features || []), ...MAJOR_ISLANDS_GEOJSON.features]
      };
      allGeoFeatures = merged.features;

      countriesLayer = L.geoJSON(merged, {
        style: getCountryStyle,
        onEachFeature: (feature, layer) => {
          const name = feature.properties.name || feature.properties.ADMIN || "Inconnu";
          layer.on("click", () => openModal("country", name));
          layer.on("mouseover", () => layer.setStyle({ weight: 2 }));
          layer.on("mouseout", () => countriesLayer.resetStyle(layer));
        }
      }).addTo(map);

      renderCountryLabels();
    })
    .catch(() => {
      allGeoFeatures = MAJOR_ISLANDS_GEOJSON.features;
      countriesLayer = L.geoJSON(MAJOR_ISLANDS_GEOJSON, {
        style: getCountryStyle,
        onEachFeature: (feature, layer) => {
          const name = feature.properties.name || "Île";
          layer.on("click", () => openModal("country", name));
        }
      }).addTo(map);
      renderCountryLabels();
    });

  map.on("zoomend", () => {
    renderCountryLabels();
    renderSearchedCities();
  });
}

function renderSearchedCities() {
  if (!map || !searchedCitiesGroup) return;
  const p = getPalette();
  searchedCitiesGroup.clearLayers();

  customCities.forEach((city) => {
    const entry = userData[`city:${city.name}`];
    const status = entry ? entry.status : "none";
    const dotColor = status === "none" ? "#141715" : p[status];

    const icon = L.divIcon({
      className: "",
      html: `<div class="searched-city-marker"><span class="city-dot" style="background:${dotColor}"></span><span>${city.name}</span></div>`,
      iconSize: [null, null],
      iconAnchor: [10, 10]
    });

    const marker = L.marker([city.lat, city.lng], { icon });
    marker.on("click", (e) => {
      L.DomEvent.stopPropagation(e);
      openModal("city", city.name);
    });
    marker.addTo(searchedCitiesGroup);
  });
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

  const matchedCountryFeature = allGeoFeatures.find((f) => {
    const n = (f.properties?.name || f.properties?.ADMIN || "").toLowerCase();
    return n === query.toLowerCase() || n.includes(query.toLowerCase());
  });

  fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=5&accept-language=fr`)
    .then((res) => res.json())
    .then((data) => {
      searchResults.innerHTML = "";
      const items = [];

      if (matchedCountryFeature) {
        const cName = matchedCountryFeature.properties.name || matchedCountryFeature.properties.ADMIN;
        const center = getFeatureCenter(matchedCountryFeature);
        items.push({
          type: "country",
          name: cName,
          label: `${cName} (Pays / Territoire)`,
          lat: center ? center.lat : 20,
          lng: center ? center.lng : 0
        });
      }

      if (Array.isArray(data)) {
        data.forEach((d) => {
          const shortName = d.display_name.split(",")[0];
          items.push({
            type: "city",
            name: shortName,
            label: d.display_name,
            lat: parseFloat(d.lat),
            lng: parseFloat(d.lon)
          });
        });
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
          if (item.type === "country") {
            map.setView([item.lat, item.lng], 4);
            openModal("country", item.name);
          } else {
            addOrFocusSearchedCity(item.name, item.lat, item.lng);
          }
        });
        searchResults.appendChild(div);
      });
    })
    .catch(() => {
      searchResults.innerHTML = `<div class="search-result-item">Erreur de recherche. Vérifiez votre connexion.</div>`;
    });
}

function addOrFocusSearchedCity(name, lat, lng) {
  const exists = customCities.some((c) => c.name.toLowerCase() === name.toLowerCase());
  if (!exists) {
    customCities.push({ name, lat, lng });
    saveData();
  }
  map.setView([lat, lng], Math.max(map.getZoom(), 6));
  renderSearchedCities();
  openModal("city", name);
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
    if (countriesLayer) countriesLayer.setStyle(getCountryStyle);
    renderSearchedCities();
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