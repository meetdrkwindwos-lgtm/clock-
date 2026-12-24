const previewApps = [
  { name: "TV Plus", icon: "TV+", active: true, categoryId: "entertainment" }
];

const categories = [
  { id: "movies", label: "Movies" },
  { id: "kids", label: "Kids" },
  { id: "entertainment", label: "Entertainment" },
  { id: "drama", label: "Drama" }
];
const DEVICE_NAME = "Samsung TV";
const DEVICE_MODEL = "Samsung TV 8A OLED";
// Map Android package names to a folder category when you want to organize installed apps.
const wallpaperItems = [
  { id: "forest-mist", category: "nature", title: "Forest Mist", art: "radial-gradient(ellipse at 68% 32%, rgba(176,208,161,.72), transparent 25%), linear-gradient(150deg, #123f3d 5%, #315c50 48%, #101e2b 100%)" },
  { id: "alpine-dawn", category: "nature", title: "Alpine Dawn", art: "radial-gradient(ellipse at 70% 28%, #f5c27e 0 7%, transparent 8%), linear-gradient(150deg, transparent 46%, #536f70 47% 58%, transparent 59%), linear-gradient(160deg, #ae8c83, #415d70 60%, #192e43)" },
  { id: "coastal-blue", category: "nature", title: "Coastal Blue", art: "radial-gradient(ellipse at 72% 34%, rgba(245,221,167,.8), transparent 20%), linear-gradient(165deg, #397b91 0 43%, #d2b88b 44% 53%, #247184 54% 68%, #144c64 69%)" },
  { id: "night-market", category: "cities", title: "Night Market", art: "radial-gradient(ellipse at 26% 32%, #ffb659 0 3%, transparent 4%), radial-gradient(ellipse at 70% 26%, #ff6795 0 4%, transparent 5%), linear-gradient(160deg, #27274b, #5c3761 55%, #17273a)" },
  { id: "city-lights", category: "cities", title: "City Lights", art: "radial-gradient(ellipse at 67% 27%, #ffda8b 0 5%, transparent 6%), linear-gradient(90deg, transparent 20%, #26384b 20% 28%, transparent 28% 42%, #34495a 42% 52%, transparent 52% 62%, #26384b 62% 72%, transparent 72%), linear-gradient(180deg, #617b91, #1d2b3c 72%)" },
  { id: "old-town", category: "cities", title: "Old Town", art: "radial-gradient(ellipse at 75% 30%, #f4c985 0 6%, transparent 7%), linear-gradient(165deg, #657a82 0 38%, #bd9271 39% 57%, #453d46 58% 100%)" },
  { id: "citrus-grove", category: "food", title: "Citrus Grove", art: "radial-gradient(circle at 30% 38%, #f8d457 0 13%, transparent 14%), radial-gradient(circle at 70% 65%, #ee9d3e 0 16%, transparent 17%), linear-gradient(145deg, #527a47, #b6a849 55%, #db8d43)" },
  { id: "berry-sorbet", category: "food", title: "Berry Sorbet", art: "radial-gradient(circle at 30% 38%, #e8789d 0 15%, transparent 16%), radial-gradient(circle at 72% 63%, #a83e74 0 18%, transparent 19%), linear-gradient(145deg, #f0bfac, #ba6685 58%, #563b66)" },
  { id: "coffee-hour", category: "food", title: "Coffee Hour", art: "radial-gradient(ellipse at 68% 42%, #d1a26d 0 18%, transparent 19%), radial-gradient(ellipse at 68% 42%, #463025 0 11%, transparent 12%), linear-gradient(145deg, #e0c6a5, #9a6f57 58%, #40302b)" }
];
const appFolderAssignments = {};
const navigationGroups = ["utilities", "launcher", "sources", "categories", "folders", "folder-apps"];
const themeSchemes = Array.from({ length: 120 }, (_, index) => {
  const hue = Math.round(index * 3);
  const lightness = 54 + (index % 5) * 4;
  return {
    id: `spectrum-${String(index + 1).padStart(3, "0")}`,
    name: `Spectrum ${String(index + 1).padStart(3, "0")}`,
    accent: `hsl(${hue}, 78%, ${lightness}%)`,
    utility: `hsl(${hue}, 36%, ${19 + (index % 4) * 2}%)`,
    launcher: `hsl(${hue}, 42%, ${24 + (index % 4) * 2}%)`,
    background: `hsl(${hue}, 24%, ${8 + (index % 3)}%)`,
    surface: `hsl(${hue}, 25%, ${14 + (index % 4) * 2}%)`
  };
});
let deviceInfo = {
  manufacturer: "Web preview",
  model: "Browser",
  software: "Preview mode",
  deviceName: "",
  ipAddress: "",
  macAddress: "",
  totalRamMb: 0,
  availableRamMb: 0,
  totalStorageBytes: 0,
  availableStorageBytes: 0
};
let modalReturnFocus = null;
let notificationReturnFocus = null;
let settingsPageReturnFocus = null;
let installedApps = [];
let selectedCategory = "movies";
let isPoweredOn = true;
let powerAudioContext = null;
let powerReturnFocus = null;

function showMessage(message) {
  const toast = document.querySelector("#toast");
  toast.textContent = message;
  toast.classList.add("is-visible");
}

window.showMessage = showMessage;

function getInstalledApps() {
  if (window.AndroidTV && typeof window.AndroidTV.getInstalledApps === "function") {
    return JSON.parse(window.AndroidTV.getInstalledApps());
  }
  return previewApps;
}

function getDeviceInfo() {
  if (window.AndroidTV && typeof window.AndroidTV.getDeviceInfo === "function") {
    return JSON.parse(window.AndroidTV.getDeviceInfo());
  }
  return deviceInfo;
}

function initializeSettings() {
  const shell = document.querySelector(".launcher-screen");
  const themeControl = document.querySelector("#boot-theme");
  const ipControl = document.querySelector("#device-ip");
  const nameControl = document.querySelector("#device-name");
  const storedTheme = localStorage.getItem("launcher.bootTheme") || "midnight";

  deviceInfo = getDeviceInfo();
  shell.dataset.theme = storedTheme;
  const brightness = Math.max(25, Math.min(100, Number(localStorage.getItem("launcher.brightness") || 100)));
  shell.style.filter = `brightness(${brightness}%)`;
  themeControl.value = storedTheme;
  ipControl.value = localStorage.getItem("launcher.ipAddress") || deviceInfo.ipAddress || "";
  nameControl.value = DEVICE_NAME;

  updateDeviceSettingsUI();
}

