declare global {
  interface Window {
    // Kakao Maps SDK has no official TypeScript types.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    kakao: any;
  }
}

let loadPromise: Promise<typeof window.kakao> | null = null;

export function loadKakaoSdk(): Promise<typeof window.kakao> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("client only"));
  }
  if (window.kakao?.maps?.services) {
    return Promise.resolve(window.kakao);
  }
  if (loadPromise) return loadPromise;

  const appKey = process.env.NEXT_PUBLIC_KAKAO_MAP_KEY;
  if (!appKey) {
    return Promise.reject(new Error("no kakao key"));
  }

  loadPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${appKey}&autoload=false&libraries=services,clusterer`;
    script.async = true;
    script.onload = () => {
      window.kakao.maps.load(() => resolve(window.kakao));
    };
    script.onerror = () => {
      loadPromise = null;
      reject(new Error("kakao sdk load failed"));
    };
    document.head.appendChild(script);
  });

  return loadPromise;
}

export function reverseGeocodeRegion(kakao: typeof window.kakao, lat: number, lng: number): Promise<string | null> {
  return new Promise((resolve) => {
    const geocoder = new kakao.maps.services.Geocoder();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    geocoder.coord2RegionCode(lng, lat, (result: any[], status: string) => {
      if (status !== kakao.maps.services.Status.OK || result.length === 0) {
        resolve(null);
        return;
      }
      const region = result.find((r) => r.region_type === "H") ?? result[0];
      resolve(region.region_3depth_name || region.region_2depth_name || null);
    });
  });
}
