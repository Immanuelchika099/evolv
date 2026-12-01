const illustrationLabels = {
  clock: "Time management",
  target: "Goals and priorities",
  chart: "Progress tracking",
};

export function ProductivityIllustration({ type = "clock", className = "" }) {
  const safeType = Object.prototype.hasOwnProperty.call(illustrationLabels, type) ? type : "clock";

  return (
    <span
      className={["ev-productivity-illustration", `ev-productivity-illustration--${safeType}`, className].filter(Boolean).join(" ")}
      role="img"
      aria-label={illustrationLabels[safeType]}
    >
      <svg viewBox="0 0 112 112" fill="none" aria-hidden="true">
        {safeType === "clock" && <>
          <circle cx="56" cy="58" r="35" stroke="#292832" strokeWidth="5" />
          <path d="M56 36V58L72 68" stroke="#292832" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M44 12H68M56 12V21" stroke="#A5A2AD" strokeWidth="5" strokeLinecap="round" />
          <path d="M82 29L89 22" stroke="#D7A36B" strokeWidth="5" strokeLinecap="round" />
          <circle cx="56" cy="58" r="3.5" fill="#D7A36B" />
        </>}
        {safeType === "target" && <>
          <circle cx="56" cy="56" r="36" stroke="#292832" strokeWidth="5" />
          <circle cx="56" cy="56" r="23" stroke="#A5A2AD" strokeWidth="5" />
          <circle cx="56" cy="56" r="9" fill="#D7A36B" />
          <path d="M54 58L91 21M76 21H91V36" stroke="#292832" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        </>}
        {safeType === "chart" && <>
          <path d="M20 88V25" stroke="#A5A2AD" strokeWidth="5" strokeLinecap="round" />
          <path d="M20 88H94" stroke="#A5A2AD" strokeWidth="5" strokeLinecap="round" />
          <rect x="31" y="61" width="13" height="27" rx="4" fill="#C9C6D0" />
          <rect x="51" y="45" width="13" height="43" rx="4" fill="#A5A2AD" />
          <rect x="71" y="32" width="13" height="56" rx="4" fill="#D7A36B" />
          <path d="M30 48L49 35L64 39L87 17M75 17H87V29" stroke="#292832" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
        </>}
      </svg>
    </span>
  );
}
