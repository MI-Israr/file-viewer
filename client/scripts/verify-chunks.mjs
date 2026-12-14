import fs from "fs";
import path from "path";
import http from "http";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, "..");
// Follows next.config.ts, so a side build (NEXT_BUILD_DIR) is checked rather
// than the live `.next` it is about to replace.
const distDir = process.env.NEXT_BUILD_DIR || ".next";
const nextStaticDir = path.join(projectRoot, distDir, "static");
const serverAppDir = path.join(projectRoot, distDir, "server", "app");

console.log("==========================================");
console.log("Next.js Chunk & Asset Integrity Verification");
console.log("==========================================");

function getAllFiles(dirPath, arrayOfFiles = []) {
  if (!fs.existsSync(dirPath)) return arrayOfFiles;
  const files = fs.readdirSync(dirPath);

  files.forEach((file) => {
    const fullPath = path.join(dirPath, file);
    if (fs.statSync(fullPath).isDirectory()) {
      getAllFiles(fullPath, arrayOfFiles);
    } else {
      arrayOfFiles.push(fullPath);
    }
  });

  return arrayOfFiles;
}

// 1. Static Disk Verification
console.log("\n[1/2] Verifying static build output on disk...");

if (!fs.existsSync(nextStaticDir)) {
  console.error("❌ Error: .next/static directory not found! Run 'npm run build' first.");
  process.exit(1);
}

const htmlFiles = getAllFiles(serverAppDir).filter((f) => f.endsWith(".html"));
const assetRegex = /\/_next\/static\/([a-zA-Z0-9_\-\/]+\.(?:js|css))/g;
const extractedAssets = new Set();

htmlFiles.forEach((htmlFile) => {
  const content = fs.readFileSync(htmlFile, "utf-8");
  let match;
  while ((match = assetRegex.exec(content)) !== null) {
    extractedAssets.add(match[1]);
  }
});

console.log(`Found ${htmlFiles.length} prerendered HTML pages referencing ${extractedAssets.size} unique static chunks.`);

let missingDiskCount = 0;
extractedAssets.forEach((assetPath) => {
  const diskPath = path.join(nextStaticDir, assetPath);
  if (!fs.existsSync(diskPath)) {
    console.error(`❌ Missing asset on disk: /_next/static/${assetPath}`);
    missingDiskCount++;
  }
});

if (missingDiskCount > 0) {
  console.error(`❌ Verification failed: ${missingDiskCount} referenced assets missing from .next/static.`);
  process.exit(1);
} else {
  console.log(`✅ All ${extractedAssets.size} static JS/CSS chunks verified on disk.`);
}

// 2. HTTP Server Probe (if target host provided or testing production server)
const targetHost = process.env.TEST_HOST || "localhost";
const targetPort = process.env.TEST_PORT || 3000;
const runHttpCheck = process.argv.includes("--http");

if (runHttpCheck) {
  console.log(`\n[2/2] Probing live HTTP server at http://${targetHost}:${targetPort}...`);

  const testRoutes = [
    "/",
    "/categories",
    "/privacy",
    "/terms",
    "/cookie-policy",
    "/compliance",
    "/email-file-viewers",
    "/contact-file-viewers",
    "/database-file-viewers",
    "/data-file-viewers",
    "/developer-file-viewers",
    "/image-file-viewers",
    "/document-file-viewers",
    "/vcf-viewer",
    "/eml-viewer",
    "/msg-viewer",
    "/mbox-viewer",
    "/sqlite-viewer",
    "/csv-viewer",
    "/jsonl-viewer",
    "/heic-viewer",
    "/xps-viewer",
  ];

  function fetchUrl(urlPath) {
    return new Promise((resolve, reject) => {
      const req = http.get(`http://${targetHost}:${targetPort}${urlPath}`, (res) => {
        let data = "";
        res.on("data", (chunk) => (data += chunk));
        res.on("end", () => resolve({ statusCode: res.statusCode, body: data, headers: res.headers }));
      });
      req.on("error", reject);
    });
  }

  async function verifyHttp() {
    let failedRoutes = 0;
    let failedChunks = 0;
    const httpAssets = new Set();

    for (const route of testRoutes) {
      try {
        const res = await fetchUrl(route);
        if (res.statusCode !== 200) {
          console.error(`❌ Route HTTP ${res.statusCode}: ${route}`);
          failedRoutes++;
        } else {
          console.log(`✅ Route 200 OK: ${route}`);
          let match;
          while ((match = assetRegex.exec(res.body)) !== null) {
            httpAssets.add(match[1]);
          }
        }
      } catch (err) {
        console.error(`❌ Failed to fetch route ${route}: ${err.message}`);
        failedRoutes++;
      }
    }

    console.log(`\nProbing ${httpAssets.size} referenced HTTP static chunks...`);
    for (const assetPath of httpAssets) {
      try {
        const res = await fetchUrl(`/_next/static/${assetPath}`);
        if (res.statusCode !== 200) {
          console.error(`❌ Chunk HTTP ${res.statusCode}: /_next/static/${assetPath}`);
          failedChunks++;
        }
      } catch (err) {
        console.error(`❌ Failed chunk request /_next/static/${assetPath}: ${err.message}`);
        failedChunks++;
      }
    }

    if (failedRoutes > 0 || failedChunks > 0) {
      console.error(`❌ HTTP Verification Failed: ${failedRoutes} bad routes, ${failedChunks} bad chunks.`);
      process.exit(1);
    } else {
      console.log(`\n✅ HTTP Verification Passed: All routes and ${httpAssets.size} static chunks returned 200 OK.`);
    }
  }

  verifyHttp();
} else {
  console.log("\n💡 Note: Pass '--http' flag to run live HTTP server route/chunk verification.");
  console.log("==========================================");
  console.log("✅ Build verification completed successfully.");
  console.log("==========================================");
}