function formatStorage(bytes) {
  const size = Number(bytes);
  if (!Number.isFinite(size) || size <= 0) return "Not reported";
  const units = ["B", "KB", "MB", "GB", "TB"];
  let value = size;
  let unitIndex = 0;
  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }
  return `${value.toFixed(unitIndex === 0 ? 0 : 1)} ${units[unitIndex]}`;
}

function updateDeviceSettingsUI() {
  deviceInfo = getDeviceInfo();
  const totalRam = Number(deviceInfo.totalRamMb);
  const availableRam = Number(deviceInfo.availableRamMb);
  document.querySelector("#info-manufacturer").textContent = deviceInfo.manufacturer || "Not reported";
  document.querySelector("#info-model").textContent = DEVICE_MODEL;
  document.querySelector("#info-software").textContent = deviceInfo.software || "Not reported";
  document.querySelector("#info-device-name").textContent = DEVICE_NAME;
  document.querySelector("#info-ip-address").textContent = deviceInfo.ipAddress || "Not available";
  document.querySelector("#info-mac-address").textContent = deviceInfo.macAddress || "Unavailable or restricted";
  document.querySelector("#info-memory").textContent = totalRam > 0
    ? `${totalRam} MB total / ${availableRam} MB available`
    : "Not reported";
  const totalStorage = Number(deviceInfo.totalStorageBytes);
  const availableStorage = Number(deviceInfo.availableStorageBytes);
  document.querySelector("#info-storage").textContent = totalStorage > 0
    ? `${formatStorage(availableStorage)} available / ${formatStorage(totalStorage)} total`
    : "Not reported";

  const savedIp = localStorage.getItem("launcher.ipAddress");
  document.querySelector("#device-ip").value = savedIp || deviceInfo.ipAddress || "";
}

window.updateDeviceSettingsUI = updateDeviceSettingsUI;

function updateNotificationsUI() {
  updateDeviceSettingsUI();
  const now = new Date();
  const time = document.querySelector("#notification-time");
  const date = document.querySelector("#notification-date");
  time.textContent = new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: "2-digit"
  }).format(now);
  date.textContent = new Intl.DateTimeFormat(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric"
  }).format(now);
  time.dateTime = now.toISOString();

  const available = Number(deviceInfo.availableStorageBytes);
  const total = Number(deviceInfo.totalStorageBytes);
  const hasStorage = Number.isFinite(available) && Number.isFinite(total) && total > 0;
  const percent = hasStorage ? Math.round(Math.max(0, Math.min(100, available / total * 100))) : 0;
  document.querySelector("#storage-available-percent").textContent = hasStorage ? `${percent}%` : "—";
  document.querySelector("#storage-notification-summary").textContent = hasStorage
    ? `${formatStorage(available)} available of ${formatStorage(total)}`
    : "Internal storage information is not available.";
  document.querySelector("#storage-available-label").textContent = hasStorage
    ? `Available: ${formatStorage(available)}`
    : "Available: Not reported";
  document.querySelector("#storage-total-label").textContent = hasStorage
    ? `Total: ${formatStorage(total)}`
    : "Total: Not reported";
  document.querySelector("#storage-meter").setAttribute("aria-valuenow", String(percent));
  document.querySelector("#storage-meter-fill").style.width = `${percent}%`;
  document.querySelector("#notification-network-status").textContent = deviceInfo.ipAddress
    ? `IP address: ${deviceInfo.ipAddress}`
    : "IP address not available";
  updateSoundModeSelection();
  document.querySelector("#task-device-name").textContent = DEVICE_NAME;
  document.querySelector("#task-device-model").textContent = DEVICE_MODEL;
  document.querySelector("#task-device-ip").textContent = deviceInfo.ipAddress || "Not available";
}

function updateSoundModeSelection(mode = localStorage.getItem("launcher.soundMode") || "standard") {
  const soundModes = {
    standard: "Standard",
    amplify: "Amplify",
    night: "Night"
  };
  const selectedMode = Object.prototype.hasOwnProperty.call(soundModes, mode) ? mode : "standard";
  document.querySelectorAll(".sound-mode-option").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.soundMode === selectedMode));
  });
  document.querySelector("#task-sound-mode").textContent = soundModes[selectedMode];
}

function selectTaskTab(tabName) {
  document.querySelectorAll(".task-tab").forEach((tab) => {
    const selected = tab.dataset.taskTab === tabName;
    tab.setAttribute("aria-selected", String(selected));
  });
  document.querySelectorAll(".task-tab-panel").forEach((panel) => {
    panel.hidden = panel.id !== `task-panel-${tabName}`;
  });
}

function openNotificationsPanel(trigger) {
  notificationReturnFocus = trigger;
  updateNotificationsUI();
  const panel = document.querySelector("#notification-panel");
  panel.inert = false;
  panel.setAttribute("aria-hidden", "false");
  document.querySelector("#notification-backdrop").hidden = false;
  focusGroup("notifications", 0);
}

function closeNotificationsPanel() {
  const panel = document.querySelector("#notification-panel");
  panel.setAttribute("aria-hidden", "true");
  panel.inert = true;
  document.querySelector("#notification-backdrop").hidden = true;
  if (notificationReturnFocus instanceof HTMLElement && notificationReturnFocus.isConnected) {
    notificationReturnFocus.focus({ preventScroll: true });
  }
  notificationReturnFocus = null;
}

function openDedicatedSettings(trigger = document.activeElement) {
  settingsPageReturnFocus = trigger;
  const notifications = document.querySelector("#notification-panel");
  if (notifications.getAttribute("aria-hidden") === "false") closeNotificationsPanel();
  const drawer = document.querySelector("#settings-drawer");
  if (drawer.getAttribute("aria-hidden") === "false") closeSettingsDrawer();
  updateDeviceSettingsUI();
  const panel = document.querySelector("#dedicated-settings");
  panel.inert = false;
  panel.setAttribute("aria-hidden", "false");
  document.querySelector("#settings-page-backdrop").hidden = false;
  showSettingsList();
}

