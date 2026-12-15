interface RuntimeConfig {
  apiBaseUrl: string;
}

let cachedConfig: RuntimeConfig | null = null;

export async function getRuntimeConfig(): Promise<RuntimeConfig> {
  if (cachedConfig) return cachedConfig;

  const response = await fetch('/config.json', { cache: 'no-store' });
  if (!response.ok) {
    throw new Error(`Failed to load runtime config: ${response.status}`);
  }
  const data = await response.json();
  cachedConfig = {
    apiBaseUrl: data.apiBaseUrl ?? 'http://localhost:7153',
  };
  return cachedConfig;
}

export function resetRuntimeConfigCache(): void {
  cachedConfig = null;
}
