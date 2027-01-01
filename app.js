const themeToggle = document.querySelector("#theme-toggle");
const themeMeta = document.querySelector('meta[name="theme-color"]');
let savedTheme = null;
try {
  savedTheme = localStorage.getItem("smart-sms-theme");
} catch (error) {
  console.warn("Could not read the saved theme preference.", error);
}

function applyTheme(theme, persist = false) {
  const selected = theme === "dark" ? "dark" : "light";
  document.documentElement.dataset.theme = selected;
  themeToggle.setAttribute("aria-label", `Switch to ${selected === "dark" ? "light" : "dark"} theme`);
  themeToggle.title = `Switch to ${selected === "dark" ? "light" : "dark"} theme`;
  themeMeta.content = selected === "dark" ? "#0b1020" : "#f5f7fb";
  if (persist) {
    try {
      localStorage.setItem("smart-sms-theme", selected);
    } catch (error) {
      console.warn("Could not save the theme preference.", error);
    }
  }
}

const systemTheme = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
applyTheme(savedTheme === "dark" || savedTheme === "light" ? savedTheme : systemTheme);
themeToggle.addEventListener("click", () => {
  applyTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark", true);
});

const statusMessage = document.querySelector("#release-status");
const appGrid = document.querySelector("#app-grid");

function formatSize(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return "APK";
  const units = ["B", "KB", "MB", "GB"];
  let value = bytes;
  let unitIndex = 0;
  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }
  return `${value.toFixed(unitIndex > 0 ? 1 : 0)} ${units[unitIndex]}`;
}

function makeMeta(label, value) {
  const item = document.createElement("span");
  item.textContent = `${label} ${value}`;
  return item;
}

function makeCard(app, product) {
  const card = document.createElement("article");
  card.className = "app-card";
  card.dataset.product = product;

  const top = document.createElement("div");
  top.className = "app-card-top";
  const icon = document.createElement("img");
  icon.className = "app-icon";
  icon.src = product === "key" ? "assets/utility-key-icon.svg" : "assets/main-app-icon.svg";
  icon.alt = `${app.name} app icon`;
  const label = document.createElement("span");
  label.className = `latest-label${app.preview ? " preview" : ""}`;
  label.textContent = app.preview ? "Local debug build" : "Current release";
  top.append(icon, label);

  const title = document.createElement("h3");
  title.textContent = app.name;
  const description = document.createElement("p");
  description.className = "app-description";
  description.textContent = app.description;

  const meta = document.createElement("div");
  meta.className = "app-meta";
  meta.append(
    makeMeta("Version", app.versionName),
    makeMeta("Build", `#${app.versionCode}`),
    makeMeta("Size", formatSize(app.sizeBytes))
  );

  const download = document.createElement("a");
  download.className = "download-link";
  download.href = app.apkUrl;
  download.setAttribute("download", "");
  download.textContent = "Download signed APK";
  download.insertAdjacentText("beforeend", " ↓");

  card.append(top, title, description, meta, download);
  return card;
}

async function loadReleases() {
  try {
    const response = await fetch(`releases.json?ts=${Date.now()}`, { cache: "no-store" });
    if (!response.ok) throw new Error(`Release feed returned HTTP ${response.status}`);
    const releases = await response.json();
    const products = [
      ["main", releases.main, "SMS forwarding for your own Android device, with optional private NexaCrate sync and user-started camera features."],
      ["key", releases.key, "A secure companion for installing and opening Smart SMS Forwarder. Sign in with the same account; the password is never stored."]
    ];
    const currentProducts = [];
    for (const [product, app, description] of products) {
      if (!app || !app.name || !app.versionName || !Number.isInteger(app.versionCode) || app.versionCode < 1 || !app.apkUrl) {
        if (product === "key" && !app) continue;
        throw new Error(`${product === "key" ? "Utility Key" : "Main app"} release details are incomplete.`);
      }
      const target = new URL(app.apkUrl, document.baseURI);
      if (!["http:", "https:"].includes(target.protocol)) throw new Error("Download link must use HTTP or HTTPS.");
      app.description = description;
      app.apkUrl = target.href;
      app.preview = Boolean(releases.preview);
      currentProducts.push([app, product]);
    }
    appGrid.replaceChildren();
    for (const [app, product] of currentProducts) appGrid.append(makeCard(app, product));
    statusMessage.textContent = releases.preview
      ? "Local preview only · these debug APKs are not for public distribution."
      : `Release details refreshed${releases.generatedAt ? ` · ${new Date(releases.generatedAt).toLocaleDateString()}` : ""}.`;
    statusMessage.dataset.state = releases.preview ? "preview" : "ready";
  } catch (error) {
    statusMessage.textContent = "Live release details could not be loaded. Use the signed download links shown below.";
    statusMessage.dataset.state = "error";
    console.error("Could not load release details.", error);
  }
}

loadReleases();
