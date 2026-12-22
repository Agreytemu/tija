import fs from "node:fs";

const sourcePath = "src/data/tanzania-locations.json";
const outputPath = "src/data/tanzania-locations.compact.json";
const source = JSON.parse(fs.readFileSync(sourcePath, "utf8").replace(/^\uFEFF/, ""));

const clean = (value) => String(value ?? "").replace(/\s+/g, " ").trim();

const compact = {
  regions: Object.entries(source).map(([regionName, districts]) => ({
    name: clean(regionName),
    districts: Object.entries(districts).map(([districtName, district]) => ({
      name: clean(districtName),
      wards: Object.entries(district.wards ?? {}).map(([wardName, ward]) => ({
        name: clean(wardName),
        streets: (ward.streets ?? []).map(clean).filter(Boolean),
        villages: (ward.villages ?? []).map(clean).filter(Boolean),
      })),
    })),
  })),
};

fs.writeFileSync(outputPath, JSON.stringify(compact));
console.log(`regions=${compact.regions.length} bytes=${fs.statSync(outputPath).size}`);
