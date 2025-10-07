import React, { useState, useEffect } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  useMapEvents,
} from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";

// Arreglar el problema de íconos de Leaflet en React
import icon from "leaflet/dist/images/marker-icon.png";
import iconShadow from "leaflet/dist/images/marker-shadow.png";

let DefaultIcon = L.icon({
  iconUrl: icon,
  shadowUrl: iconShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
});

L.Marker.prototype.options.icon = DefaultIcon;

// Componente para localizar la ubicación del usuario
function LocationMarker({ onLocationFound }) {
  const [position, setPosition] = useState(null);

  const map = useMapEvents({
    click(e) {
      const { lat, lng } = e.latlng;
      setPosition({ lat, lng });
      onLocationFound && onLocationFound({ lat, lng });
    },
    locationfound(e) {
      const { lat, lng } = e.latlng;
      setPosition({ lat, lng });
      map.flyTo(e.latlng, map.getZoom());
      onLocationFound && onLocationFound({ lat, lng });
    },
  });

  // Botón para obtener la ubicación actual
  useEffect(() => {
    const locationButton = L.control({ position: "topleft" });

    locationButton.onAdd = () => {
      const div = L.DomUtil.create("div", "leaflet-bar leaflet-control");
      div.innerHTML = `<a href="#" title="Mi ubicación" style="display:flex; align-items:center; justify-content:center; width:30px; height:30px; background:white; text-decoration:none;">
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
          <path d="M8 0a.5.5 0 0 1 .5.5v.518A7 7 0 0 1 14.982 7.5h.518a.5.5 0 0 1 0 1h-.518A7 7 0 0 1 8.5 14.982v.518a.5.5 0 0 1-1 0v-.518A7 7 0 0 1 1.018 8.5H.5a.5.5 0 0 1 0-1h.518A7 7 0 0 1 7.5 1.018V.5A.5.5 0 0 1 8 0zm0 2a6 6 0 1 0 0 12A6 6 0 0 0 8 2z"/>
          <path d="M8 5a3 3 0 1 1 0 6 3 3 0 0 1 0-6z"/>
        </svg>
      </a>`;

      div.onclick = () => {
        map.locate({ setView: true, maxZoom: 16 });
        return false;
      };

      return div;
    };

    locationButton.addTo(map);

    return () => {
      locationButton.remove();
    };
  }, [map]);

  return position === null ? null : (
    <Marker position={position}>
      <Popup>¡Estás aquí!</Popup>
    </Marker>
  );
}

// Componente principal del mapa
export default function MapComponent({
  center = [4.570868, -74.297333], // Colombia como centro predeterminado
  zoom = 5,
  markers = [],
  onLocationSelect = null,
  readOnly = false,
}) {
  const [selectedPosition, setSelectedPosition] = useState(null);

  const handleLocationFound = (location) => {
    setSelectedPosition(location);
    if (onLocationSelect) {
      onLocationSelect(location);
    }
  };

  return (
    <div className="map-container" style={{ height: "500px", width: "100%" }}>
      <link
        rel="stylesheet"
        href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"
      />
      <MapContainer
        center={center}
        zoom={zoom}
        style={{ height: "100%", width: "100%" }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {/* Marcadores existentes de especies */}
        {markers.map((marker, idx) => (
          <Marker
            key={idx}
            position={[marker.latitude, marker.longitude]}
            icon={
              marker.verified
                ? L.icon({
                    ...DefaultIcon.options,
                    iconUrl: "/images/verified-marker.png",
                  })
                : DefaultIcon
            }
          >
            <Popup>
              <div>
                <h3>{marker.species?.scientificName || "Especie"}</h3>
                {marker.species?.commonName && (
                  <p>Nombre común: {marker.species.commonName}</p>
                )}
                <p>
                  Observado el:{" "}
                  {new Date(marker.createdAt).toLocaleDateString()}
                </p>
                {marker.comments && <p>{marker.comments}</p>}
                {marker.imageUrl && (
                  <img
                    src={marker.imageUrl}
                    alt="Imagen de la especie"
                    style={{ maxWidth: "100%", maxHeight: "150px" }}
                  />
                )}
                {marker.verified && <p className="verified">✅ Verificado</p>}
              </div>
            </Popup>
          </Marker>
        ))}

        {/* Permitir seleccionar ubicación solo si no es de solo lectura */}
        {!readOnly && <LocationMarker onLocationFound={handleLocationFound} />}

        {/* Marcador de la posición seleccionada */}
        {selectedPosition && !readOnly && (
          <Marker position={[selectedPosition.lat, selectedPosition.lng]}>
            <Popup>Ubicación seleccionada</Popup>
          </Marker>
        )}
      </MapContainer>

      {selectedPosition && !readOnly && (
        <div className="selected-coordinates">
          <p>
            Coordenadas seleccionadas: {selectedPosition.lat.toFixed(6)},{" "}
            {selectedPosition.lng.toFixed(6)}
          </p>
        </div>
      )}
    </div>
  );
}
