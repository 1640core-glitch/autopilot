/**
 * ps_convert_cmyk.jsx — Photoshop ExtendScript
 * Converts TIFF images from RGB to CMYK using Japan Color 2001 Coated profile.
 *
 * Config JSON: { images: ["/path/to/img.tif", ...], progressFile: "/path/to/progress.txt" }
 */

function readFile(path) {
    var f = new File(path);
    if (!f.exists) throw new Error("File not found: " + path);
    f.open("r");
    f.encoding = "UTF-8";
    var content = f.read();
    f.close();
    return content;
}

function writeProgress(progressFile, message) {
    var f = new File(progressFile);
    f.open("a");
    f.encoding = "UTF-8";
    f.writeln(message);
    f.close();
}

function main() {
    var scriptFile = new File($.fileName);
    var scriptDir = scriptFile.parent;
    var configPath = scriptDir.fsName + "/ps_convert_config.json";

    var configStr = readFile(configPath);
    var config = eval("(" + configStr + ")");

    var enablePsConvert = (config.enablePsConvert !== false);
    var images = config.images;
    var progressFile = config.progressFile;
    var total = images.length;
    var success = 0;
    var errors = 0;

    writeProgress(progressFile, "PS_STARTED:" + total);

    for (var i = 0; i < total; i++) {
        var imgPath = images[i];
        var imgFile = new File(imgPath);
        var outPath = imgPath.replace(/\.psd$/, "_cmyk.psd");

        writeProgress(progressFile, "PS_PROCESSING:" + (i + 1) + ":" + total + ":" + imgFile.name);

        try {
            var doc = app.open(imgFile);

            // Only convert if RGB and enablePsConvert
            if (doc.mode === DocumentMode.RGB && enablePsConvert) {
                doc.convertProfile(
                    "Japan Color 2001 Coated",
                    Intent.PERCEPTUAL,
                    true,   // blackPointCompensation
                    true    // dither
                );
            }

            // Save as PSD (preserves transparency)
            var opts = new PhotoshopSaveOptions();
            opts.embedColorProfile = true;
            opts.alphaChannels = true;

            var outFile = new File(outPath);
            doc.saveAs(outFile, opts, true);
            doc.close(SaveOptions.DONOTSAVECHANGES);

            success++;
            writeProgress(progressFile, "PS_SUCCESS:" + imgFile.name);

        } catch (e) {
            errors++;
            writeProgress(progressFile, "PS_ERROR:" + imgFile.name + ":" + e.message);
            try { if (app.documents.length > 0) app.documents[0].close(SaveOptions.DONOTSAVECHANGES); } catch (e2) {}
        }
    }

    // Close any documents left open
    while (app.documents.length > 0) {
        try { app.documents[0].close(SaveOptions.DONOTSAVECHANGES); } catch (e) {}
    }

    writeProgress(progressFile, "PS_DONE:" + success + ":" + errors + ":" + total);
}

main();
