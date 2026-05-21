// IPFS root for jurisdiction rules - uploaded via Pinata
const IPFS_ROOT = "https://gateway.pinata.cloud/ipfs/bafybeiduquor3sx4gyducqyxiksxvfye4nikvkr7zvgq5oka5yiw55w4ce";

// Fallback to backend API if IPFS fails
const API_BASE = import.meta.env.VITE_API_URL || 'https://api.heir.es';

export const HeirTypesService = {
  // Fetch markdown rules (for AI context)
  async fetchJurisdictionRules(jurisdictionId) {
    if (!jurisdictionId) return null;

    let path = "";
    
    // Handle USA States (e.g., "usa-texas" -> "jurisdictions/usa/states/texas/texas.md")
    if (jurisdictionId.startsWith('usa-') && jurisdictionId !== 'usa') {
      const state = jurisdictionId.replace('usa-', '');
      // Puerto Rico is stored outside the /states folder
      if (state === 'puerto-rico') {
        path = `jurisdictions/usa/puerto-rico/puerto-rico.md`;
      } else {
        path = `jurisdictions/usa/states/${state}/${state}.md`;
      }
    }
    // Handle Switzerland cantons (e.g., "switzerland-zurich" -> "jurisdictions/switzerland/cantons/zurich.md")
    else if (jurisdictionId.startsWith('switzerland-') && jurisdictionId !== 'switzerland') {
      const canton = jurisdictionId.replace('switzerland-', '');
      path = `jurisdictions/switzerland/cantons/${canton}.md`;
    } 
    // Handle standard countries
    else {
      path = `jurisdictions/${jurisdictionId}/${jurisdictionId}.md`;
    }

    // Try IPFS first
    const ipfsUrl = `${IPFS_ROOT}/${path}`;
    console.log("Fetching MD rules from IPFS:", ipfsUrl);

    try {
      const response = await fetch(ipfsUrl);
      if (response.ok) {
        const text = await response.text();
        return text;
      }
    } catch (error) {
      console.warn("IPFS fetch failed, trying API fallback:", error.message);
    }

    // Fallback to API
    const apiUrl = `${API_BASE}/api/jurisdictions/${jurisdictionId}/md`;
    try {
      const response = await fetch(apiUrl);
      if (!response.ok) {
        console.warn(`Failed to fetch rules for ${jurisdictionId}.`);
        return null;
      }
      const text = await response.text();
      return text;
    } catch (error) {
      console.error("API Fetch Error:", error);
      return null;
    }
  },

  // Fetch JSON rules (for contract generation and UI display)
  async fetchJurisdictionJSON(jurisdictionId) {
    if (!jurisdictionId) return null;

    let path = "";
    
    // Handle USA States (e.g., "usa-texas" -> "jurisdictions/usa/states/texas/texas.json")
    // Note: Most US states only have .md files, JSON may not exist
    if (jurisdictionId.startsWith('usa-') && jurisdictionId !== 'usa') {
      const state = jurisdictionId.replace('usa-', '');
      // Puerto Rico is stored outside the /states folder and includes JSON
      if (state === 'puerto-rico') {
        path = `jurisdictions/usa/puerto-rico/puerto-rico.json`;
      } else {
        path = `jurisdictions/usa/states/${state}/${state}.json`;
      }
    }
    // Handle Switzerland cantons (if JSON exists; otherwise UI can fall back to Markdown)
    else if (jurisdictionId.startsWith('switzerland-') && jurisdictionId !== 'switzerland') {
      const canton = jurisdictionId.replace('switzerland-', '');
      path = `jurisdictions/switzerland/cantons/${canton}.json`;
    } 
    // Handle standard countries
    else {
      path = `jurisdictions/${jurisdictionId}/${jurisdictionId}.json`;
    }

    // Try IPFS first
    const ipfsUrl = `${IPFS_ROOT}/${path}`;
    console.log("Fetching JSON rules from IPFS:", ipfsUrl);

    try {
      const response = await fetch(ipfsUrl);
      if (response.ok) {
        const json = await response.json();
        return json;
      }
    } catch (error) {
      console.warn("IPFS fetch failed, trying API fallback:", error.message);
    }

    // Fallback to API
    const apiUrl = `${API_BASE}/api/jurisdictions/${jurisdictionId}`;
    try {
      const response = await fetch(apiUrl);
      if (!response.ok) {
        if (response.status === 404) {
          console.warn(`No specific rules found for ${jurisdictionId}.`);
          return null;
        }
        console.warn(`Failed to fetch JSON rules for ${jurisdictionId}.`);
        return null;
      }
      const json = await response.json();
      return json;
    } catch (error) {
      console.error("API JSON Fetch Error:", error);
      return null;
    }
  }
};

