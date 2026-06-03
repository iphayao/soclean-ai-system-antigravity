export const getApiBaseUrl = (): string => {
  if (typeof window !== 'undefined') {
    const customUrl = localStorage.getItem('NEXT_PUBLIC_API_BASE_URL');
    if (customUrl) return customUrl;
  }
  return process.env.NEXT_PUBLIC_API_BASE_URL || '';
};

export async function fetchAPI(endpoint: string, options: RequestInit = {}) {
  const baseUrl = getApiBaseUrl();
  // Strip starting slash if base url ends with slash or contains it
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint.slice(1) : endpoint;
  
  // Resolve URL: relative proxy '/api/...' if baseUrl is empty
  const url = baseUrl ? `${baseUrl}/${cleanEndpoint}` : `/api/${cleanEndpoint}`;

  const defaultHeaders = {
    'Content-Type': 'application/json',
  };

  const config = {
    ...options,
    headers: {
      ...defaultHeaders,
      ...options.headers,
    },
  };

  const response = await fetch(url, config);

  if (!response.ok) {
    let errorDetail = 'API Request Failed';
    try {
      const errorData = await response.json();
      errorDetail = errorData.detail || errorDetail;
    } catch (e) {
      // ignore
    }
    throw new Error(errorDetail);
  }

  // Handle 204 No Content
  if (response.status === 204) {
    return null;
  }

  return response.json();
}
