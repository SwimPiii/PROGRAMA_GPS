"use strict";

const STORAGE_KEY = "mi-coche-ubicacion";
const TARGET_ACCURACY_METERS = 10;
const SEARCH_TIME_MS = 25000;

const saveButton = document.getElementById("save");
const directions = document.getElementById("directions");
const exportPositionButton = document.getElementById("export-position");
const importPositionButton = document.getElementById("import-position");
const importFileInput = document.getElementById("import-file");
const lastSaved = document.getElementById("last-saved");
const savedAddress = document.getElementById("saved-address");
const mapAttribution = document.getElementById("map-attribution");
const status = document.getElementById("status");

let watchId = null;
let timer = null;
let bestPosition = null;
let searching = false;
let savedPosition = null;
let geocodeController = null;
let geocodeSequence = 0;

function validPosition(position) {
  return position && Number.isFinite(position.latitude) && Math.abs(position.latitude) <= 90 &&
    Number.isFinite(position.longitude) && Math.abs(position.longitude) <= 180 &&
    Number.isFinite(position.accuracy) && position.accuracy >= 0 &&
    Number.isFinite(position.timestamp) && !Number.isNaN(new Date(position.timestamp).getTime());
}

function showParking(position) {
  directions.disabled = false;
  exportPositionButton.disabled = false;
  lastSaved.textContent = `Última ubicación: ${new Intl.DateTimeFormat("es-ES", {
    dateStyle: "short",
    timeStyle: "short"
  }).format(new Date(position.timestamp))}`;
  savedAddress.textContent = typeof position.address === "string" ? position.address : "";
  savedAddress.hidden = !savedAddress.textContent;
  mapAttribution.hidden = savedAddress.hidden;
}

function getAddress(result) {
  const address = result.address || {};
  const street = address.road || address.residential || address.pedestrian || address.footway;
  const number = address.house_number;
  const locality = address.city || address.town || address.village || address.municipality || address.hamlet;
  const neighbourhood = address.suburb || address.neighbourhood || address.city_district;
  const parts = [];

  if (street) parts.push([street, number].filter(Boolean).join(" "));
  else if (neighbourhood) parts.push(neighbourhood);
  if (locality && !parts.includes(locality)) parts.push(locality);
  if (parts.length === 0 && typeof result.display_name === "string") {
    parts.push(...result.display_name.split(",").slice(0, 3).map((part) => part.trim()));
  }
  return parts.join(", ").slice(0, 200);
}

async function lookupAddress(position) {
  if (position.address || typeof fetch !== "function" || typeof AbortController !== "function") return;
  if (geocodeController) geocodeController.abort();

  const sequence = ++geocodeSequence;
  const controller = new AbortController();
  geocodeController = controller;
  const parameters = new URLSearchParams({
    format: "jsonv2",
    lat: String(position.latitude),
    lon: String(position.longitude),
    zoom: "18",
    addressdetails: "1",
    "accept-language": "es"
  });

  try {
    const response = await fetch(`https://nominatim.openstreetmap.org/reverse?${parameters}`, {
      headers: { "Accept-Language": "es" },
      referrerPolicy: "origin",
      signal: controller.signal
    });
    if (!response.ok) throw new Error(`OpenStreetMap respondió con ${response.status}`);
    const result = await response.json();
    const address = getAddress(result);
    if (sequence !== geocodeSequence) return;
    if (!address) {
      status.textContent = "Dirección no disponible.";
      return;
    }

    position.address = address;
    savedPosition = position;
    showParking(position);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(position));
      status.textContent = "";
    } catch (error) {
      status.textContent = "Dirección encontrada, pero no se pudo guardar.";
    }
  } catch (error) {
    if (error.name !== "AbortError" && sequence === geocodeSequence) {
      status.textContent = "No se pudo obtener la dirección.";
    }
  } finally {
    if (sequence === geocodeSequence) geocodeController = null;
  }
}

function openDirections() {
  if (!savedPosition) return;
  const url = `https://www.google.com/maps/dir/?api=1&destination=${savedPosition.latitude},${savedPosition.longitude}&travelmode=walking`;
  window.open(url, "_blank", "noopener,noreferrer");
}

function restoreParking() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return;
    const position = JSON.parse(stored);
    if (!validPosition(position)) throw new Error("Ubicación guardada no válida");
    savedPosition = position;
    showParking(position);
    lookupAddress(position);
  } catch (error) {
    status.textContent = "No se ha podido leer la ubicación guardada en este navegador.";
  }
}