function closeDedicatedSettings() {
  const panel = document.querySelector("#dedicated-settings");
  panel.setAttribute("aria-hidden", "true");
  panel.inert = true;
  document.querySelector("#settings-page-backdrop").hidden = true;
  if (settingsPageReturnFocus instanceof HTMLElement && settingsPageReturnFocus.isConnected) {
    settingsPageReturnFocus.focus({ preventScroll: true });
  }
  settingsPageReturnFocus = null;
}

function showSettingsList() {
  document.querySelector("#settings-page-list").hidden = false;
  document.querySelector("#settings-page-detail").hidden = true;
  document.querySelector("#device-info").hidden = true;
  focusGroup("settings-menu", 0);
}

function appendSettingsDetailButton(label, description, onClick) {
  const button = document.createElement("button");
  button.className = "setting-action settings-detail-action focusable";
  button.type = "button";
  button.dataset.focusable = "";
  button.dataset.navGroup = "settings-detail-controls";
  const title = document.createElement("strong");
  title.textContent = label;
  const subtitle = document.createElement("small");
  subtitle.textContent = description;
  const text = document.createElement("span");
  text.append(title, subtitle);
  button.append(text);
  button.addEventListener("click", onClick);
  document.querySelector("#settings-extra-content").append(button);
  return button;
}

function appendSettingsDetailRows(rows) {
  const card = document.createElement("div");
  card.className = "settings-detail-card";
  const list = document.createElement("dl");
  list.className = "settings-detail-list";
  rows.forEach(([label, value]) => {
    const row = document.createElement("div");
    const term = document.createElement("dt");
    const detail = document.createElement("dd");
    term.textContent = label;
    detail.textContent = value || "Not available";
    row.append(term, detail);
    list.append(row);
  });
  card.append(list);
  document.querySelector("#settings-extra-content").append(card);
}

function showSettingsDetail(key) {
  const detail = document.querySelector("#settings-page-detail");
  const extra = document.querySelector("#settings-extra-content");
  const deviceInfoPanel = document.querySelector("#device-info");
  const list = document.querySelector("#settings-page-list");
  const title = document.querySelector("#settings-detail-title");
  const description = document.querySelector("#settings-detail-description");
  const item = document.querySelector(`[data-setting="${key}"]`);
  if (!item) return;

  list.hidden = true;
  detail.hidden = false;
  deviceInfoPanel.hidden = key !== "about";
  extra.replaceChildren();
  title.textContent = item.querySelector("span").textContent;
  description.textContent = "";

  if (key === "about") {
    updateDeviceSettingsUI();
    description.textContent = "Device information reported by Android.";
  } else if (key === "device-data") {
    updateDeviceSettingsUI();
    description.textContent = "Network, memory, and internal storage currently reported by this device.";
    appendSettingsDetailRows([
      ["IP address", deviceInfo.ipAddress],
      ["MAC address", deviceInfo.macAddress],
      ["Memory", Number(deviceInfo.totalRamMb) > 0
        ? `${deviceInfo.totalRamMb} MB total / ${deviceInfo.availableRamMb} MB available`
        : "Not reported"],
      ["Internal storage", Number(deviceInfo.totalStorageBytes) > 0
        ? `${formatStorage(deviceInfo.availableStorageBytes)} available / ${formatStorage(deviceInfo.totalStorageBytes)} total`
        : "Not reported"]
    ]);
    appendSettingsDetailButton("Data usage settings", "Open Android data usage controls", () => {
      openNativeSettings("openDataUsageSettings", "Data usage");
    });
  } else if (key === "device-manager") {
    description.textContent = "TV apps available to this launcher.";
    const appList = document.createElement("div");
    appList.className = "settings-device-apps settings-detail-card";
    if (installedApps.length) {
      installedApps.forEach((app) => {
        const row = document.createElement("div");
        row.className = "settings-device-app";
        row.textContent = app.name;
        appList.append(row);
      });
    } else {
      const empty = document.createElement("p");
      empty.className = "setting-description";
      empty.textContent = "No launchable TV apps were reported.";
      appList.append(empty);
    }
    extra.append(appList);
    appendSettingsDetailButton("Android app settings", "Manage installed applications", () => {
      openNativeSettings("openApplicationSettings", "Application");
    });
  } else if (key === "brightness") {
    description.textContent = "Adjust brightness for the launcher interface.";
    const row = document.createElement("div");
    row.className = "settings-detail-card settings-range-row";
    const label = document.createElement("label");
    label.htmlFor = "launcher-brightness";
    label.textContent = "Launcher brightness";
    const range = document.createElement("input");
    range.type = "range";
    range.id = "launcher-brightness";
    range.min = "25";
    range.max = "100";
    range.step = "1";
    range.value = localStorage.getItem("launcher.brightness") || "100";
    range.dataset.focusable = "";
    range.dataset.navGroup = "settings-detail-controls";
    range.addEventListener("input", () => {
      const brightness = Math.max(25, Math.min(100, Number(range.value)));
      document.querySelector(".launcher-screen").style.filter = `brightness(${brightness}%)`;
      localStorage.setItem("launcher.brightness", String(brightness));
      output.value = `${brightness}%`;
    });
    const output = document.createElement("output");
    output.htmlFor = range.id;
    output.value = `${range.value}%`;
    row.append(label, output, range);
    extra.append(row);
    appendSettingsDetailButton("Display settings", "Open Android display controls", () => {
      openNativeSettings("openDisplaySettings", "Display");
    });
  } else if (key === "home-screen") {
    description.textContent = "Choose what the launcher shows or manage the system Home app.";
    appendSettingsDetailButton("Show Home", "Return to the launcher home screen", () => {
      closeDedicatedSettings();
      showHomeTop();
    });
    appendSettingsDetailButton("Browse Sources", "Open Movies, Kids, Entertainment, and Drama", () => {
      closeDedicatedSettings();
      showBrowseSection();
    });
    appendSettingsDetailButton("Android Home settings", "Choose the system default Home app", () => {
      openNativeSettings("openHomeSettings", "Home app");
    });
  }

  focusGroup("settings-detail", 0);
  if (key !== "about") focusGroup("settings-detail-controls", 0);
}

