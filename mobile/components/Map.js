import Constants from "expo-constants";
import * as Location from "expo-location";
import { useCallback, useEffect, useRef, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import MapView, { Marker } from "react-native-maps";
import { WebView } from "react-native-webview";
import { buildOpenStreetMapHtml } from "../utils/openStreetMapHtml.js";

const FALLBACK_COORDINATES = { latitude: -19.55, longitude: -42.64 };

const parseCoordinates = (latitude, longitude) => {
  if (
    latitude === null ||
    latitude === undefined ||
    latitude === "" ||
    longitude === null ||
    longitude === undefined ||
    longitude === ""
  ) {
    return null;
  }
  const parsedLatitude = Number(latitude);
  const parsedLongitude = Number(longitude);
  if (
    !Number.isFinite(parsedLatitude) ||
    !Number.isFinite(parsedLongitude) ||
    Math.abs(parsedLatitude) > 90 ||
    Math.abs(parsedLongitude) > 180
  ) {
    return null;
  }
  return { latitude: parsedLatitude, longitude: parsedLongitude };
};

function Map({ onSelectLocation, latitude, longitude, style, ...props }) {
  const googleMapsEnabled =
    Constants.expoConfig?.extra?.googleMapsEnabled === true;
  const webViewRef = useRef(null);
  const unavailableTimerRef = useRef(null);
  const onSelectLocationRef = useRef(onSelectLocation);
  const [markerPosition, setMarkerPosition] = useState(
    () =>
      parseCoordinates(latitude, longitude) || {
        ...FALLBACK_COORDINATES,
      }
  );
  const [tilesUnavailable, setTilesUnavailable] = useState(false);
  const [webViewFailed, setWebViewFailed] = useState(false);
  const [mapHtml] = useState(() =>
    buildOpenStreetMapHtml(
      parseCoordinates(latitude, longitude) || FALLBACK_COORDINATES
    )
  );

  useEffect(() => {
    onSelectLocationRef.current = onSelectLocation;
  }, [onSelectLocation]);

  useEffect(() => {
    const suppliedCoordinates = parseCoordinates(latitude, longitude);
    if (suppliedCoordinates) {
      setMarkerPosition(suppliedCoordinates);
      return;
    }

    // Read-only maps should render immediately and should not request GPS access.
    if (!onSelectLocationRef.current) return;

    let active = true;
    const loadCurrentLocation = async () => {
      try {
        const permission = await Location.requestForegroundPermissionsAsync();
        if (!active || permission.status !== "granted") return;

        const location = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        if (!active) return;

        const coordinates = {
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
        };
        setMarkerPosition(coordinates);
        onSelectLocationRef.current?.([
          coordinates.latitude,
          coordinates.longitude,
        ]);
      } catch (error) {
        console.warn("[Map] Localização atual indisponível:", error.message);
      }
    };

    loadCurrentLocation();
    return () => {
      active = false;
    };
  }, [latitude, longitude]);

  const selectLocation = useCallback((coordinates) => {
    const parsed = parseCoordinates(coordinates.latitude, coordinates.longitude);
    if (!parsed) return;
    setMarkerPosition(parsed);
    onSelectLocationRef.current?.([parsed.latitude, parsed.longitude]);
  }, []);

  useEffect(() => {
    webViewRef.current?.injectJavaScript(
      `window.setMapMarker?.(${markerPosition.latitude}, ${markerPosition.longitude}); true;`
    );
  }, [markerPosition]);

  useEffect(() => {
    unavailableTimerRef.current = setTimeout(() => {
      setTilesUnavailable(true);
    }, 8000);
    return () => clearTimeout(unavailableTimerRef.current);
  }, []);

  const handleWebMessage = (event) => {
    try {
      const message = JSON.parse(event.nativeEvent.data);
      if (message.type === "select") {
        selectLocation(message);
      } else if (message.type === "tiles-unavailable") {
        clearTimeout(unavailableTimerRef.current);
        setTilesUnavailable(true);
      } else if (message.type === "tiles-available") {
        clearTimeout(unavailableTimerRef.current);
        setTilesUnavailable(false);
      }
    } catch (error) {
      console.warn("[Map] Mensagem inválida recebida do mapa:", error.message);
    }
  };

  if (googleMapsEnabled) {
    return (
      <MapView
        style={[styles.map, style]}
        region={{
          ...markerPosition,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        }}
        onPress={(event) => selectLocation(event.nativeEvent.coordinate)}
        {...props}
      >
        <Marker
          coordinate={markerPosition}
          draggable={Boolean(onSelectLocation)}
          onDragEnd={(event) => selectLocation(event.nativeEvent.coordinate)}
        />
      </MapView>
    );
  }

  if (webViewFailed) {
    return (
      <View style={[styles.unavailable, style]}>
        <Text style={styles.unavailableText}>
          Mapa sem conexão. Localização salva: {markerPosition.latitude.toFixed(5)}, {markerPosition.longitude.toFixed(5)}
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.webMapContainer, style]}>
      <WebView
        ref={webViewRef}
        source={{ html: mapHtml, baseUrl: "https://openfreemap.org" }}
        style={styles.webMap}
        javaScriptEnabled
        domStorageEnabled
        originWhitelist={["*"]}
        onMessage={handleWebMessage}
        onLoadEnd={() => {
          webViewRef.current?.injectJavaScript(
            `window.setMapMarker?.(${markerPosition.latitude}, ${markerPosition.longitude}); true;`
          );
          // The map script reports tile availability separately.
        }}
        onError={() => {
          clearTimeout(unavailableTimerRef.current);
          setWebViewFailed(true);
        }}
        scrollEnabled={false}
        nestedScrollEnabled
      />
      {tilesUnavailable && (
        <View pointerEvents="none" style={styles.offlineNotice}>
          <Text style={styles.unavailableText}>
            Mapa offline. As coordenadas continuam salvas.
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  map: {
    width: "100%",
    height: 200,
  },
  webMapContainer: {
    width: "100%",
    height: 200,
    overflow: "hidden",
    borderRadius: 8,
    backgroundColor: "#e5e7eb",
  },
  webMap: {
    flex: 1,
    backgroundColor: "#e5e7eb",
  },
  offlineNotice: {
    position: "absolute",
    left: 8,
    right: 8,
    bottom: 8,
    padding: 8,
    borderRadius: 6,
    backgroundColor: "rgba(255,255,255,0.92)",
  },
  unavailable: {
    width: "100%",
    height: 200,
    justifyContent: "center",
    alignItems: "center",
    padding: 16,
    borderRadius: 8,
    backgroundColor: "#f3f4f6",
  },
  unavailableText: {
    color: "#4b5563",
    fontSize: 14,
    textAlign: "center",
  },
});

export default Map;
