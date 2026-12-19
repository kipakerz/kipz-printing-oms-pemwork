const fs = require("fs");
const path = require("path");

const src = path.join(__dirname, "..", "node_modules", "jquery", "dist", "jquery.min.js");
const destDir = path.join(__dirname, "..", "public", "vendor");
const dest = path.join(destDir, "jquery.min.js");

if (fs.existsSync(src)) {
  fs.mkdirSync(destDir, { recursive: true });
  fs.copyFileSync(src, dest);
  console.log("[copy-vendor] Copied jquery.min.js -> public/vendor/jquery.min.js");
} else {
  console.warn("[copy-vendor] jquery.min.js not found yet (skipping)");
}
