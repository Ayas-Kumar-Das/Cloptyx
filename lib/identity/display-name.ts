export function displayNameFromEmail(email: string) {
  const localPart = email.trim().split("@")[0]?.split("+")[0] ?? "";
  const words = localPart
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/[._-]+/g, " ")
    .replace(/\d+$/g, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (!words.length) return "Cloptyx User";
  return words.map((word) => `${word.charAt(0).toUpperCase()}${word.slice(1).toLowerCase()}`).join(" ");
}