function handleSettingsItem(key) {
  const systemActions = {
    wifi: ["openWifiSettings", "Wi-Fi"],
    bluetooth: ["openBluetoothSettings", "Bluetooth"],
    hotspot: ["openPersonalHotspotSettings", "Personal Hotspot"],
    accessibility: ["openAccessibilitySettings", "Accessibility"]
  };
  if (systemActions[key]) {
    const [method, label] = systemActions[key];
    openNativeSettings(method, label);
    return;
  }
  showSettingsDetail(key);
}

function handleSettingsPageNavigation(event) {
  const panel = document.querySelector("#dedicated-settings");
  if (panel.getAttribute("aria-hidden") !== "false") return false;
  const detail = document.querySelector("#settings-page-detail");
  const inDetail = !detail.hidden;
  if (event.key === "Escape") {
    event.preventDefault();
    if (inDetail) showSettingsList();
    else closeDedicatedSettings();
    return true;
  }
  if (event.key === "Tab") {
    event.preventDefault();
    const items = focusablesIn("settings-page");
    const index = items.indexOf(document.activeElement);
    const next = index + (event.shiftKey ? -1 : 1);
    focusGroup("settings-page", next < 0 ? items.length - 1 : next % items.length);
    return true;
  }

  const directions = {
    ArrowLeft: "left",
    ArrowRight: "right",
    ArrowUp: "up",
    ArrowDown: "down"
  };
  const direction = directions[event.key];
  if (!direction) return false;
  const current = document.activeElement;
  if (current instanceof HTMLInputElement && current.type === "range"
    && (direction === "left" || direction === "right")) return true;

  event.preventDefault();
  if (!inDetail) {
    const items = focusablesIn("settings-menu");
    const index = items.indexOf(current);
    if (direction === "up" || direction === "down") {
      focusGroup("settings-menu", index + (direction === "down" ? 1 : -1));
    }
    return true;
  }
  if (direction === "left") {
    showSettingsList();
    return true;
  }
  const items = focusablesIn("settings-detail");
  const index = items.indexOf(current);
  if (direction === "up" || direction === "down") {
    focusGroup("settings-detail", index + (direction === "down" ? 1 : -1));
  } else if (direction === "right") {
    const controls = focusablesIn("settings-detail-controls");
    const controlIndex = controls.indexOf(current);
    if (controlIndex >= 0) focusGroup("settings-detail-controls", controlIndex + 1);
  }
  return true;
}

function focusablesIn(groupName) {
  return Array.from(document.querySelectorAll(
    `[data-nav-group="${groupName}"] [data-focusable], [data-nav-group="${groupName}"][data-focusable]`
  ))
    .filter((element) => !element.closest("[hidden], [inert]") && !element.disabled);
}

function focusGroup(groupName, index, scrollIntoView = true) {
  const items = focusablesIn(groupName);
  if (!items.length) return false;
  const target = items[Math.min(Math.max(index, 0), items.length - 1)];
  target.focus({ preventScroll: true });
  if (scrollIntoView) {
    target.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "nearest" });
  }
  return true;
}

function showBrowseSection() {
  const browseScreen = document.querySelector("#browse-screen");
  focusGroup("categories", 0, false);
  browseScreen.scrollIntoView({ behavior: "smooth", block: "start" });
}

function showHomeTop() {
  document.querySelector(".tv-shell").scrollTo({ top: 0, behavior: "smooth" });
}

function openSettingsDrawer(trigger = document.activeElement) {
  modalReturnFocus = trigger;
  updateDeviceSettingsUI();
  const drawer = document.querySelector("#settings-drawer");
  drawer.inert = false;
  drawer.setAttribute("aria-hidden", "false");
  document.querySelector("#drawer-backdrop").hidden = false;
  focusGroup("drawer", 1);
}

function closeSettingsDrawer() {
  const drawer = document.querySelector("#settings-drawer");
  if (!document.querySelector("#appearance-view").hidden) {
    document.querySelector("#appearance-view").hidden = true;
    document.querySelector("#settings-form").hidden = false;
    document.querySelector("#drawer-title").textContent = "Device settings";
  }
  drawer.setAttribute("aria-hidden", "true");
  drawer.inert = true;
  document.querySelector("#drawer-backdrop").hidden = true;
  if (modalReturnFocus instanceof HTMLElement && modalReturnFocus.isConnected) {
    modalReturnFocus.focus({ preventScroll: true });
  }
  modalReturnFocus = null;
}

function saveSettings(event) {
  event.preventDefault();
  const theme = document.querySelector("#boot-theme").value;
  const ipAddress = document.querySelector("#device-ip").value.trim();
  const deviceName = DEVICE_NAME;

  localStorage.setItem("launcher.bootTheme", theme);
  localStorage.setItem("launcher.ipAddress", ipAddress);
  localStorage.setItem("launcher.deviceName", deviceName);
  document.querySelector(".launcher-screen").dataset.theme = theme;
  updateDeviceSettingsUI();
  showMessage("Launcher settings saved.");
  closeSettingsDrawer();
}

function updateSelectedTheme() {
  document.querySelector(".launcher-screen").dataset.theme = document.querySelector("#boot-theme").value;
  clearThemeScheme();
}

function openAppearanceView() {
  document.querySelector("#settings-form").hidden = true;
  document.querySelector("#appearance-view").hidden = false;
  document.querySelector("#drawer-title").textContent = "Wallpaper & Themes";
  focusGroup("drawer", 2);
}

function closeAppearanceView() {
  document.querySelector("#appearance-view").hidden = true;
  document.querySelector("#settings-form").hidden = false;
  document.querySelector("#drawer-title").textContent = "Device settings";
  focusGroup("drawer", 1);
}

function selectGallery(galleryId) {
  const isWallpaper = galleryId === "wallpaper";
  document.querySelector("#wallpaper-gallery").hidden = !isWallpaper;
  document.querySelector("#themes-gallery").hidden = isWallpaper;
  document.querySelector("#wallpaper-tab").setAttribute("aria-selected", String(isWallpaper));
  document.querySelector("#themes-tab").setAttribute("aria-selected", String(!isWallpaper));
}

function selectWallpaperCategory(category) {
  document.querySelectorAll(".wallpaper-category").forEach((tab) => {
    const selected = tab.dataset.wallpaperCategory === category;
    tab.setAttribute("aria-selected", String(selected));
  });
  document.querySelectorAll(".wallpaper-card").forEach((card) => {
    card.hidden = card.dataset.category !== category;
  });
}

