import { useEffect, useRef, useState } from "react";
import { API_ORIGIN } from "../../config.js";

function resolveLogo(logo: string): string {
  if (/^(?:[a-z][a-z0-9+.-]*:)?\/\//i.test(logo) || logo.startsWith("data:")) {
    return logo;
  }
  return new URL(logo, `${API_ORIGIN}/`).toString();
}

function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export default function TeamLogo({ name, logo }: { name: string; logo: string | null }) {
  const [status, setStatus] = useState<"loading" | "loaded" | "error">(
    logo ? "loading" : "loaded",
  );
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    const image = imgRef.current;
    if (!logo || !image) return;

    if (image.complete) {
      setStatus(image.naturalWidth > 0 ? "loaded" : "error");
      return;
    }

    const handleLoad = () => setStatus("loaded");
    const handleError = () => setStatus("error");
    image.addEventListener("load", handleLoad);
    image.addEventListener("error", handleError);
    return () => {
      image.removeEventListener("load", handleLoad);
      image.removeEventListener("error", handleError);
    };
  }, [logo]);

  if (!logo || status === "error") {
    return (
      <span role="img" aria-label={`${name} logo`}>
        {initials(name)}
      </span>
    );
  }

  return (
    <>
      <img
        ref={imgRef}
        src={resolveLogo(logo)}
        alt={`${name} logo`}
        style={status === "loaded" ? undefined : { display: "none" }}
      />
      {status !== "loaded" && (
        <span className="team__logo-spinner" role="status" aria-label="Loading team logo" />
      )}
    </>
  );
}
