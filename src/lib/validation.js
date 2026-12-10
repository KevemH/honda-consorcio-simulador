export function slugify(value = "") {
  return String(value)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function normalizeBrazilWhatsapp(value) {
  const digits = String(value || "").replace(/\D/g, "");
  const localNumber = digits.startsWith("55") ? digits.slice(2) : digits;
  if (localNumber.length !== 10 && localNumber.length !== 11) return "";
  return "55" + localNumber;
}

export function isValidBrazilWhatsapp(value) {
  return Boolean(normalizeBrazilWhatsapp(value));
}

export function isValidPositiveAmount(value) {
  const amount = Number(value);
  return Number.isFinite(amount) && amount > 0;
}

export function isValidEmail(value) {
  if (!value) return true;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value).trim());
}

export function isValidRequestedTerm(value) {
  const term = Number(value);
  return Number.isInteger(term) && term >= 1 && term <= 120;
}
