// Theme system - 6 standard colors
export const THEMES = {
  red: {
    name: "قرمز (دیجی‌کالا)",
    primary: "#ef4444",
    primaryDark: "#dc2626",
    primaryLight: "#f87171",
    gradient: "linear-gradient(135deg, #dc2626, #ef4444, #f87171, #fca5a5)",
    badgeBg: "#fee2e2", badgeColor: "#dc2626",
    hoverBg: "#fef2f2",
    borderColor: "#fecaca",
    shadowColor: "rgba(239,68,68,0.3)",
  },
  blue: {
    name: "آبی تیره",
    primary: "#2563eb",
    primaryDark: "#1d4ed8",
    primaryLight: "#3b82f6",
    gradient: "linear-gradient(135deg, #1d4ed8, #2563eb, #3b82f6, #60a5fa)",
    badgeBg: "#dbeafe", badgeColor: "#2563eb",
    hoverBg: "#eff6ff",
    borderColor: "#bfdbfe",
    shadowColor: "rgba(37,99,235,0.3)",
  },
  green: {
    name: "سبز",
    primary: "#059669",
    primaryDark: "#047857",
    primaryLight: "#10b981",
    gradient: "linear-gradient(135deg, #047857, #059669, #10b981, #34d399)",
    badgeBg: "#d1fae5", badgeColor: "#059669",
    hoverBg: "#ecfdf5",
    borderColor: "#a7f3d0",
    shadowColor: "rgba(5,150,105,0.3)",
  },
  purple: {
    name: "بنفش",
    primary: "#7c3aed",
    primaryDark: "#6d28d9",
    primaryLight: "#8b5cf6",
    gradient: "linear-gradient(135deg, #6d28d9, #7c3aed, #8b5cf6, #a78bfa)",
    badgeBg: "#ede9fe", badgeColor: "#7c3aed",
    hoverBg: "#f5f3ff",
    borderColor: "#ddd6fe",
    shadowColor: "rgba(124,58,237,0.3)",
  },
  teal: {
    name: "فیروزه‌ای",
    primary: "#0d9488",
    primaryDark: "#0f766e",
    primaryLight: "#14b8a6",
    gradient: "linear-gradient(135deg, #0f766e, #0d9488, #14b8a6, #5eead4)",
    badgeBg: "#ccfbf1", badgeColor: "#0d9488",
    hoverBg: "#f0fdfa",
    borderColor: "#99f6e4",
    shadowColor: "rgba(13,148,136,0.3)",
  },
  orange: {
    name: "نارنجی",
    primary: "#ea580c",
    primaryDark: "#c2410c",
    primaryLight: "#f97316",
    gradient: "linear-gradient(135deg, #c2410c, #ea580c, #f97316, #fdba74)",
    badgeBg: "#ffedd5", badgeColor: "#ea580c",
    hoverBg: "#fff7ed",
    borderColor: "#fed7aa",
    shadowColor: "rgba(234,88,12,0.3)",
  },
}

export function getThemeColors(themeId) {
  return THEMES[themeId] || THEMES.red
}

export function applyTheme(themeId) {
  const theme = getThemeColors(themeId)
  const root = document.documentElement
  root.style.setProperty('--theme-primary', theme.primary)
  root.style.setProperty('--theme-primary-dark', theme.primaryDark)
  root.style.setProperty('--theme-primary-light', theme.primaryLight)
  root.style.setProperty('--theme-gradient', theme.gradient)
  root.style.setProperty('--theme-badge-bg', theme.badgeBg)
  root.style.setProperty('--theme-badge-color', theme.badgeColor)
  root.style.setProperty('--theme-hover-bg', theme.hoverBg)
  root.style.setProperty('--theme-border-color', theme.borderColor)
  root.style.setProperty('--theme-shadow-color', theme.shadowColor)
  
  // Update body class for CSS
  document.body.className = `theme-${themeId}`
}
