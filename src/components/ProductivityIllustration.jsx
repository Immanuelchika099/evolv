const illustrationLabels = { clock: "Time management", target: "Goals and priorities", chart: "Progress tracking" };

export function ProductivityIllustration({ type = "clock", className = "" }) {
  const safeType = Object.prototype.hasOwnProperty.call(illustrationLabels, type) ? type : "clock";
  return <span
    className={["ev-productivity-illustration", `ev-productivity-illustration--${safeType}`, className].filter(Boolean).join(" ")}
    role="img"
    aria-label={illustrationLabels[safeType]}
  />;
}