function applyWallpaper(wallpaper, persist = true) {
  const screen = document.querySelector(".launcher-screen");
  screen.style.setProperty("--wallpaper-art", wallpaper.art);
  screen.classList.add("has-wallpaper");
  document.querySelectorAll(".wallpaper-card").forEach((card) => {
    card.setAttribute("aria-pressed", String(card.dataset.wallpaperId === wallpaper.id));
  });
  if (persist) localStorage.setItem("launcher.wallpaper", wallpaper.id);
}

function applyThemeScheme(scheme, persist = true) {
  const screen = document.querySelector(".launcher-screen");
  screen.style.setProperty("--palette-accent", scheme.accent);
  screen.style.setProperty("--palette-utility", scheme.utility);
  screen.style.setProperty("--palette-launcher", scheme.launcher);
  screen.style.setProperty("--palette-background", scheme.background);
  screen.style.setProperty("--palette-surface", scheme.surface);
  screen.classList.add("has-custom-palette");
  document.querySelectorAll(".scheme-card").forEach((card) => {
    card.setAttribute("aria-pressed", String(card.dataset.schemeId === scheme.id));
  });
  if (persist) localStorage.setItem("launcher.colorScheme", scheme.id);
}

function clearThemeScheme() {
  const screen = document.querySelector(".launcher-screen");
  screen.classList.remove("has-custom-palette");
  ["accent", "utility", "launcher", "background", "surface"].forEach((color) => {
    screen.style.removeProperty(`--palette-${color}`);
  });
  document.querySelectorAll(".scheme-card").forEach((card) => card.setAttribute("aria-pressed", "false"));
  localStorage.removeItem("launcher.colorScheme");
}

function renderWallpaperGallery() {
  const grid = document.querySelector("#wallpaper-grid");
  const selectedWallpaper = localStorage.getItem("launcher.wallpaper");
  wallpaperItems.forEach((wallpaper) => {
    const card = document.createElement("button");
    card.className = "wallpaper-card focusable";
    card.dataset.focusable = "";
    card.dataset.category = wallpaper.category;
    card.dataset.wallpaperId = wallpaper.id;
    card.type = "button";
    card.style.setProperty("--wallpaper-preview", wallpaper.art);
    card.setAttribute("aria-label", `${wallpaper.title}, ${wallpaper.category} wallpaper`);
    card.setAttribute("aria-pressed", String(selectedWallpaper === wallpaper.id));
    card.innerHTML = '<span class="wallpaper-card-title"></span><span class="wallpaper-card-category"></span>';
    card.querySelector(".wallpaper-card-title").textContent = wallpaper.title;
    card.querySelector(".wallpaper-card-category").textContent = wallpaper.category;
    card.addEventListener("click", () => {
      applyWallpaper(wallpaper);
      showMessage(`${wallpaper.title} wallpaper applied.`);
    });
    grid.append(card);
  });
  selectWallpaperCategory("nature");
}

function renderThemeGallery() {
  const grid = document.querySelector("#theme-grid");
  const selectedScheme = localStorage.getItem("launcher.colorScheme");
  themeSchemes.forEach((scheme) => {
    const card = document.createElement("button");
    card.className = "scheme-card focusable";
    card.dataset.focusable = "";
    card.dataset.schemeId = scheme.id;
    card.type = "button";
    card.style.setProperty("--scheme-accent", scheme.accent);
    card.setAttribute("aria-label", `${scheme.name} color scheme`);
    card.setAttribute("aria-pressed", String(selectedScheme === scheme.id));
    card.innerHTML = '<span class="scheme-name"></span><span class="scheme-swatches"><span></span><span></span><span></span></span>';
    card.querySelector(".scheme-name").textContent = scheme.name;
    const swatches = card.querySelectorAll(".scheme-swatches span");
    [scheme.background, scheme.surface, scheme.accent].forEach((color, index) => {
      swatches[index].style.setProperty("--swatch-color", color);
    });
    card.addEventListener("click", () => {
      applyThemeScheme(scheme);
      showMessage(`${scheme.name} applied.`);
    });
    grid.append(card);
  });
}

function initializeAppearance() {
  const wallpaperId = localStorage.getItem("launcher.wallpaper");
  const wallpaper = wallpaperItems.find((item) => item.id === wallpaperId);
  if (wallpaper) applyWallpaper(wallpaper, false);

  const schemeId = localStorage.getItem("launcher.colorScheme");
  const scheme = themeSchemes.find((item) => item.id === schemeId);
  if (scheme) applyThemeScheme(scheme, false);
}

function navigateGalleryGrid(current, direction) {
  const grid = current.closest("#wallpaper-grid, #theme-grid");
  const groupName = grid.dataset.navGroup;
  const items = focusablesIn(groupName);
  const currentIndex = items.indexOf(current);
  const columns = getComputedStyle(grid).gridTemplateColumns.split(" ").length;

  if (direction === "left" || direction === "right") {
    const targetIndex = currentIndex + (direction === "right" ? 1 : -1);
    if (targetIndex >= 0 && targetIndex < items.length && Math.floor(targetIndex / columns) === Math.floor(currentIndex / columns)) {
      focusGroup(groupName, targetIndex);
    }
    return;
  }

  const targetIndex = currentIndex + (direction === "down" ? columns : -columns);
  if (targetIndex >= 0 && targetIndex < items.length) {
    focusGroup(groupName, targetIndex);
  } else if (direction === "up" && currentIndex < columns) {
    if (groupName === "theme-cards") {
      focusGroup("gallery-tabs", 1);
    } else {
      const selectedCategory = Array.from(document.querySelectorAll(".wallpaper-category"))
        .findIndex((tab) => tab.getAttribute("aria-selected") === "true");
      focusGroup("wallpaper-categories", selectedCategory);
    }
  }
}

