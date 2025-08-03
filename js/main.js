const map = L.map("map", {
  zoomControl: false,
  maxZoom: 28,
  minZoom: 1,
}).fitBounds([
  [0.40866304103838047, -82.0405699842106],
  [9.180072997316087, -69.5479558040575],
]);

new L.Hash(map);
map.attributionControl.setPrefix(
  '<a href="https://github.com/tomchadwin/qgis2web" target="_blank">qgis2web</a> &middot; <a href="https://leafletjs.com">Leaflet</a> &middot; <a href="https://qgis.org">QGIS</a>'
);

const autolinker = new Autolinker({ truncate: { length: 30, location: "smart" } });

// Helpers
function removeEmptyRowsFromPopupContent(content, feature) {
  const tempDiv = document.createElement("div");
  tempDiv.innerHTML = content;
  tempDiv.querySelectorAll("tr").forEach((row) => {
    const td = row.querySelector("td.visible-with-data");
    const key = td?.id || "";
    if (td && !feature.properties[key]) {
      row.remove();
    }
  });
  return tempDiv.innerHTML;
}

function addClassToPopupIfMedia(content, popup) {
  const tempDiv = document.createElement("div");
  tempDiv.innerHTML = content;
  if (tempDiv.querySelector("td img")) {
    popup._contentNode.classList.add("media");
    setTimeout(() => popup.update(), 10);
  } else {
    popup._contentNode.classList.remove("media");
  }
}

// Controles
function addControls() {
  L.control.zoom({ position: "topleft" }).addTo(map);
  L.control.locate({ locateOptions: { maxZoom: 19 } }).addTo(map);

  const measure = new L.Control.Measure({
    position: "topleft",
    primaryLengthUnit: "meters",
    secondaryLengthUnit: "kilometers",
    primaryAreaUnit: "sqmeters",
    secondaryAreaUnit: "hectares",
  }).addTo(map);

  document.querySelector(".leaflet-control-measure-toggle").innerHTML = "";
  document.querySelector(".leaflet-control-measure-toggle").classList.add("fas", "fa-ruler");

  const title = L.control({ position: "topright" });
  title.onAdd = function () {
    this._div = L.DomUtil.create("div", "info");
    this._div.innerHTML = "<h2>Mapa OYM</h2>";
    return this._div;
  };
  title.addTo(map);

  const abstract = L.control({ position: "bottomleft" });
  abstract.onAdd = function () {
    this._div = L.DomUtil.create("div", "leaflet-control abstractUncollapsed");
    this._div.id = "abstract";
    this._div.innerHTML = "Visualización del proyecto UT IGGA-GEOCAM";
    return this._div;
  };
  abstract.addTo(map);
}

// Capas base
function addBaseLayers() {
  map.createPane("pane_CartoPositron_0");
  map.getPane("pane_CartoPositron_0").style.zIndex = 400;

  return L.tileLayer("https://cartodb-basemaps-a.global.ssl.fastly.net/light_all/{z}/{x}/{y}.png", {
    pane: "pane_CartoPositron_0",
    opacity: 1.0,
    attribution: "",
    minZoom: 1,
    maxZoom: 28,
    maxNativeZoom: 18,
  }).addTo(map);
}

// Capas vectoriales
function createGeoJsonLayer(data, options) {
  const layer = new L.geoJson(data, options);
  map.addLayer(layer);
  return layer;
}

// Popups
function popupDepartamento(feature, layer) {
  let html = `<table>
    <tr><th scope="row">NOM_DPTO</th><td>${autolinker.link(feature.properties.NOM_DPTO || "")}</td></tr>
  </table>`;

  const content = removeEmptyRowsFromPopupContent(html, feature);
  layer.on("popupopen", (e) => addClassToPopupIfMedia(content, e.popup));
  layer.bindPopup(content, { maxHeight: 400 });
}

function popupLineas(feature, layer) {
  let html = `<table>
    <tr><th scope="row">Tension</th><td>${autolinker.link(feature.properties.Tension || "")}</td></tr>
    <tr><th scope="row">Nombre Largo</th><td>${autolinker.link(feature.properties.Nombre_Lar || "")}</td></tr>
    <tr><th scope="row">UBITEC</th><td>${autolinker.link(feature.properties.UBITEC || "")}</td></tr>
  </table>`;

  const content = removeEmptyRowsFromPopupContent(html, feature);
  layer.on("popupopen", (e) => addClassToPopupIfMedia(content, e.popup));
  layer.bindPopup(content, { maxHeight: 400 });
}

// Estilos
function estiloDepartamento() {
  return {
    pane: "pane_Departamento_Magna_1",
    color: "rgba(35,35,35,1.0)",
    weight: 1,
    fillOpacity: 0,
    interactive: true,
  };
}

function estiloLineasISA() {
  return {
    pane: "pane_LineasISA_2",
    color: "rgba(225,102,219,1.0)",
    dashArray: "12.0,6.0",
    weight: 3,
    fillOpacity: 0,
    interactive: true,
  };
}

// Leyenda y etiquetas
function addLayerTree(layers) {
  const overlaysTree = [
    { label: "<b>OYM</b>", selectAllCheckbox: true, children: [{ label: "Lineas ISA", layer: layers.lineas }] },
    { label: "<b>ADMINISTRATIVO</b>", selectAllCheckbox: true, children: [{ label: "Departamento", layer: layers.depto }] },
    { label: "<b>IMAGENES SATELITALES</b>", selectAllCheckbox: true, children: [{ label: "Carto Positron", layer: layers.base }] },
  ];

  L.control.layers.tree(null, overlaysTree, { collapsed: true }).addTo(map);
}

// Inicialización
function init() {
  addControls();
  const base = addBaseLayers();

  map.createPane("pane_Departamento_Magna_1").style.zIndex = 401;
  const depto = createGeoJsonLayer(json_Departamento_Magna_1, {
    pane: "pane_Departamento_Magna_1",
    onEachFeature: popupDepartamento,
    style: estiloDepartamento,
  });

  map.createPane("pane_LineasISA_2").style.zIndex = 402;
  const lineas = createGeoJsonLayer(json_LineasISA_2, {
    pane: "pane_LineasISA_2",
    onEachFeature: popupLineas,
    style: estiloLineasISA,
  });

  // Mostrar/ocultar por zoom
  map.on("zoomend", () => {
    if (map.getZoom() >= 6 && map.getZoom() <= 19) {
      map.addLayer(lineas);
    } else {
      map.removeLayer(lineas);
    }
  });

// Etiquetas alineadas con las líneas ISA (curvas y por zoom)
function actualizarEtiquetasLineas() {
  const zoom = map.getZoom();

  lineas.eachLayer((layer) => {
    // Siempre borra cualquier etiqueta anterior
    layer.setText(null);

    const label = layer.feature.properties.Nombre_Lar || "";
    if (zoom >= 10 && label) {
      layer.setText(label, {
        repeat: false,
        center: true,
        offset: 12,
        orientation: 'along', // <- fuerza a mantenerse derecho
        attributes: {
          fill: "#9a2488",
          "font-size": "11px",
          "font-weight": "bold",
        },
      });
    } else {
      layer.setText(null);
    }
  });
}

// Ejecutar al inicio y cuando se haga zoom
actualizarEtiquetasLineas();
map.on("zoomend", actualizarEtiquetasLineas);


  addLayerTree({ base, depto, lineas });
}

init();
