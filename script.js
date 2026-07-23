"use strict";

// =====================================================
// 1. CREAR EL MAPA
// =====================================================

const map = L.map("map");

// =====================================================
// 2. MAPAS BASE
// =====================================================

const osm = L.tileLayer(
    "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
    {
        maxZoom: 19,
        attribution: "&copy; OpenStreetMap"
    }
);

const esri = L.tileLayer(
    "https://server.arcgisonline.com/ArcGIS/rest/services/" +
    "World_Imagery/MapServer/tile/{z}/{y}/{x}",
    {
        maxZoom: 19,
        attribution: "Esri World Imagery"
    }
);

// Mostrar OpenStreetMap al iniciar
osm.addTo(map);

// =====================================================
// 3. RUTA DE LOS GEOJSON
// =====================================================

// Se usa dos veces capas_geojson porque así aparece
// actualmente la estructura del proyecto.
const carpetaDatos = "capas_geojson/capas_geojson/";

// =====================================================
// 4. OBJETOS PARA EL CONTROL DE CAPAS
// =====================================================

const mapasBase = {
    "OpenStreetMap": osm,
    "Satélite ESRI": esri
};

const capasTematicas = {};

// =====================================================
// 5. FUNCIÓN GENERAL PARA CARGAR CAPAS
// =====================================================

function cargarGeoJSON(
    nombre,
    archivo,
    estilo,
    visibleInicialmente
) {

    return fetch(carpetaDatos + archivo)

        .then(function (response) {

            if (!response.ok) {
                throw new Error(
                    "No se pudo cargar " + archivo
                );
            }

            return response.json();
        })

        .then(function (datos) {

            const capa = L.geoJSON(datos, {

                style: estilo,

                onEachFeature: function (feature, layer) {

                    let contenido =
                        "<strong>" + nombre + "</strong><br>";

                    if (feature.properties) {

                        Object.keys(feature.properties)
                            .forEach(function (campo) {

                                const valor =
                                    feature.properties[campo];

                                if (
                                    valor !== null &&
                                    valor !== undefined &&
                                    valor !== ""
                                ) {
                                    contenido +=
                                        "<strong>" +
                                        campo +
                                        ":</strong> " +
                                        valor +
                                        "<br>";
                                }
                            });
                    }

                    layer.bindPopup(contenido);
                }
            });

            capasTematicas[nombre] = capa;

            if (visibleInicialmente) {
                capa.addTo(map);
            }

            return capa;
        })

        .catch(function (error) {

            console.error(
                "Error al cargar " + nombre + ":",
                error
            );

            return null;
        });
}

// =====================================================
// 6. FUNCIÓN PARA IDENTIFICAR EL VALOR DE APTITUD
// =====================================================

function obtenerValorAptitud(feature) {

    const propiedades = feature.properties || {};

    return (
        propiedades.Value ??
        propiedades.VALUE ??
        propiedades.Valor ??
        propiedades.VALOR ??
        propiedades.gridcode ??
        propiedades.GRIDCODE ??
        propiedades.RASTERVALU ??
        propiedades.Clase ??
        propiedades.CLASE ??
        propiedades.Aptitud ??
        propiedades.APTITUD
    );
}

// =====================================================
// 7. FUNCIÓN DE COLORES PARA APTITUD
// =====================================================

function colorAptitud(valor) {

    const numero = Number(valor);

    if (numero === 5) {
        return "#1a9850";
    }

    if (numero === 4) {
        return "#91cf60";
    }

    if (numero === 3) {
        return "#ffffbf";
    }

    if (numero === 2) {
        return "#fc8d59";
    }

    if (numero === 1) {
        return "#d73027";
    }

    const texto = String(valor || "")
        .toLowerCase()
        .trim();

    if (texto.includes("muy alta")) {
        return "#1a9850";
    }

    if (texto === "alta") {
        return "#91cf60";
    }

    if (texto.includes("media")) {
        return "#ffffbf";
    }

    if (texto === "baja") {
        return "#fc8d59";
    }

    if (
        texto.includes("muy baja") ||
        texto.includes("no apta")
    ) {
        return "#d73027";
    }

    return "#bdbdbd";
}

// =====================================================
// 8. CAPAS TEMÁTICAS
// =====================================================

// -----------------------
// LÍMITE VEREDAL
// -----------------------

const promesaLimite = cargarGeoJSON(
    "Límite Veredal",
    "Limite_Veredal.geojson",
    {
        color: "#ff0000",
        weight: 3,
        fillColor: "#fff7bc",
        fillOpacity: 0.20
    },
    true
);

// -----------------------
// DRENAJES
// -----------------------

const promesaDrenajes = cargarGeoJSON(
    "Drenajes",
    "Drenajes.geojson",
    {
        color: "#0066ff",
        weight: 2,
        opacity: 1
    },
    true
);

