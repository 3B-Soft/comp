import { getServerApiUrl } from '@trycompai/utils/server-api-url';
import { headers } from 'next/headers';

export async function serverApi<T>(path: string): Promise<T> {
  const headerStore = await headers();
  const cookieHeader = headerStore.get('cookie');

  const requestHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (cookieHeader) {
    requestHeaders['Cookie'] = cookieHeader;
  }

  const res = await fetch(`${getServerApiUrl()}/v1/framework-editor${path}`, {
    headers: requestHeaders,
    cache: 'no-store',
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `API error: ${res.status}`);
  }

  return res.json();
}
