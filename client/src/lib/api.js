// Get the API base URL from environment variable
// In development (with Vite proxy), this should be empty or '/api'
// In production (Render), this should be the full backend URL
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';

/**
 * Helper function to construct full API URLs
 * @param {string} endpoint - The API endpoint (e.g., '/api/teams')
 * @returns {string} - The full API URL
 */


export function getApiUrl(endpoint) {
  // Remove leading slash from endpoint if present when using full URL
  const cleanEndpoint = API_BASE_URL && endpoint.startsWith('/') 
    ? endpoint 
    : endpoint;
  
  return `${API_BASE_URL}${cleanEndpoint}`;
}

/**
 * Helper function for making API requests with proper error handling
 * @param {string} endpoint - The API endpoint
 * @param {RequestInit} options - Fetch options
 * @returns {Promise<any>} - The response data
 */
export async function apiRequest(endpoint, options = {}) {
  const url = getApiUrl(endpoint);
  
  try {
    const response = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });

    if (!response.ok) {
      throw new Error(`API request failed: ${response.status} ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error(`API request error for ${endpoint}:`, error);
    throw error;
  }
}

export default {
  API_BASE_URL,
  getApiUrl,
  apiRequest,
};
