import React, { useState, useEffect, useRef } from "react";
import { MapContainer, TileLayer, Marker, useMapEvents } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// Componente para manejar la ubicación en el mapa
function LocationMarker({ position, setPosition }) {
  const markerRef = useRef(null);

  const map = useMapEvents({
    click(e) {
      setPosition(e.latlng);
    },
  });

  useEffect(() => {
    if (position) {
      map.flyTo(position, map.getZoom());
    }
  }, [position, map]);

  return position === null ? null : (
    <Marker
      position={position}
      ref={markerRef}
      icon={
        new L.Icon({
          iconUrl:
            "https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon.png",
          iconRetinaUrl:
            "https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon-2x.png",
          shadowUrl:
            "https://unpkg.com/leaflet@1.7.1/dist/images/marker-shadow.png",
          iconSize: [25, 41],
          iconAnchor: [12, 41],
        })
      }
    />
  );
}

export default function NewObservationForm({
  categories = [],
  speciesList = [],
}) {
  // Estado para los campos del formulario
  const [formData, setFormData] = useState({
    speciesId: "",
    species: "",
    observationDate: new Date().toISOString().split("T")[0],
    notes: "",
    imageUrl: "",
    isVerified: false,
    height: "",
    diameter: "",
    age: "",
    healthStatus: "bueno",
  });

  const [position, setPosition] = useState(null);
  const [filteredSpecies, setFilteredSpecies] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [imagePreview, setImagePreview] = useState(null);
  const fileInputRef = useRef(null);
  const [useCurrentLocation, setUseCurrentLocation] = useState(false);

  // Filtrar especies por categoría seleccionada
  useEffect(() => {
    if (selectedCategory && selectedCategory !== "") {
      setFilteredSpecies(
        speciesList.filter((species) => species.categoryId === selectedCategory)
      );
    } else {
      setFilteredSpecies(speciesList);
    }
  }, [selectedCategory, speciesList]);

  // Usar geolocalización del navegador
  useEffect(() => {
    if (useCurrentLocation && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setPosition({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          });
        },
        (error) => {
          console.error("Error getting location:", error);
          setErrorMessage(
            "No se pudo obtener tu ubicación. Por favor, marca la ubicación manualmente en el mapa."
          );
          setUseCurrentLocation(false);
        }
      );
    }
  }, [useCurrentLocation]);

  // Manejar cambios en los campos del formulario
  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData({
      ...formData,
      [name]: type === "checkbox" ? checked : value,
    });
  };

  // Manejar cambios en la categoría seleccionada
  const handleCategoryChange = (e) => {
    setSelectedCategory(e.target.value);
    // Limpiar la especie seleccionada cuando cambie la categoría
    setFormData({
      ...formData,
      speciesId: "",
      species: "",
    });
  };

  // Manejar cambios en la especie seleccionada
  const handleSpeciesChange = (e) => {
    const speciesId = e.target.value;
    setFormData({
      ...formData,
      speciesId: speciesId,
      species: speciesId
        ? speciesList.find((s) => s.id === speciesId)?.name || ""
        : "",
    });
  };

  // Manejar cambios en la imagen seleccionada
  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (!file) {
      setImagePreview(null);
      return;
    }

    // Verificar tipo de archivo
    if (!file.type.match("image.*")) {
      setErrorMessage("Por favor, selecciona una imagen válida.");
      return;
    }

    // Verificar tamaño del archivo (5MB máximo)
    if (file.size > 5 * 1024 * 1024) {
      setErrorMessage("La imagen debe ser menor a 5MB.");
      return;
    }

    // Crear vista previa
    const reader = new FileReader();
    reader.onload = () => {
      setImagePreview(reader.result);
    };
    reader.readAsDataURL(file);
  };

  // Manejar cambio en checkbox de usar ubicación actual
  const handleUseCurrentLocationChange = (e) => {
    setUseCurrentLocation(e.target.checked);
  };

  // Enviar formulario
  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMessage("");
    setSuccessMessage("");

    // Validar campos requeridos
    if (!formData.speciesId) {
      setErrorMessage("Por favor, selecciona una especie.");
      setIsLoading(false);
      return;
    }

    if (!position) {
      setErrorMessage("Por favor, marca la ubicación del árbol en el mapa.");
      setIsLoading(false);
      return;
    }

    // Preparar datos para enviar
    const imageFile = fileInputRef.current.files[0];
    const formToSubmit = new FormData();
    formToSubmit.append("speciesId", formData.speciesId);
    formToSubmit.append("observationDate", formData.observationDate);
    formToSubmit.append("latitude", position.lat);
    formToSubmit.append("longitude", position.lng);
    formToSubmit.append("notes", formData.notes);
    formToSubmit.append("isVerified", formData.isVerified);

    // Agregar datos específicos de árboles
    formToSubmit.append("height", formData.height);
    formToSubmit.append("diameter", formData.diameter);
    formToSubmit.append("age", formData.age);
    formToSubmit.append("healthStatus", formData.healthStatus);

    if (imageFile) {
      formToSubmit.append("image", imageFile);
    }

    try {
      // Enviar datos a la API
      const response = await fetch("/api/observations", {
        method: "POST",
        body: formToSubmit,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Error al guardar el árbol");
      }

      // Resetear formulario si fue exitoso
      setFormData({
        speciesId: "",
        species: "",
        observationDate: new Date().toISOString().split("T")[0],
        notes: "",
        imageUrl: "",
        isVerified: false,
        height: "",
        diameter: "",
        age: "",
        healthStatus: "bueno",
      });
      setPosition(null);
      setImagePreview(null);
      setSelectedCategory("");
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      setSuccessMessage("¡Árbol registrado exitosamente!");

      // Opcionalmente redirigir a la página de observaciones después de unos segundos
      setTimeout(() => {
        window.location.href = "/observaciones";
      }, 2000);
    } catch (error) {
      console.error("Error en el envío:", error);
      setErrorMessage(error.message || "Ocurrió un error al guardar el árbol");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="new-observation-form">
      {successMessage && (
        <div className="alert alert-success">{successMessage}</div>
      )}

      {errorMessage && <div className="alert alert-error">{errorMessage}</div>}

      <form onSubmit={handleSubmit}>
        <div className="form-section">
          <h3>Información del Árbol</h3>

          <div className="form-group">
            <label htmlFor="category">Categoría de árbol:</label>
            <select
              id="category"
              name="category"
              value={selectedCategory}
              onChange={handleCategoryChange}
              className="form-control"
            >
              <option value="">-- Selecciona una categoría --</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="speciesId">Especie de árbol:</label>
            <select
              id="speciesId"
              name="speciesId"
              value={formData.speciesId}
              onChange={handleSpeciesChange}
              className="form-control"
              required
            >
              <option value="">-- Selecciona una especie --</option>
              {filteredSpecies.map((species) => (
                <option key={species.id} value={species.id}>
                  {species.name} ({species.scientificName})
                </option>
              ))}
            </select>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="observationDate">Fecha de registro:</label>
              <input
                type="date"
                id="observationDate"
                name="observationDate"
                value={formData.observationDate}
                onChange={handleInputChange}
                className="form-control"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="isVerified">¿Es árbol verificado?</label>
              <div className="checkbox-container">
                <input
                  type="checkbox"
                  id="isVerified"
                  name="isVerified"
                  checked={formData.isVerified}
                  onChange={handleInputChange}
                />
                <span className="checkbox-label">
                  Sí, este es un registro verificado
                </span>
              </div>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="height">Altura aproximada (m):</label>
              <input
                type="number"
                id="height"
                name="height"
                value={formData.height}
                onChange={handleInputChange}
                className="form-control"
                placeholder="Ej: 15"
                min="0"
                step="0.1"
              />
            </div>

            <div className="form-group">
              <label htmlFor="diameter">Diámetro del tronco (cm):</label>
              <input
                type="number"
                id="diameter"
                name="diameter"
                value={formData.diameter}
                onChange={handleInputChange}
                className="form-control"
                placeholder="Ej: 45"
                min="0"
                step="0.1"
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="age">Edad estimada (años):</label>
              <input
                type="number"
                id="age"
                name="age"
                value={formData.age}
                onChange={handleInputChange}
                className="form-control"
                placeholder="Ej: 25"
                min="0"
              />
            </div>

            <div className="form-group">
              <label htmlFor="healthStatus">Estado de salud:</label>
              <select
                id="healthStatus"
                name="healthStatus"
                value={formData.healthStatus}
                onChange={handleInputChange}
                className="form-control"
              >
                <option value="excelente">Excelente</option>
                <option value="bueno">Bueno</option>
                <option value="regular">Regular</option>
                <option value="enfermo">Enfermo</option>
                <option value="riesgo">En riesgo</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="notes">Notas adicionales:</label>
            <textarea
              id="notes"
              name="notes"
              value={formData.notes}
              onChange={handleInputChange}
              className="form-control"
              rows="4"
              placeholder="Describe características particulares del árbol, su entorno, amenazas observadas, etc."
            ></textarea>
          </div>
        </div>

        <div className="form-section">
          <h3>Ubicación del Árbol</h3>

          <div className="form-group">
            <div className="checkbox-container">
              <input
                type="checkbox"
                id="useCurrentLocation"
                checked={useCurrentLocation}
                onChange={handleUseCurrentLocationChange}
              />
              <span className="checkbox-label">Usar mi ubicación actual</span>
            </div>
          </div>

          <div className="map-container">
            <p className="map-instruction">
              Haz clic en el mapa para marcar la ubicación exacta del árbol
            </p>

            <MapContainer
              center={[4.6097, -74.0817]} // Coordenadas por defecto (Bogotá)
              zoom={13}
              style={{ height: "400px", width: "100%" }}
            >
              <TileLayer
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              />
              <LocationMarker position={position} setPosition={setPosition} />
            </MapContainer>

            {position && (
              <div className="coordinates-display">
                <p>
                  <strong>Latitud:</strong> {position.lat.toFixed(6)},&nbsp;
                  <strong>Longitud:</strong> {position.lng.toFixed(6)}
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="form-section">
          <h3>Fotografía del Árbol</h3>

          <div className="form-group">
            <label htmlFor="image">Sube una foto del árbol:</label>
            <input
              type="file"
              id="image"
              name="image"
              accept="image/*"
              onChange={handleImageChange}
              ref={fileInputRef}
              className="form-control"
            />
            <p className="form-hint">
              Sube una foto clara del árbol. Máximo 5MB. Formatos aceptados:
              JPG, PNG.
            </p>
          </div>

          {imagePreview && (
            <div className="image-preview">
              <img src={imagePreview} alt="Vista previa" />
            </div>
          )}
        </div>

        <div className="form-actions">
          <button
            type="submit"
            className="btn btn-primary"
            disabled={isLoading}
          >
            {isLoading ? "Guardando..." : "Registrar Árbol"}
          </button>
        </div>
      </form>

      <style jsx>{`
        .new-observation-form {
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto,
            Oxygen, Ubuntu, Cantarell, "Open Sans", "Helvetica Neue", sans-serif;
        }

        .form-section {
          margin-bottom: 2rem;
          padding: 1.5rem;
          background-color: #f9f9f9;
          border-radius: 8px;
        }

        .form-section h3 {
          margin-top: 0;
          margin-bottom: 1.5rem;
          font-size: 1.3rem;
          color: var(--color-primary, #2e7d32);
          border-bottom: 2px solid var(--color-primary, #2e7d32);
          padding-bottom: 0.5rem;
        }

        .form-group {
          margin-bottom: 1.2rem;
        }

        .form-row {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
          gap: 1rem;
        }

        label {
          display: block;
          margin-bottom: 0.5rem;
          font-weight: 500;
        }

        .form-control {
          width: 100%;
          padding: 0.8rem;
          border: 1px solid #ddd;
          border-radius: 4px;
          font-size: 1rem;
        }

        textarea.form-control {
          resize: vertical;
        }

        .checkbox-container {
          display: flex;
          align-items: center;
          gap: 0.5rem;
        }

        .checkbox-label {
          font-size: 0.95rem;
        }

        .map-container {
          margin-top: 1rem;
        }

        .map-instruction {
          margin-bottom: 0.5rem;
          font-size: 0.9rem;
          color: #666;
        }

        .coordinates-display {
          margin-top: 0.5rem;
          background-color: #eaf5ea;
          padding: 0.5rem;
          border-radius: 4px;
          font-size: 0.9rem;
        }

        .image-preview {
          margin-top: 1rem;
          border: 1px solid #ddd;
          border-radius: 4px;
          overflow: hidden;
          max-width: 300px;
        }

        .image-preview img {
          width: 100%;
          height: auto;
          display: block;
        }

        .form-hint {
          margin-top: 0.3rem;
          font-size: 0.85rem;
          color: #666;
        }

        .form-actions {
          margin-top: 2rem;
          display: flex;
          justify-content: flex-end;
        }

        .btn {
          padding: 0.8rem 1.5rem;
          font-size: 1rem;
          border: none;
          border-radius: 4px;
          cursor: pointer;
          font-weight: 500;
          transition: background-color 0.2s;
        }

        .btn-primary {
          background-color: var(--color-primary, #2e7d32);
          color: white;
        }

        .btn-primary:hover {
          background-color: #1b5e20;
        }

        .btn:disabled {
          opacity: 0.7;
          cursor: not-allowed;
        }

        .alert {
          padding: 1rem;
          border-radius: 4px;
          margin-bottom: 1.5rem;
        }

        .alert-success {
          background-color: #e8f5e9;
          color: #2e7d32;
          border: 1px solid #c8e6c9;
        }

        .alert-error {
          background-color: #ffebee;
          color: #c62828;
          border: 1px solid #ffcdd2;
        }
      `}</style>
    </div>
  );
}
