"use strict";

const STORAGE_KEY = "mi-coche-ubicacion";
const TARGET_ACCURACY_METERS = 10;
const SEARCH_TIME_MS = 25000;

const saveButton = document.getElementById("save");
const saveAnywayButton = document.getElementById("save-anyway");
const cancelButton = document.getElementById("cancel");
const directions = document.getElementById("directions");
const exportPositionButton = document.getElementById("export-position");
const importPositionButton = document.getElementById("import-position");
const importFileInput = document.getElementById("import-file");
const status = document.getElementById("status");
const parking = document.getElementById("parking");
const parkingLabel = document.getElementById("parking-label");
const parkingSummary = document.getElementById("parking-summary");
const parkingDetails = document.getElementById("parking-details");

let watchId = null;
let timer = null;
let bestPosition = null;
let searching = false;
let savedPosition = null;

function validPosition(position) {
  return position && Number.isFinite(position.latitude) && Math.abs(position.latitude) <= 90 &&
    Number.isFinite(position.longitude) && Math.abs(position.longitude) <= 180 &&
    Number.isFinite(position.accuracy) && position.accuracy >= 0 &&
    Number.isFinite(position.timestamp) && !Number.isNaN(new Date(position.timestamp).getTime());
}

function showParking(position) {
  parking.classList.remove("empty");
  exportPositionButton.hidden = false;
  parkingLabel.textContent = "UBICACIÓN GUARDADA";
  parkingSummary.textContent = `Aparcado el ${new Intl.DateTimeFormat("es-ES", {
    dateStyle: "long", timeStyle: "short"
  }).format(new Date(position.timestamp))}`;
  parkingDetails.textContent = `Precisión estimada: ±${Math.ceil(position.accuracy)} m · ${position.latitude.toFixed(6)}, ${position.longitude.toFixed(6)}`;
  parkingDetails.hidden = false;
  directions.href = `https://www.google.com/maps/dir/?api=1&destination=${position.latitude},${position.longitude}&travelmode=walking`;
  directions.hidden = false;
}

function restoreParking() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return;
    const position = JSON.parse(stored);
    if (!validPosition(position)) throw new Error("Ubicación guardada no válida");
    savedPosition = position;
    showParking(position);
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
  cancelButton.hidden = true;
}

function savePosition(position) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(position));
    savedPosition = position;
    showParking(position);
    bestPosition = null;
    saveAnywayButton.hidden = true;
    status.textContent = "Ubicación guardada en este dispositivo.";
  } catch (error) {
    status.textContent = "No se ha podido guardar la ubicación. Comprueba que el navegador permite almacenar datos.";
  }
}

function finishSearch() {
  if (!searching) return;
  stopSearch();
  if (bestPosition) {
    status.textContent = `La mejor precisión obtenida es ±${Math.ceil(bestPosition.accuracy)} m. Puede estar lejos del coche; vuelve a intentarlo al aire libre o guarda esta ubicación igualmente.`;
    saveAnywayButton.hidden = false;
  } else {
    status.textContent = "No se ha podido obtener una ubicación. Comprueba el GPS e inténtalo de nuevo al aire libre.";
  }
}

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
  saveAnywayButton.hidden = true;
  searching = true;
  saveButton.disabled = true;
  cancelButton.hidden = false;
  status.textContent = "Buscando una ubicación precisa… Mantén la aplicación abierta.";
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
      } else {
        status.textContent = `Buscando más precisión… La mejor señal es ±${Math.ceil(bestPosition.accuracy)} m.`;
      }
    },
    (error) => {
      if (!searching) return;
      if (error.code === 1) {
        stopSearch();
        status.textContent = "Permiso de ubicación denegado. Actívalo para esta página en los ajustes del navegador y vuelve a intentarlo.";
      } else {
        status.textContent = "Buscando señal GPS… Mantén la aplicación abierta y, si puedes, sal al exterior.";
      }
    },
    { enableHighAccuracy: true, maximumAge: 0, timeout: SEARCH_TIME_MS }
  );
});

cancelButton.addEventListener("click", () => {
  stopSearch();
  bestPosition = null;
  status.textContent = "Búsqueda cancelada. La ubicación anterior no ha cambiado.";
});

saveAnywayButton.addEventListener("click", () => {
  if (bestPosition) savePosition(bestPosition);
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
      canShareFile = false;
    }
  }

  if (canShareFile) {
    try {
      await navigator.share({ files: [file], title: "Ubicación de mi coche" });
      status.textContent = "Elige «Guardar en Archivos» para conservar la copia en el iPhone.";
      return;
    } catch (error) {
      if (error.name === "AbortError") {
        status.textContent = "No se creó el archivo. La ubicación sigue guardada en Safari.";
        return;
      }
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
  status.textContent = "Archivo descargado. Ábrelo desde Descargas y guárdalo en Archivos.";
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
      status.textContent = "Ubicación recuperada y guardada en este navegador.";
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
