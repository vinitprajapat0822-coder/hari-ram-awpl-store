export function getOrderNoteValue(notes: string | null | undefined, label: string): string {
  if (!notes || !label.trim()) return "";
  const expected = label.trim().toLocaleLowerCase("en-IN") + ":";
  const line = notes.split(/\r?\n/).find((entry) =>
    entry.trim().toLocaleLowerCase("en-IN").startsWith(expected),
  );
  return line ? line.trim().slice(expected.length).trim() : "";
}

export function getOrderLandmark(notes: string | null | undefined): string {
  return getOrderNoteValue(notes, "Landmark");
}

export function getOrderAddressLabel(notes: string | null | undefined): "home" | "shop" | "office" | "" {
  const value = getOrderNoteValue(notes, "Address type").toLocaleLowerCase("en-IN");
  return value === "home" || value === "shop" || value === "office" ? value : "";
}
