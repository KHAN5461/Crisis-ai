/**
 * Geocoding utility with caching to prevent redundant requests to Nominatim API.
 */

const geocodeCache = new Map<string, string>();

/**
 * Reverse geocodes coordinates to a display address.
 * Uses a local cache to speed up repeated lookups for the same location.
 */
export const reverseGeocode = async (lat: number, lon: number): Promise<string> => {
  // Use 6 decimal places for coordinate precision (~0.11 meters)
  const cacheKey = `${lat.toFixed(6)},${lon.toFixed(6)}`;

  if (geocodeCache.has(cacheKey)) {
    return geocodeCache.get(cacheKey)!;
  }

  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&zoom=18&addressdetails=1`
    );

    if (!response.ok) {
      throw new Error(`Geocoding error: ${response.statusText}`);
    }

    const data = await response.json();
    const displayName = data.display_name || `${lat.toFixed(6)}, ${lon.toFixed(6)}`;

    // Cache the result
    geocodeCache.set(cacheKey, displayName);

    return displayName;
  } catch (error) {
    console.error('Reverse geocoding failed:', error);
    // Return formatted coordinates as fallback
    return `${lat.toFixed(6)}, ${lon.toFixed(6)}`;
  }
};

/**
 * Clears the geocoding cache.
 */
export const clearGeocodeCache = () => {
  geocodeCache.clear();
};
