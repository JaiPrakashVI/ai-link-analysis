function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function relativeLuminance(hex) {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(fg, bg) {
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bg);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

const pairs = [
  // Light mode
  { mode: 'Light', name: 'ink on paper', fg: '#16150F', bg: '#F5F2EA', usage: 'Body & headings' },
  { mode: 'Light', name: 'ink on surface', fg: '#16150F', bg: '#FBF9F4', usage: 'Card text' },
  { mode: 'Light', name: 'muted on paper', fg: '#6B675C', bg: '#F5F2EA', usage: 'Secondary text' },
  { mode: 'Light', name: 'muted on surface', fg: '#6B675C', bg: '#FBF9F4', usage: 'Card secondary' },
  { mode: 'Light', name: 'signal (#E8471C) on paper', fg: '#E8471C', bg: '#F5F2EA', usage: 'Large text / icons only (fails AA small)' },
  { mode: 'Light', name: 'signal-text (#B3310E) on paper', fg: '#B3310E', bg: '#F5F2EA', usage: 'Small signal text (AA)' },
  { mode: 'Light', name: 'signal-text (#B3310E) on signal-soft', fg: '#B3310E', bg: '#FAE9E3', usage: 'Action chip text (AA)' },
  { mode: 'Light', name: 'surface on signal (#E8471C)', fg: '#FBF9F4', bg: '#E8471C', usage: 'Primary CTA button (large/bold)' },
  { mode: 'Light', name: 'surface on signal-hover (#CF3C14)', fg: '#FBF9F4', bg: '#CF3C14', usage: 'Primary CTA hover (AA)' },
  { mode: 'Light', name: 'good (#3E6B4A) on paper', fg: '#3E6B4A', bg: '#F5F2EA', usage: 'Good status text (AA)' },
  { mode: 'Light', name: 'good (#3E6B4A) on good-bg', fg: '#3E6B4A', bg: '#E8F0EA', usage: 'Good chip text (AA)' },
  { mode: 'Light', name: 'watch (#B7791F) on paper', fg: '#B7791F', bg: '#F5F2EA', usage: 'Icons / large text only (fails AA small)' },
  { mode: 'Light', name: 'watch-text (#7D510D) on paper', fg: '#7D510D', bg: '#F5F2EA', usage: 'Small watch text (AA)' },
  { mode: 'Light', name: 'watch-text (#7D510D) on watch-bg', fg: '#7D510D', bg: '#F6EEDD', usage: 'Watch chip text (AA)' },
  // Dark mode
  { mode: 'Dark', name: 'text (#ECE8DC) on bg (#0F0F0D)', fg: '#ECE8DC', bg: '#0F0F0D', usage: 'Body & headings' },
  { mode: 'Dark', name: 'text (#ECE8DC) on surface (#171714)', fg: '#ECE8DC', bg: '#171714', usage: 'Card text' },
  { mode: 'Dark', name: 'muted-dark (#A59F91) on bg (#0F0F0D)', fg: '#A59F91', bg: '#0F0F0D', usage: 'Secondary text' },
  { mode: 'Dark', name: 'signal-dark (#F06A43) on bg (#0F0F0D)', fg: '#F06A43', bg: '#0F0F0D', usage: 'Signal text dark (AA)' },
  { mode: 'Dark', name: 'good-dark (#6FA87E) on bg (#0F0F0D)', fg: '#6FA87E', bg: '#0F0F0D', usage: 'Good text dark (AA)' },
  { mode: 'Dark', name: 'watch-dark (#D9A243) on bg (#0F0F0D)', fg: '#D9A243', bg: '#0F0F0D', usage: 'Watch text dark (AA)' },
];

for (const p of pairs) {
  const ratio = contrastRatio(p.fg, p.bg);
  const aaSmall = ratio >= 4.5 ? 'PASS' : 'FAIL';
  const aaLarge = ratio >= 3.0 ? 'PASS' : 'FAIL';
  console.log(`${p.mode} | ${p.name} | ${p.fg} | ${p.bg} | ${ratio.toFixed(2)}:1 | AA Small: ${aaSmall} | AA Large: ${aaLarge} | ${p.usage}`);
}