function stopSearch() {
  searching = false;
  if (watchId !== null) navigator.geolocation.clearWatch(watchId);
  if (timer !== null) clearTimeout(timer);
  watchId = null;
  timer = null;
  saveButton.disabled = false;
}

function savePosition(position) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(position));
    savedPosition = position;
    showParking(position);
    bestPosition = null;
    status.textContent = "";
    lookupAddress(position);
  } catch (error) {
    status.textContent = "No se ha podido guardar la ubicación. Comprueba que el navegador permite almacenar datos.";
  }
}

function finishSearch() {
  if (!searching) return;
  stopSearch();
  if (bestPosition) {
    status.textContent = `Precisión insuficiente (±${Math.ceil(bestPosition.accuracy)} m).`;
  } else {
    status.textContent = "No se pudo obtener la ubicación.";
  }
}

directions.addEventListener("click", openDirections);

saveButton.addEventListener("click", () => {
  if (!window.isSecureContext) {
    status.textContent = "El GPS necesita una página HTTPS o localhost. Abre esta aplicación desde una dirección segura.";
    return;
  }
  if (!navigator.geolocation) {
    status.textContent = "Este navegador no permite acceder a la ubicación.";
    return;
  }

  bestPosition = null;
  status.textContent = "";
  searching = true;
  saveButton.disabled = true;
  timer = setTimeout(finishSearch, SEARCH_TIME_MS);
  watchId = navigator.geolocation.watchPosition(
    (result) => {
      if (!searching) return;
      const position = {
        latitude: result.coords.latitude,
        longitude: result.coords.longitude,
        accuracy: result.coords.accuracy,
        timestamp: result.timestamp
      };
      if (!validPosition(position)) return;
      if (!bestPosition || position.accuracy < bestPosition.accuracy) bestPosition = position;
      if (bestPosition.accuracy <= TARGET_ACCURACY_METERS) {
        stopSearch();
        savePosition(bestPosition);
      }
    },
    (error) => {
      if (!searching) return;
      if (error.code === 1) {
        stopSearch();
        status.textContent = "Permite el acceso al GPS.";
      } else {
        status.textContent = "No se pudo obtener la ubicación.";
      }
    },
    { enableHighAccuracy: true, maximumAge: 0, timeout: SEARCH_TIME_MS }
  );
});

exportPositionButton.addEventListener("click", async () => {
  if (!savedPosition) return;

  const fileTimestamp = new Date(savedPosition.timestamp).toISOString().replace(/[:.]/g, "-");
  const fileName = `ubicacion-coche-${fileTimestamp}.json`;
  const contents = JSON.stringify({
    format: "mi-coche-ubicacion",
    version: 1,
    ...savedPosition
  }, null, 2);
  const blob = new Blob([contents], { type: "application/json" });
  const file = typeof File === "function"
    ? new File([blob], fileName, { type: "application/json" })
    : null;

  let canShareFile = false;
  if (file && typeof navigator.share === "function" && typeof navigator.canShare === "function") {
    try {
      canShareFile = navigator.canShare({ files: [file] });
    } catch (error) {
      status.textContent = "No se pudo preparar el archivo.";
      return;
    }
  }

  if (canShareFile) {
    try {
      await navigator.share({ files: [file], title: "Ubicación de mi coche" });
      status.textContent = "Elige «Guardar en Archivos» para conservar la copia en el iPhone.";
      return;
    } catch (error) {
      if (error.name === "AbortError") {
        status.textContent = "";
        return;
      }
      status.textContent = "No se pudo compartir el archivo.";
      return;
    }
  }

  const url = URL.createObjectURL(blob);
  const downloadLink = document.createElement("a");
  downloadLink.href = url;
  downloadLink.download = fileName;
  document.body.appendChild(downloadLink);
  downloadLink.click();
  downloadLink.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  status.textContent = "";
});

importPositionButton.addEventListener("click", () => {
  importFileInput.value = "";
  importFileInput.click();
});

importFileInput.addEventListener("change", () => {
  const file = importFileInput.files && importFileInput.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.addEventListener("load", () => {
    try {
      const data = JSON.parse(String(reader.result));
      if (!validPosition(data)) throw new Error("Archivo de ubicación no válido");
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      savedPosition = data;
      showParking(data);
      status.textContent = "";
      lookupAddress(data);
    } catch (error) {
      status.textContent = "No se pudo recuperar el archivo. Elige una copia JSON válida de esta aplicación.";
    }
  });
  reader.addEventListener("error", () => {
    status.textContent = "No se pudo leer el archivo seleccionado.";
  });
  reader.readAsText(file);
});

restoreParking();
