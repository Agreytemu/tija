export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const mutating = Boolean(options.method && options.method.toUpperCase() !== "GET");
  if (mutating) window.dispatchEvent(new Event("tija-loading-show"));
  const token = localStorage.getItem("tija.accessToken");
  const businessId = localStorage.getItem("tija.businessId");
  try {
    const response = await fetch(path, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(businessId ? { "x-business-id": businessId } : {}),
        ...options.headers,
      },
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      if (response.status === 401) {
        localStorage.removeItem("tija.accessToken");
        window.dispatchEvent(new Event("tija:auth-invalid"));
      }
      throw new Error(payload?.error?.message ?? "Request failed.");
    }
    return payload.data as T;
  } finally {
    if (mutating) window.dispatchEvent(new Event("tija-loading-hide"));
  }
}

export function money(value: string | number | null | undefined) {
  const amount = Number(value ?? 0);
  return `TSh ${amount.toLocaleString("en-TZ", { maximumFractionDigits: 2 })}`;
}
