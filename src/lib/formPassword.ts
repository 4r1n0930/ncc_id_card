const FORM_PASSWORD = import.meta.env.VITE_FORM_PASSWORD ?? '';

export function isFormPasswordConfigured(): boolean {
  return Boolean(FORM_PASSWORD);
}

export function checkFormPassword(value: string): boolean {
  return isFormPasswordConfigured() && value === FORM_PASSWORD;
}
