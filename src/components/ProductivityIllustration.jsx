import { useId } from "react";

const illustrations = {
  clock: {
    label: "Time management",
    art: <><ellipse cx="60" cy="108" rx="35" ry="5" fill="#28262b" opacity=".08" /><path d="M42 23 35 14M78 23l7-9" stroke="#29272b" strokeWidth="8" strokeLinecap="round"/><circle cx="60" cy="62" r="43" fill="url(#clockShell)" /><circle cx="60" cy="62" r="34" fill="url(#clockFace)" stroke="#fff" strokeWidth="2"/><g stroke="#343238" strokeWidth="3.5" strokeLinecap="round"><path d="M60 34v5M60 85v5M32 62h5M83 62h5"/></g><path d="M60 62V42M60 62l16 10" stroke="#29272b" strokeWidth="5" strokeLinecap="round"/><circle cx="60" cy="62" r="5" fill="#df754b"/><path d="M38 99h44" stroke="#d6c8b7" strokeWidth="5" strokeLinecap="round"/></>
  },
  target: {
    label: "Goals and priorities",
    art: <><ellipse cx="60" cy="108" rx="35" ry="5" fill="#28262b" opacity=".08"/><circle cx="60" cy="61" r="43" fill="url(#targetOuter)"/><circle cx="60" cy="61" r="32" fill="#f6e7d7"/><circle cx="60" cy="61" r="22" fill="#e78354"/><circle cx="60" cy="61" r="11" fill="#f8e8d7"/><path d="m60 61 31-36" stroke="#2d2a30" strokeWidth="5" strokeLinecap="round"/><path d="m91 25 10-3-3 10-7-7Z" fill="#df754b"/><path d="m83 34 9-10 5 5-9 10" fill="#343238"/><circle cx="60" cy="61" r="4" fill="#df754b"/></>
  },
  chart: {
    label: "Progress tracking",
    art: <><ellipse cx="60" cy="108" rx="36" ry="5" fill="#28262b" opacity=".08"/><rect x="20" y="67" width="22" height="33" rx="8" fill="url(#chartDark)"/><rect x="49" y="48" width="22" height="52" rx="8" fill="url(#chartCream)"/><rect x="78" y="27" width="22" height="73" rx="8" fill="url(#chartSage)"/><path d="M22 53c18-4 23-16 39-15s22-10 35-22" fill="none" stroke="#df754b" strokeWidth="6" strokeLinecap="round"/><path d="m88 15 11-3-3 11" fill="none" stroke="#df754b" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/><path d="M17 101h87" stroke="#d9d1c8" strokeWidth="4" strokeLinecap="round"/></>
  }
};

export function ProductivityIllustration({ type = "clock", className = "" }) {
  const uid = useId().replace(/:/g, "");
  const item = illustrations[type] || illustrations.clock;
  return <svg className={["ev-productivity-illustration", className].filter(Boolean).join(" ")} viewBox="0 0 120 120" role="img" aria-label={item.label}>
    <defs>
      <linearGradient id={`${uid}-clockShell`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fff8ed"/><stop offset="1" stopColor="#d9c7b1"/></linearGradient>
      <linearGradient id={`${uid}-clockFace`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fffdf8"/><stop offset="1" stopColor="#eee4d7"/></linearGradient>
      <linearGradient id={`${uid}-targetOuter`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#3c3940"/><stop offset="1" stopColor="#1d1c20"/></linearGradient>
      <linearGradient id={`${uid}-chartDark`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#55515a"/><stop offset="1" stopColor="#28262d"/></linearGradient>
      <linearGradient id={`${uid}-chartCream`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fff8ec"/><stop offset="1" stopColor="#d8c8b5"/></linearGradient>
      <linearGradient id={`${uid}-chartSage`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#aab79a"/><stop offset="1" stopColor="#77866a"/></linearGradient>
    </defs>
    <g>{item.art}</g>
  </svg>;
}
