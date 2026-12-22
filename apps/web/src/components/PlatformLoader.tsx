import { useEffect, useState } from "react";

/*
 * From Uiverse.io by ZacharyCrespin - https://uiverse.io/ZacharyCrespin/grumpy-stingray-26
 * MIT License, Copyright (c) ZacharyCrespin (Zachary Crespin)
 */

export function SquareLoader({ label = "Loading" }: { label?: string }) {
  return (
    <div className="tija-square-loader-wrap" role="status" aria-live="polite">
      <div className="tija-square-loader" aria-hidden="true">
        {Array.from({ length: 7 }, (_, index) => <span className="tija-square-loader-square" key={index} />)}
      </div>
      <span className="tija-loader-label">{label}</span>
    </div>
  );
}

export default function PlatformLoader() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let routeTimer: number | undefined;
    const show = () => setVisible(true);
    const hide = () => setVisible(false);
    const showRoute = () => {
      setVisible(true);
      window.clearTimeout(routeTimer);
      routeTimer = window.setTimeout(hide, 650);
    };

    window.addEventListener("tija-loading-show", show);
    window.addEventListener("tija-loading-hide", hide);
    window.addEventListener("tija-route-loading", showRoute);
    return () => {
      window.clearTimeout(routeTimer);
      window.removeEventListener("tija-loading-show", show);
      window.removeEventListener("tija-loading-hide", hide);
      window.removeEventListener("tija-route-loading", showRoute);
    };
  }, []);

  if (!visible) return null;

  return (
    <div className="tija-platform-loader">
      <SquareLoader />
    </div>
  );
}
