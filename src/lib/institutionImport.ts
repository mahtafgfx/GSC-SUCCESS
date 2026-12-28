export function parseInstitutionImport(text: string): string[] {
  let universityColumn = -1;
  let hasTableHeader = false;
  const names: string[] = [];

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    const columns = line.split('\t').map((column) => column.trim());
    const headerColumn = columns.findIndex((column) => /^university$/i.test(column));
    if (headerColumn >= 0) {
      universityColumn = headerColumn;
      hasTableHeader = true;
      continue;
    }
    if (/^(?:sl|s\.?l\.?|serial)\s+university\s+website$/i.test(line)) {
      universityColumn = 1;
      hasTableHeader = true;
      continue;
    }

    let name = '';
    const hasSerial = /^\d+\.?$/.test(columns[0]);
    if (hasSerial) {
      name = columns.length > 1 ? columns[1] : columns[0].replace(/^\d+\.?\s*/, '');
    } else if (hasTableHeader) {
      if (columns.length <= universityColumn) continue;
      name = columns[universityColumn];
    } else {
      name = columns[0];
      if (/^(?:https?:\/\/)?www\./i.test(name)) continue;
      name = name.replace(/^\d+\.?\s+/, '');
      const websiteIndex = name.search(/\s+(?:https?:\/\/|www\.)/i);
      if (websiteIndex >= 0) name = name.slice(0, websiteIndex);
    }

    name = name
      .replace(/\s+\(\d+\)\s*$/, '')
      .replace(/\s*\*+\s*$/, '')
      .trim()
      .replace(/\s+/g, ' ');
    if (name.length >= 2 && name.length <= 140) names.push(name);
  }

  return names;
}