// -----------------------
// VÍAS
// -----------------------

const promesaVias = cargarGeoJSON(
    "Vías",
    "Vias.geojson",
    {
        color: "#222222",
        weight: 2,
        opacity: 0.9
    },
    false
);

// -----------------------
// CURVAS DE NIVEL
// -----------------------

const promesaCurvas = cargarGeoJSON(
    "Curvas de nivel",
    "Curvas_nivel.geojson",
    {
        color: "#8b4513",
        weight: 1,
        opacity: 0.65
    },
    false
);

// -----------------------
// COBERTURAS
// -----------------------

const promesaCoberturas = cargarGeoJSON(
    "Coberturas",
    "Coberturas.geojson",
    {
        color: "#2e7d32",
        weight: 1,
        fillColor: "#66bb6a",
        fillOpacity: 0.45
    },
    false
);

// =====================================================
// 9. CAPA DE APTITUD
// =====================================================

const promesaAptitud = fetch(
    carpetaDatos + "Aptitud.geojson"
)

    .then(function (response) {

        if (!response.ok) {
            throw new Error(
                "No se pudo cargar Aptitud.geojson"
            );
        }

        return response.json();
    })

    .then(function (datos) {

        const capaAptitud = L.geoJSON(datos, {

            style: function (feature) {

                const valor =
                    obtenerValorAptitud(feature);

                const color =
                    colorAptitud(valor);

                return {
                    color: color,
                    weight: 0.35,
                    opacity: 0.85,
                    fillColor: color,
                    fillOpacity: 0.75
                };
            },

            onEachFeature: function (feature, layer) {

                const valor =
                    obtenerValorAptitud(feature);

                let categoria =
                    "Sin clasificar";

                if (Number(valor) === 5) {
                    categoria = "Muy alta";
                }

                if (Number(valor) === 4) {
                    categoria = "Alta";
                }

                if (Number(valor) === 3) {
                    categoria = "Media";
                }

                if (Number(valor) === 2) {
                    categoria = "Baja";
                }

                if (Number(valor) === 1) {
                    categoria = "Muy baja";
                }

                layer.bindPopup(
                    "<strong>Aptitud hídrica</strong><br>" +
                    "<strong>Valor:</strong> " +
                    valor +
                    "<br>" +
                    "<strong>Categoría:</strong> " +
                    categoria
                );
            }
        });

        capasTematicas["Aptitud"] =
            capaAptitud;

        return capaAptitud;
    })

    .catch(function (error) {

        console.error(
            "Error al cargar Aptitud:",
            error
        );

        return null;
    });

// =====================================================
// 10. ESPERAR A QUE TODAS LAS CAPAS CARGUEN
// =====================================================

Promise.all([
    promesaLimite,
    promesaDrenajes,
    promesaVias,
    promesaCurvas,
    promesaCoberturas,
    promesaAptitud
])

    .then(function (capas) {

        const limite = capas[0];

        if (limite) {

            const extension =
                limite.getBounds();

            if (extension.isValid()) {
                map.fitBounds(extension);
            }
        }

        L.control.layers(
            mapasBase,
            capasTematicas,
            {
                collapsed: false
            }
        ).addTo(map);
    });

// =====================================================
// 11. ESCALA GRÁFICA
// =====================================================

L.control.scale({
    metric: true,
    imperial: false,
    position: "bottomleft"
}).addTo(map);

// =====================================================
// 12. LEYENDA DE APTITUD
// =====================================================

const leyendaAptitud = L.control({
    position: "bottomright"
});

leyendaAptitud.onAdd = function () {

    const div = L.DomUtil.create(
        "div",
        "leyenda-aptitud"
    );

    div.innerHTML =
        "<h4>Aptitud hídrica</h4>" +

        '<div><span style="background:#1a9850"></span>Muy alta</div>' +

        '<div><span style="background:#91cf60"></span>Alta</div>' +

        '<div><span style="background:#ffffbf"></span>Media</div>' +

        '<div><span style="background:#fc8d59"></span>Baja</div>' +

        '<div><span style="background:#d73027"></span>Muy baja</div>';

    return div;
};

leyendaAptitud.addTo(map);

// =====================================================
// 13. MOSTRAR U OCULTAR LEYENDA SEGÚN LA CAPA
// =====================================================

map.on("overlayadd", function (evento) {

    if (
        evento.name === "Aptitud" &&
        !document.querySelector(
            ".leyenda-aptitud"
        )
    ) {
        leyendaAptitud.addTo(map);
    }
});

map.on("overlayremove", function (evento) {

    if (evento.name === "Aptitud") {

        map.removeControl(
            leyendaAptitud
        );
    }
});