function createAppButton(app, index, className) {
  const button = document.createElement("button");
  button.className = `${className} focusable`;
  button.dataset.focusable = "";
  button.type = "button";
  button.setAttribute("aria-label", `Open ${app.name}`);
  if (app.active || index === 0) {
    button.classList.add("is-active");
    button.setAttribute("aria-current", "true");
  }

  const icon = document.createElement("span");
  icon.className = "app-icon";
  icon.setAttribute("aria-hidden", "true");
  if (app.iconUrl) {
    const image = document.createElement("img");
    image.src = app.iconUrl;
    image.alt = "";
    icon.append(image);
  } else {
    icon.textContent = app.icon || app.name.slice(0, 2).toUpperCase();
  }

  button.append(icon);
  button.addEventListener("click", () => {
    if (window.AndroidTV && app.packageName) {
      window.AndroidTV.launchApp(app.packageName);
    } else {
      showMessage(`${app.name} is available in the Android TV launcher.`);
    }
  });
  return button;
}

function renderApps() {
  const dock = document.querySelector("#app-dock");
  installedApps.forEach((app, index) => dock.append(createAppButton(app, index, "app-card")));
}

function categoryApps(categoryId) {
  return installedApps.filter((app) => (
    app.categoryId === categoryId
    || appFolderAssignments[app.packageName] === categoryId
  ));
}

function renderFolders() {
  const grid = document.querySelector("#folder-grid");
  categories.forEach((category) => {
    const apps = categoryApps(category.id);
    const folder = document.createElement("button");
    folder.className = "folder-card focusable";
    folder.dataset.focusable = "";
    folder.dataset.category = category.id;
    folder.type = "button";
    folder.setAttribute("aria-label", `${category.label} app folder, ${apps.length} ${apps.length === 1 ? "app" : "apps"}`);
    folder.innerHTML = '<span class="folder-graphic" aria-hidden="true"><svg viewBox="0 0 48 48"><path d="M5 13a3 3 0 0 1 3-3h12l5 5h15a3 3 0 0 1 3 3v18a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3Z"></path><path d="M5 19h38"></path></svg></span><span class="folder-meta"><span class="folder-name"></span><span class="folder-app-count"></span></span>';
    folder.querySelector(".folder-name").textContent = category.label;
    folder.querySelector(".folder-app-count").textContent = `${apps.length} installed ${apps.length === 1 ? "app" : "apps"}`;
    folder.addEventListener("focus", () => selectCategory(category.id));
    folder.addEventListener("click", () => openAppFolder(category));
    grid.append(folder);
    if (category.id === selectedCategory) selectCategory(category.id);
  });
}

function selectCategory(categoryId) {
  const category = categories.find((item) => item.id === categoryId);
  if (!category) return;
  selectedCategory = categoryId;
  document.querySelectorAll(".category-tab").forEach((tab) => {
    const selected = tab.dataset.category === categoryId;
    tab.setAttribute("aria-selected", String(selected));
  });
  document.querySelector("#folder-heading").textContent = category.label;
  const count = categoryApps(categoryId).length;
  document.querySelector("#folder-count").textContent = `${count} installed ${count === 1 ? "app" : "apps"}`;
  document.querySelector("#folder-grid").setAttribute("aria-labelledby", `tab-${categoryId}`);
  document.querySelectorAll(".folder-card").forEach((folder) => {
    folder.classList.toggle("is-current", folder.dataset.category === categoryId);
  });
  const folders = focusablesIn("folders");
  const folderIndex = folders.findIndex((folder) => folder.dataset.category === categoryId);
  if (folderIndex >= 0) folders[folderIndex].setAttribute("aria-current", "true");
  folders.forEach((folder) => {
    if (folder.dataset.category !== categoryId) folder.removeAttribute("aria-current");
  });
  document.querySelector("#folder-contents").hidden = true;
}

function openAppFolder(category) {
  selectCategory(category.id);
  const apps = categoryApps(category.id);
  const contents = document.querySelector("#folder-contents");
  const appGrid = document.querySelector("#folder-app-grid");
  appGrid.replaceChildren();
  document.querySelector("#folder-contents-title").textContent = `${category.label} apps`;
  if (apps.length) {
    apps.forEach((app, index) => appGrid.append(createAppButton(app, index, "folder-app-card")));
  } else {
    const empty = document.createElement("p");
    empty.className = "folder-empty";
    empty.textContent = `No installed apps assigned to ${category.label} yet.`;
    appGrid.append(empty);
  }
  contents.hidden = false;
}

function openNativeSettings(method, label) {
  if (window.AndroidTV && typeof window.AndroidTV[method] === "function") {
    window.AndroidTV[method]();
  } else {
    showMessage(`${label} settings are available in the Android TV app.`);
  }
}

function playPowerTone(poweringOn) {
  const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextConstructor) {
    showMessage("Audio effects are not supported on this device.");
    return;
  }

  powerAudioContext = powerAudioContext || new AudioContextConstructor();
  const oscillator = powerAudioContext.createOscillator();
  const gain = powerAudioContext.createGain();
  const now = powerAudioContext.currentTime;

  oscillator.type = "triangle";
  oscillator.frequency.setValueAtTime(poweringOn ? 180 : 620, now);
  oscillator.frequency.exponentialRampToValueAtTime(poweringOn ? 620 : 180, now + 0.32);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.08, now + 0.03);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
  oscillator.connect(gain);
  gain.connect(powerAudioContext.destination);
  oscillator.start(now);
  oscillator.stop(now + 0.36);
  oscillator.addEventListener("ended", () => {
    oscillator.disconnect();
    gain.disconnect();
  }, { once: true });

  const resume = powerAudioContext.resume();
  if (resume && typeof resume.catch === "function") {
    resume.catch(() => showMessage("The power sound could not be played."));
  }
}

function setPowerState(poweredOn) {
  if (isPoweredOn === poweredOn) return;
  isPoweredOn = poweredOn;

  const tvShell = document.querySelector(".tv-shell");
  const overlay = document.querySelector("#power-overlay");
  if (poweredOn) {
    overlay.classList.remove("is-visible");
    overlay.setAttribute("aria-hidden", "true");
    tvShell.inert = false;
    tvShell.removeAttribute("aria-hidden");
    tvShell.classList.remove("is-powered-off");
    tvShell.classList.add("is-powering-on");
    if (powerReturnFocus instanceof HTMLElement && powerReturnFocus.isConnected) {
      powerReturnFocus.focus({ preventScroll: true });
    }
    powerReturnFocus = null;
  } else {
    powerReturnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    tvShell.classList.remove("is-powering-on");
    tvShell.inert = true;
    tvShell.setAttribute("aria-hidden", "true");
    tvShell.classList.add("is-powered-off");
    overlay.setAttribute("aria-hidden", "false");
    overlay.classList.add("is-visible");
    document.activeElement.blur();
  }
  playPowerTone(poweredOn);
}

