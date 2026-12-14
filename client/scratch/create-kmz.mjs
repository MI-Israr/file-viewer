import JSZip from "jszip";
import fs from "fs";
import path from "path";

const kmlContent = `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2">
<Document>
<name>Sample Map Package</name>
<description>A fictional KMZ map package with placemarks, a path, a polygon and embedded resources. No real sensitive locations.</description>
<Style id="markerStyle"><IconStyle><Icon><href>icon.png</href><scale>1.0</scale></Icon></IconStyle></Style>
<Style id="lineStyle"><LineStyle><color>ffff0000</color><width>3</width></LineStyle></Style>
<Style id="polyStyle"><LineStyle><color>ff00ff00</color><width>2</width></LineStyle><PolyStyle><color>8000ff00</color></PolyStyle></Style>
<Folder><name>Points of Interest</name>
<Placemark><name>Trailhead</name><description>Fictional trailhead</description><styleUrl>#markerStyle</styleUrl><Point><coordinates>8.45750,46.55470,0</coordinates></Point><ExtendedData><Data name="type"><value>trailhead</value></Data></ExtendedData></Placemark>
<Placemark><name>Viewpoint</name><description>Fictional viewpoint</description><styleUrl>#markerStyle</styleUrl><Point><coordinates>8.46380,46.56120,0</coordinates></Point><ExtendedData><Data name="type"><value>viewpoint</value></Data></ExtendedData></Placemark>
</Folder>
<Folder><name>Paths and Areas</name>
<Placemark><name>Access Path</name><description>Fictional access path</description><styleUrl>#lineStyle</styleUrl><LineString><coordinates>8.45750,46.55470,0 8.45900,46.55600,0 8.46100,46.55800,0 8.46380,46.56120,0</coordinates></LineString></Placemark>
<Placemark><name>Park Area</name><description>Fictional park boundary</description><styleUrl>#polyStyle</styleUrl><Polygon><outerBoundaryIs><LinearRing><coordinates>8.45500,46.55300,0 8.46000,46.55300,0 8.46000,46.55700,0 8.45500,46.55700,0 8.45500,46.55300,0</coordinates></LinearRing></outerBoundaryIs></Polygon><ExtendedData><Data name="area_sqm"><value>240000</value></Data></ExtendedData></Placemark>
</Folder>
</Document>
</kml>`;

// 1x1 red PNG (base64)
const png1x1 = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwADhQGAWjR9awAAAABJRU5ErkJggg==",
  "base64",
);

async function main() {
  const zip = new JSZip();
  zip.file("doc.kml", kmlContent);
  zip.file("icon.png", png1x1);
  zip.file("overlay.png", png1x1);
  const buf = await zip.generateAsync({
    type: "nodebuffer",
    compression: "DEFLATE",
  });
  const outDir = path.join("public", "samples", "kmz");
  if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, "sample-map-package.kmz"), buf);
  console.log("KMZ created:", buf.length, "bytes");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
