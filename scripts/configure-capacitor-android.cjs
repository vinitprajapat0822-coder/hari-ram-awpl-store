const fs = require("node:fs");
const path = require("node:path");

const valuesDir = path.join(__dirname, "..", "android", "app", "src", "main", "res", "values");
const stylesPath = path.join(valuesDir, "styles.xml");
const colorsPath = path.join(valuesDir, "colors.xml");
const iconBackgroundPath = path.join(valuesDir, "ic_launcher_background.xml");

if (!fs.existsSync(stylesPath)) {
  throw new Error("Capacitor Android styles.xml was not generated. Run 'npx cap add android' first.");
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\\]\\\\]/g, "\\\\$&");
}

function upsertItem(styleBlock, name, value) {
  const item = new RegExp(
    `<item\\\\s+name="${escapeRegExp(name)}">[\\\\s\\\\S]*?<\\\\/item>`,
  );
  const replacement = `        <item name="${name}">${value}</item>`;
  return item.test(styleBlock)
    ? styleBlock.replace(item, replacement)
    : styleBlock.replace(/<\\/style>/, `${replacement}\\n    </style>`);
}

let styles = fs.readFileSync(stylesPath, "utf8");
const themeItems = [
  ["android:statusBarColor", "@color/morphe_background"],
  ["android:navigationBarColor", "@color/morphe_background"],
  ["android:windowLightStatusBar", "false"],
  ["android:windowLightNavigationBar", "false"],
  ["android:windowBackground", "@color/morphe_background"],
  ["colorAccent", "@color/morphe_accent"],
];
const styleNames = ["AppTheme", "AppTheme.NoActionBar", "AppTheme.NoActionBarLaunch"];

for (const styleName of styleNames) {
  const stylePattern = new RegExp(
    `<style\\\\s+name="${escapeRegExp(styleName)}"(?=\\\\s|>)[^>]*>[\\\\s\\\\S]*?<\\\\/style>`,
  );
  const match = styles.match(stylePattern);
  if (!match) throw new Error(`Expected Capacitor theme "${styleName}" was not found.`);

  let styleBlock = match[0];
  for (const [name, value] of themeItems) {
    styleBlock = upsertItem(styleBlock, name, value);
  }
  if (styleName === "AppTheme.NoActionBarLaunch") {
    styleBlock = upsertItem(styleBlock, "android:background", "@color/morphe_background");
    styleBlock = upsertItem(styleBlock, "android:windowSplashScreenBackground", "@color/morphe_background");
  }
  styles = styles.replace(match[0], styleBlock);
}
fs.writeFileSync(stylesPath, styles);

const colors = new Map([
  ["colorPrimary", "#07111D"],
  ["colorPrimaryDark", "#07111D"],
  ["colorAccent", "#64E6D3"],
  ["morphe_background", "#07111D"],
  ["morphe_accent", "#64E6D3"],
]);
let colorXml = fs.existsSync(colorsPath)
  ? fs.readFileSync(colorsPath, "utf8")
  : '<?xml version="1.0" encoding="utf-8"?>\\n<resources>\\n</resources>\\n';

for (const [name, value] of colors) {
  const pattern = new RegExp(`<color\\\\s+name="${escapeRegExp(name)}">[\\\\s\\\\S]*?<\\\\/color>`);
  const replacement = `    <color name="${name}">${value}</color>`;
  colorXml = pattern.test(colorXml)
    ? colorXml.replace(pattern, replacement)
    : colorXml.replace(/<\\/resources>/, `${replacement}\\n</resources>`);
}
fs.writeFileSync(colorsPath, colorXml);

if (fs.existsSync(iconBackgroundPath)) {
  let iconBackground = fs.readFileSync(iconBackgroundPath, "utf8");
  iconBackground = iconBackground.replace(
    /<color\\s+name="ic_launcher_background">[\\s\\S]*?<\\/color>/,
    '    <color name="ic_launcher_background">#07111D</color>',
  );
  fs.writeFileSync(iconBackgroundPath, iconBackground);
}

console.log("Applied Morphe dark status/navigation bars and launch background.");