function handleRemoteNavigation(event) {
  if (event.key === "Enter") {
    if (!isPoweredOn) {
      event.preventDefault();
    } else if (document.activeElement instanceof HTMLButtonElement) {
      event.preventDefault();
      document.activeElement.click();
    }
    return;
  }

  if (handleSettingsPageNavigation(event)) return;

  if (!isPoweredOn) {
    event.preventDefault();
    setPowerState(true);
    return;
  }

  const drawer = document.querySelector("#settings-drawer");
  const notificationPanel = document.querySelector("#notification-panel");
  if (notificationPanel.getAttribute("aria-hidden") === "false") {
    if (event.key === "Escape") {
      event.preventDefault();
      closeNotificationsPanel();
      return;
    }
    if (event.key === "Tab") {
      event.preventDefault();
      const items = focusablesIn("notifications");
      const currentIndex = items.indexOf(document.activeElement);
      const nextIndex = currentIndex + (event.shiftKey ? -1 : 1);
      focusGroup("notifications", nextIndex < 0 ? items.length - 1 : nextIndex % items.length);
      return;
    }
    const directions = {
      ArrowLeft: "left",
      ArrowRight: "right",
      ArrowUp: "up",
      ArrowDown: "down"
    };
    const direction = directions[event.key];
    if (direction) {
      const current = document.activeElement;
      const currentGroup = current.closest("[data-nav-group]");
      const groupName = currentGroup?.dataset.navGroup;
      event.preventDefault();
      if (groupName === "notification-sound-modes") {
        if (direction === "up") {
          focusGroup("notifications", 0);
        } else if (direction === "down") {
          focusGroup("task-tabs", 0);
        } else {
          const items = focusablesIn(groupName);
          focusGroup(groupName, items.indexOf(current) + (direction === "right" ? 1 : -1));
        }
      } else if (groupName === "task-tabs") {
        if (direction === "up") {
          const selectedSound = Array.from(focusablesIn("notification-sound-modes"))
            .findIndex((button) => button.getAttribute("aria-pressed") === "true");
          focusGroup("notification-sound-modes", selectedSound);
        } else if (direction === "down") {
          focusGroup("task-content", 0);
        } else {
          const items = focusablesIn(groupName);
          focusGroup(groupName, items.indexOf(current) + (direction === "right" ? 1 : -1));
        }
      } else if (groupName === "task-content" && direction === "up") {
        const selectedTab = Array.from(focusablesIn("task-tabs"))
          .findIndex((tab) => tab.getAttribute("aria-selected") === "true");
        focusGroup("task-tabs", selectedTab);
      } else if (groupName === "notifications" && direction === "down") {
        focusGroup("notification-sound-modes", 0);
      }
      return;
    }
  }

  if (event.key === "Escape" && drawer.getAttribute("aria-hidden") === "false") {
    event.preventDefault();
    closeSettingsDrawer();
    return;
  }

  if (event.key === "Tab" && drawer.getAttribute("aria-hidden") === "false") {
    event.preventDefault();
    const items = focusablesIn("drawer");
    const currentIndex = items.indexOf(document.activeElement);
    const nextIndex = currentIndex + (event.shiftKey ? -1 : 1);
    focusGroup("drawer", nextIndex < 0 ? items.length - 1 : nextIndex % items.length);
    return;
  }

  const directions = {
    ArrowLeft: "left",
    ArrowRight: "right",
    ArrowUp: "up",
    ArrowDown: "down"
  };
  const direction = directions[event.key];
  if (!direction) return;

  const current = document.activeElement;
  if (drawer.getAttribute("aria-hidden") === "false") {
    if (current instanceof HTMLInputElement && (direction === "left" || direction === "right")) return;
    event.preventDefault();
    const items = focusablesIn("drawer");
    const currentIndex = items.indexOf(current);
    const activeGroup = current.closest("[data-nav-group]")?.dataset.navGroup;
    if (current instanceof HTMLSelectElement) {
      if (direction === "left" || direction === "right") {
        const step = direction === "right" ? 1 : -1;
        const optionCount = current.options.length;
        current.selectedIndex = (current.selectedIndex + step + optionCount) % optionCount;
        updateSelectedTheme();
      } else {
        focusGroup("drawer", currentIndex + (direction === "down" ? 1 : -1));
      }
      return;
    }
    if (activeGroup === "wallpaper-cards" || activeGroup === "theme-cards") {
      navigateGalleryGrid(current, direction);
      return;
    }
    if (activeGroup === "gallery-tabs") {
      if (direction === "up") {
        focusGroup("drawer", 1);
      } else if (direction === "down") {
        const isWallpaper = current.dataset.gallery === "wallpaper";
        focusGroup(isWallpaper ? "wallpaper-categories" : "theme-cards", 0);
      } else {
        const tabIndex = focusablesIn("gallery-tabs").indexOf(current);
        focusGroup("gallery-tabs", tabIndex + (direction === "right" ? 1 : -1));
      }
      return;
    }
    if (activeGroup === "wallpaper-categories") {
      if (direction === "up") {
        focusGroup("gallery-tabs", 0);
      } else if (direction === "down") {
        focusGroup("wallpaper-cards", 0);
      } else {
        const tabIndex = focusablesIn("wallpaper-categories").indexOf(current);
        focusGroup("wallpaper-categories", tabIndex + (direction === "right" ? 1 : -1));
      }
      return;
    }
    if (current.id === "appearance-back" && direction === "down") {
      focusGroup("gallery-tabs", 0);
      return;
    }
    if (direction === "up" || direction === "down") {
      focusGroup("drawer", currentIndex + (direction === "down" ? 1 : -1));
    } else {
      focusGroup("drawer", currentIndex + (direction === "right" ? 1 : -1));
    }
    return;
  }

  const currentGroup = current.closest("[data-nav-group]");
  if (!currentGroup) {
    if (direction === "down") focusGroup("utilities", 0);
    else if (direction === "left" || direction === "right") focusGroup("launcher", 1);
    return;
  }

  event.preventDefault();
  const groupName = currentGroup.dataset.navGroup;
  const items = focusablesIn(groupName);
  const currentIndex = items.indexOf(current);

  if (direction === "left" || direction === "right") {
    focusGroup(groupName, currentIndex + (direction === "right" ? 1 : -1));
    return;
  }

  if (groupName === "launcher" && direction === "down") {
    focusGroup("sources", 0);
    return;
  }
  if (groupName === "sources") {
    if (direction === "down") {
      showBrowseSection();
    } else {
      focusGroup("launcher", focusablesIn("launcher").length - 1, false);
      showHomeTop();
    }
    return;
  }
  if (groupName === "categories") {
    if (direction === "down") {
      const selectedIndex = categories.findIndex((category) => category.id === selectedCategory);
      focusGroup("folders", selectedIndex);
    } else {
      focusGroup("sources", 0, false);
      showHomeTop();
    }
    return;
  }
  if (groupName === "folders") {
    const gridColumns = getComputedStyle(currentGroup).gridTemplateColumns.split(" ").length;
    const targetIndex = currentIndex + (direction === "down" ? gridColumns : -gridColumns);
    const folderItems = focusablesIn("folders");
    if (targetIndex >= 0 && targetIndex < folderItems.length) {
      focusGroup("folders", targetIndex);
    } else if (direction === "up" && currentIndex < gridColumns) {
      const categoryIndex = categories.findIndex((category) => category.id === selectedCategory);
      focusGroup("categories", categoryIndex);
    } else if (direction === "down" && !document.querySelector("#folder-contents").hidden) {
      focusGroup("folder-apps", 0);
    }
    return;
  }
  if (groupName === "folder-apps" && direction === "up") {
    const folderIndex = categories.findIndex((category) => category.id === selectedCategory);
    focusGroup("folders", folderIndex);
    return;
  }

  if (groupName === "launcher" && direction === "up") {
    focusGroup("utilities", currentIndex, false);
    showHomeTop();
    return;
  }
  if (groupName === "utilities" && direction === "up") {
    showHomeTop();
    return;
  }

  const groupIndex = navigationGroups.indexOf(groupName);
  const nextGroup = navigationGroups[groupIndex + (direction === "down" ? 1 : -1)];
  if (nextGroup) focusGroup(nextGroup, currentIndex);
}

