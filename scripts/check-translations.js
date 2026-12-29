// Checks that every language has the same keys and the same {placeholders}.
// Run from the project root:   node scripts/check-translations.js
const fs = require('fs');
const path = require('path');

// strings.js is an ES module, so read it as text and evaluate the object
const file = fs.readFileSync(path.join(__dirname, '..', 'src', 'i18n', 'strings.js'), 'utf8');
const { strings } = new Function(file.replace('export const strings', 'const strings') + '\nreturn { strings };')();

const placeholders = (s) => (s.match(/\{\w+\}/g) || []).sort().join(',');
const base = strings.en;
let problems = 0;

for (const lang of Object.keys(strings).filter((l) => l !== 'en')) {
  for (const key of Object.keys(base)) {
    if (!(key in strings[lang])) { console.log(`[${lang}] missing: ${key}`); problems++; }
    else if (placeholders(strings[lang][key]) !== placeholders(base[key])) {
      console.log(`[${lang}] placeholder mismatch: ${key}`); problems++;
    }
  }
  for (const key of Object.keys(strings[lang])) {
    if (!(key in base)) { console.log(`[${lang}] extra key (not in English): ${key}`); problems++; }
  }
}
console.log(problems ? `\n${problems} problem(s) found.` : `All ${Object.keys(base).length} keys are present in ${Object.keys(strings).length} languages.`);
process.exit(problems ? 1 : 0);