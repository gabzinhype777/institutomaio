export const CATEGORY_ORDER = [
  "Harmonização facial",
  "Prevenção",
  "Dentística",
  "Ortodontia",
  "Periodontia",
  "Prótese",
  "Implantodontia",
  "Cirurgia",
  "Endodontia",
  "Radiologia",
  "Urgência",
  "Testes e exames laboratoriais",
];

export function sortByCategory(a: string, b: string): number {
  const indexA = CATEGORY_ORDER.indexOf(a);
  const indexB = CATEGORY_ORDER.indexOf(b);
  return (indexA === -1 ? 99 : indexA) - (indexB === -1 ? 99 : indexB);
}


