const Jimp = require("jimp");
const fs = require('fs');

const inDir = "C:\\Users\\ThinkPad X280\\.gemini\\antigravity-ide\\brain\\98fafedb-e427-4867-81a3-3840e9a2beca\\";
const outDir = "c:\\Users\\ThinkPad X280\\gamekids\\public\\assets\\";

if (!fs.existsSync(outDir)) {
    fs.mkdirSync(outDir, { recursive: true });
}

const images = [
    { in: "tomato_asset_1780214004364.png", out: "tomato.png" },
    { in: "egg_asset_1780214018627.png", out: "egg.png" },
    { in: "meat_asset_1780214031802.png", out: "meat.png" },
    { in: "carrot_asset_1780214046050.png", out: "carrot.png" },
    { in: "pan_asset_1780214061750.png", out: "pan.png" },
];

async function processImages() {
    for (const img of images) {
        try {
            console.log(`Processing ${img.in}...`);
            const image = await Jimp.read(inDir + img.in);
            
            image.scan(0, 0, image.bitmap.width, image.bitmap.height, function(x, y, idx) {
                const red = this.bitmap.data[idx + 0];
                const green = this.bitmap.data[idx + 1];
                const blue = this.bitmap.data[idx + 2];
                if (red > 240 && green > 240 && blue > 240) {
                    this.bitmap.data[idx + 3] = 0; 
                }
            });
            image.resize(128, 128);
            
            await image.writeAsync(outDir + img.out);
            console.log(`Saved ${img.out}`);
        } catch (e) {
            console.error(`Error processing ${img.in}`, e);
        }
    }
}
processImages();
