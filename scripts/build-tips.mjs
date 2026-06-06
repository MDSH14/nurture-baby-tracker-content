import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const sourcePath = process.argv[2];
if (!sourcePath) throw new Error("Pass the source Markdown file path.");

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const source = fs.readFileSync(sourcePath, "utf8");
const lines = source.split(/\r?\n/);

const categoryMap = new Map([
  ["التغذية", "feeding"],
  ["النوم الآمن", "safe-sleep"],
  ["النماء والتهدئة", "development"],
  ["النظافة وصحة الفم", "hygiene"],
  ["السلامة والوقاية", "safety"],
  ["علامات مطمئنة شائعة", "reassurance"],
  ["إنذارات حمراء تستدعي متابعة طبية", "red-flags"],
]);

const categoryTitleEn = {
  feeding: "Feeding",
  "safe-sleep": "Safe sleep",
  development: "Development",
  hygiene: "Hygiene and oral health",
  safety: "Safety and prevention",
  reassurance: "Common reassuring signs",
  "red-flags": "Medical warning signs",
};

function stripMarkdown(value) {
  return value
    .replace(/\*\*/g, "")
    .replace(/îˆ€citeîˆ‚.*?îˆ/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function parseSource(value) {
  const match = value.match(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/);
  return {
    source_name: match?.[1] || stripMarkdown(value),
    source_url: match?.[2] || "",
  };
}

function ageToDays(raw, isMaximum = false) {
  const value = stripMarkdown(raw).replace(/[–—]/g, "-");
  if (/الولادة|الأيام الأولى|ساعات أولى/.test(value)) return 0;
  if (/ما بعده|أي عمر|غير محدد/.test(value)) return isMaximum ? null : 0;
  const numberMatch = value.match(/(\d+(?:\.\d+)?)/);
  if (!numberMatch) return isMaximum ? null : 0;
  const number = Number(numberMatch[1]);
  if (/ساعة/.test(value)) return Math.max(0, Math.round(number / 24));
  if (/يوم/.test(value)) return Math.round(number);
  if (/أسبوع/.test(value)) return Math.round(number * 7);
  if (/شهر/.test(value)) return Math.round(number * 30.4375);
  if (/سنة|سنتين/.test(value)) return Math.round((/سنتين/.test(value) ? 2 : number) * 365.25);
  return Math.round(number);
}

function splitRow(line) {
  return line
    .slice(1, -1)
    .split("|")
    .map((cell) => cell.trim());
}

let section = "";
const tips = [];
for (let index = 0; index < lines.length; index += 1) {
  const line = lines[index].trim();
  const heading = line.match(/^\*\*(.+)\*\*$/)?.[1];
  if (heading && categoryMap.has(heading)) section = heading;
  if (!line.startsWith("|") || !section) continue;
  const cells = splitRow(line);
  if (!/^(F|S|D|H|P|R|RF)\d+$/.test(cells[0] || "")) continue;

  const isRedFlag = section === "إنذارات حمراء تستدعي متابعة طبية";
  const isReassurance = section === "علامات مطمئنة شائعة";
  const sourceCell = cells.at(-1) || "";
  const sourceInfo = parseSource(sourceCell);
  const category = categoryMap.get(section);
  const action = isRedFlag ? stripMarkdown(cells[4] || "") : "";
  const minRaw = cells[2] || "";
  const maxRaw = cells[3] || "";

  tips.push({
    id: cells[0],
    country: "EG",
    locale: "ar-EG",
    category,
    category_title_ar: section,
    category_title_en: categoryTitleEn[category],
    title_ar: isRedFlag ? "علامة محتاجة متابعة" : isReassurance ? "علامة مطمئنة" : section,
    title_en: categoryTitleEn[category],
    tip_ar: stripMarkdown(cells[1] || ""),
    tip_en: null,
    min_age_days: ageToDays(minRaw),
    max_age_days: ageToDays(maxRaw, true),
    age_label_ar: `${stripMarkdown(minRaw)} - ${stripMarkdown(maxRaw)}`,
    priority: isRedFlag ? 100 : isReassurance ? 40 : 60,
    severity: isRedFlag ? "warning" : isReassurance ? "reassurance" : "info",
    action_ar: action || null,
    action_en: null,
    source_name: sourceInfo.source_name,
    source_url: sourceInfo.source_url,
    reviewed_at: "2026-06-07",
    active: true,
  });
}

const output = {
  schema_version: 1,
  content_version: "2026.06.07.1",
  generated_at: new Date().toISOString(),
  default_country: "EG",
  supported_countries: [
    { code: "EG", name_ar: "مصر", name_en: "Egypt", active: true },
  ],
  supported_locales: ["ar-EG"],
  medical_disclaimer_ar: "المعلومات دي للتوعية والتنظيم، ومش بديل عن تشخيص أو متابعة طبيب الأطفال. في الطوارئ اتصلي بخدمات الطوارئ فورًا.",
  medical_disclaimer_en: "This content is for education and organization only. It is not a substitute for medical diagnosis or pediatric care. Contact emergency services for emergencies.",
  tips,
};

if (tips.length < 20) throw new Error(`Only ${tips.length} tips were parsed; refusing to write an incomplete feed.`);
fs.mkdirSync(path.join(root, "data"), { recursive: true });
fs.mkdirSync(path.join(root, "docs", "data"), { recursive: true });
const serialized = `${JSON.stringify(output, null, 2)}\n`;
fs.writeFileSync(path.join(root, "data", "tips.json"), serialized);
fs.writeFileSync(path.join(root, "docs", "data", "tips.json"), serialized);
console.log(`Generated ${tips.length} tips.`);