installedApps = getInstalledApps();
renderApps();
initializeSettings();
renderFolders();
renderWallpaperGallery();
renderThemeGallery();
initializeAppearance();

document.querySelectorAll(".category-tab").forEach((tab) => {
  tab.addEventListener("focus", () => selectCategory(tab.dataset.category));
  tab.addEventListener("click", () => selectCategory(tab.dataset.category));
});

document.querySelectorAll(".utility-item").forEach((button) => {
  button.addEventListener("click", () => {
    const label = button.getAttribute("aria-label");
    if (label === "Profile") {
      openSettingsDrawer(button);
    } else if (label === "Notifications") {
      openNotificationsPanel(button);
    } else if (label === "Settings") {
      openDedicatedSettings(button);
    } else if (label === "Power Off") {
      setPowerState(false);
    } else {
      showMessage(`${label} controls are not connected yet.`);
    }
  });
});

document.querySelector(".menu-button").addEventListener("click", (event) => {
  openSettingsDrawer(event.currentTarget);
});
document.querySelector(".more-sources").addEventListener("click", () => {
  showBrowseSection();
});
document.querySelector(".home-button").addEventListener("click", showHomeTop);
document.querySelector(".drawer-close").addEventListener("click", closeSettingsDrawer);
document.querySelector("#drawer-backdrop").addEventListener("click", closeSettingsDrawer);
document.querySelector("#settings-page-close").addEventListener("click", closeDedicatedSettings);
document.querySelector("#settings-page-backdrop").addEventListener("click", closeDedicatedSettings);
document.querySelector("#settings-detail-back").addEventListener("click", showSettingsList);
document.querySelectorAll(".settings-page-item").forEach((button) => {
  button.addEventListener("click", () => handleSettingsItem(button.dataset.setting));
});
document.querySelector("#notification-close").addEventListener("click", closeNotificationsPanel);
document.querySelector("#notification-backdrop").addEventListener("click", closeNotificationsPanel);
document.querySelectorAll(".sound-mode-option").forEach((button) => {
  button.addEventListener("click", () => {
    localStorage.setItem("launcher.soundMode", button.dataset.soundMode);
    updateSoundModeSelection(button.dataset.soundMode);
  });
});
document.querySelectorAll(".task-tab").forEach((tab) => {
  tab.addEventListener("focus", () => selectTaskTab(tab.dataset.taskTab));
  tab.addEventListener("click", () => selectTaskTab(tab.dataset.taskTab));
});
document.querySelector("#power-overlay").addEventListener("click", () => {
  if (!isPoweredOn) setPowerState(true);
});
document.querySelector("#settings-form").addEventListener("submit", saveSettings);
document.querySelector("#wallpaper-themes-button").addEventListener("click", openAppearanceView);
document.querySelector("#appearance-back").addEventListener("click", closeAppearanceView);
document.querySelectorAll(".gallery-tab").forEach((tab) => {
  tab.addEventListener("focus", () => selectGallery(tab.dataset.gallery));
  tab.addEventListener("click", () => selectGallery(tab.dataset.gallery));
});
document.querySelectorAll(".wallpaper-category").forEach((tab) => {
  tab.addEventListener("focus", () => selectWallpaperCategory(tab.dataset.wallpaperCategory));
  tab.addEventListener("click", () => selectWallpaperCategory(tab.dataset.wallpaperCategory));
});
document.querySelector("#boot-theme").addEventListener("change", updateSelectedTheme);
document.querySelector("#browse-screen").addEventListener("animationend", (event) => {
  if (event.animationName === "power-reveal" && isPoweredOn) {
    document.querySelector(".tv-shell").classList.remove("is-powering-on");
  }
});

document.addEventListener("keydown", handleRemoteNavigation);
document.addEventListener("keydown", () => document.querySelector("#toast").classList.remove("is-visible"));
document.addEventListener("pointerdown", () => document.querySelector("#toast").classList.remove("is-visible"));
