/**
 * ai_rgb_to_cmyk.jsx — Illustrator ExtendScript for RGB→CMYK batch conversion
 *
 * Config JSON: { files, outputDir, progressFile, phase, tmpDir }
 * phase: "export_images" | "convert" | "reimport_images"
 */

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function readFile(path) {
    var f = new File(path);
    if (!f.exists) throw new Error("File not found: " + path);
    f.open("r");
    f.encoding = "UTF-8";
    var content = f.read();
    f.close();
    return content;
}

function writeFile(path, content) {
    var f = new File(path);
    f.open("w");
    f.encoding = "UTF-8";
    f.write(content);
    f.close();
}

function writeProgress(progressFile, message) {
    var f = new File(progressFile);
    f.open("a");
    f.encoding = "UTF-8";
    f.writeln(message);
    f.close();
}

function parseJSON(str) {
    return eval("(" + str + ")");
}

// ---------------------------------------------------------------------------
// Gray→K conversion
// ---------------------------------------------------------------------------

var GRAY_CMY_THRESHOLD = 9;
var K_ROUNDING_ENABLED = true;
var K_ROUNDING_THRESHOLD = 93;

function isGrayishCMYK(color) {
    if (!(color.typename === "CMYKColor")) return false;
    var maxCMY = Math.max(color.cyan, color.magenta, color.yellow);
    var minCMY = Math.min(color.cyan, color.magenta, color.yellow);
    return (maxCMY - minCMY) <= GRAY_CMY_THRESHOLD;
}

function toKOnlyCMYK(color) {
    var c = color.cyan / 100;
    var m = color.magenta / 100;
    var y = color.yellow / 100;
    var k = color.black / 100;
    var maxCMY = Math.max(c, m, y);
    var newK = Math.round((1 - (1 - maxCMY) * (1 - k)) * 100);
    if (K_ROUNDING_ENABLED && newK >= K_ROUNDING_THRESHOLD) newK = 100;
    var nc = new CMYKColor();
    nc.cyan = 0; nc.magenta = 0; nc.yellow = 0; nc.black = newK;
    return nc;
}

function fixColorIfGray(item) {
    var count = 0;
    try {
        if (item.filled) {
            var fill = item.fillColor;
            if (fill && fill.typename === "CMYKColor" && isGrayishCMYK(fill)) {
                item.fillColor = toKOnlyCMYK(fill);
                count++;
            }
        }
    } catch (e) {}
    try {
        if (item.stroked) {
            var stroke = item.strokeColor;
            if (stroke && stroke.typename === "CMYKColor" && isGrayishCMYK(stroke)) {
                item.strokeColor = toKOnlyCMYK(stroke);
                count++;
            }
        }
    } catch (e) {}
    return count;
}

function processPageItems(items) {
    var count = 0;
    for (var i = 0; i < items.length; i++) {
        var item = items[i];
        if (item.typename === "PathItem") {
            count += fixColorIfGray(item);
        } else if (item.typename === "CompoundPathItem") {
            try { count += processPageItems(item.pathItems); } catch (e) {}
        } else if (item.typename === "GroupItem") {
            count += processPageItems(item.pageItems);
        } else if (item.typename === "TextFrame") {
            try {
                var chars = item.textRange.characters;
                for (var j = 0; j < chars.length; j++) {
                    try {
                        var fill = chars[j].characterAttributes.fillColor;
                        if (fill && fill.typename === "CMYKColor" && isGrayishCMYK(fill)) {
                            chars[j].characterAttributes.fillColor = toKOnlyCMYK(fill);
                            count++;
                        }
                    } catch (e2) {}
                }
            } catch (e) {}
        }
    }
    return count;
}

function fixBlackTextInDoc(doc) {
    var total = 0;
    for (var i = 0; i < doc.layers.length; i++) {
        total += processPageItems(doc.layers[i].pageItems);
    }
    return total;
}

// ---------------------------------------------------------------------------
// Raster item helpers
// ---------------------------------------------------------------------------

function collectRasterItems(items, result) {
    for (var i = 0; i < items.length; i++) {
        var item = items[i];
        if (item.typename === "RasterItem") {
            result.push(item);
        } else if (item.typename === "GroupItem") {
            collectRasterItems(item.pageItems, result);
        }
    }
}

// ---------------------------------------------------------------------------
// Phase 1: Export embedded images as TIFF
// ---------------------------------------------------------------------------

function phaseExportImages(config) {
    var files = config.files;
    var tmpDir = config.tmpDir;
    var progressFile = config.progressFile;

    writeProgress(progressFile, "STARTED:" + files.length);

    for (var i = 0; i < files.length; i++) {
        var inputFile = new File(files[i]);
        writeProgress(progressFile, "PROCESSING:" + (i + 1) + ":" + files.length + ":" + inputFile.name);

        try {
            var doc = app.open(inputFile);
            var baseName = inputFile.name.replace(/\.ai$/i, "");

            // Collect raster items
            var rasters = [];
            for (var li = 0; li < doc.layers.length; li++) {
                collectRasterItems(doc.layers[li].pageItems, rasters);
            }

            // Export each raster as TIFF via temp document
            var imgInfo = [];
            for (var ri = 0; ri < rasters.length; ri++) {
                var raster = rasters[ri];
                try {
                    var pos = raster.position;
                    var w = raster.width;
                    var h = raster.height;

                    // Copy raster to temp doc and export
                    doc.selection = null;
                    raster.selected = true;
                    app.copy();

                    var tempDoc = app.documents.add(DocumentColorSpace.RGB, w, h);
                    app.paste();

                    var tifPath = tmpDir + "/" + baseName + "_img" + ri + ".psd";
                    var tifFile = new File(tifPath);
                    var exportOpts = new ExportOptionsPhotoshop();
                    exportOpts.resolution = 300;
                    exportOpts.antiAliasing = true;
                    tempDoc.exportFile(tifFile, ExportType.PHOTOSHOP, exportOpts);
                    tempDoc.close(SaveOptions.DONOTSAVECHANGES);
                    doc.activate();

                    imgInfo.push({
                        index: ri,
                        path: tifPath,
                        x: pos[0],
                        y: pos[1],
                        w: w,
                        h: h
                    });
                } catch (e) {
                    writeProgress(progressFile, "INFO:" + inputFile.name + ":Image " + ri + " export failed - " + e.message);
                }
            }

            doc.selection = null;

            // Write image info JSON for this file
            var infoPath = tmpDir + "/" + baseName + "_images.json";
            var jsonStr = "[";
            for (var j = 0; j < imgInfo.length; j++) {
                if (j > 0) jsonStr += ",";
                jsonStr += '{"index":' + imgInfo[j].index
                    + ',"path":"' + imgInfo[j].path.replace(/\\/g, '\\\\') + '"'
                    + ',"x":' + imgInfo[j].x
                    + ',"y":' + imgInfo[j].y
                    + ',"w":' + imgInfo[j].w
                    + ',"h":' + imgInfo[j].h + '}';
            }
            jsonStr += "]";
            writeFile(infoPath, jsonStr);

            doc.close(SaveOptions.DONOTSAVECHANGES);
            writeProgress(progressFile, "SUCCESS:" + inputFile.name + ":" + rasters.length + " images exported");

        } catch (e) {
            writeProgress(progressFile, "ERROR:" + inputFile.name + ":" + e.message);
            try { if (app.documents.length > 0) app.documents[0].close(SaveOptions.DONOTSAVECHANGES); } catch (e2) {}
        }
    }

    // Close any documents left open
    while (app.documents.length > 0) {
        try { app.documents[0].close(SaveOptions.DONOTSAVECHANGES); } catch (e) {}
    }

    writeProgress(progressFile, "PHASE_DONE:export_images");
}

// ---------------------------------------------------------------------------
// Pre-convert RGB colors to CMYK using convertSampleColor (color-managed)
// ---------------------------------------------------------------------------

var _cmykCache = {};

function rgbToCmykColor(r, g, b) {
    var key = Math.round(r) + "," + Math.round(g) + "," + Math.round(b);
    if (!_cmykCache[key]) {
        _cmykCache[key] = app.convertSampleColor(
            ImageColorSpace.RGB, [r, g, b],
            ImageColorSpace.CMYK,
            ColorConvertPurpose.defaultpurpose
        );
    }
    var arr = _cmykCache[key];
    var c = new CMYKColor();
    c.cyan = arr[0];
    c.magenta = arr[1];
    c.yellow = arr[2];
    c.black = arr[3];
    return c;
}

function preConvertPathColors(item) {
    var count = 0;
    try {
        if (item.filled && item.fillColor && item.fillColor.typename === "RGBColor") {
            var fill = item.fillColor;
            item.fillColor = rgbToCmykColor(fill.red, fill.green, fill.blue);
            count++;
        }
    } catch (e) {}
    try {
        if (item.stroked && item.strokeColor && item.strokeColor.typename === "RGBColor") {
            var stroke = item.strokeColor;
            item.strokeColor = rgbToCmykColor(stroke.red, stroke.green, stroke.blue);
            count++;
        }
    } catch (e) {}
    return count;
}

function preConvertItemColors(items) {
    var count = 0;
    for (var i = 0; i < items.length; i++) {
        var item = items[i];
        if (item.typename === "PathItem") {
            count += preConvertPathColors(item);
        } else if (item.typename === "CompoundPathItem") {
            try { count += preConvertItemColors(item.pathItems); } catch (e) {}
        } else if (item.typename === "GroupItem") {
            count += preConvertItemColors(item.pageItems);
        } else if (item.typename === "TextFrame") {
            try {
                var chars = item.textRange.characters;
                for (var j = 0; j < chars.length; j++) {
                    try {
                        var fill = chars[j].characterAttributes.fillColor;
                        if (fill && fill.typename === "RGBColor") {
                            chars[j].characterAttributes.fillColor = rgbToCmykColor(fill.red, fill.green, fill.blue);
                            count++;
                        }
                    } catch (e2) {}
                    try {
                        var stroke = chars[j].characterAttributes.strokeColor;
                        if (stroke && stroke.typename === "RGBColor") {
                            chars[j].characterAttributes.strokeColor = rgbToCmykColor(stroke.red, stroke.green, stroke.blue);
                            count++;
                        }
                    } catch (e3) {}
                }
            } catch (e) {}
        }
    }
    return count;
}

function preConvertAllColors(doc) {
    _cmykCache = {};
    var total = 0;
    for (var i = 0; i < doc.layers.length; i++) {
        total += preConvertItemColors(doc.layers[i].pageItems);
    }
    return total;
}

// ---------------------------------------------------------------------------
// Phase 2: Convert to CMYK + reimport converted images + fix grays
// ---------------------------------------------------------------------------

function phaseConvert(config) {
    var files = config.files;
    var outputDir = config.outputDir;
    var tmpDir = config.tmpDir;
    var progressFile = config.progressFile;

    var enableGrayToK = (config.enableGrayToK !== false);
    var grayThreshold = (config.grayThreshold !== undefined) ? parseInt(config.grayThreshold) : 9;
    var enableKRounding = (config.enableKRounding !== false);
    var kRoundingThreshold = (config.kRoundingThreshold !== undefined) ? parseInt(config.kRoundingThreshold) : 93;
    var enablePreConvert = (config.enablePreConvert !== false);

    GRAY_CMY_THRESHOLD = grayThreshold;
    K_ROUNDING_ENABLED = enableKRounding;
    K_ROUNDING_THRESHOLD = kRoundingThreshold;

    var totalFiles = files.length;
    var successCount = 0;
    var skipCount = 0;
    var errorCount = 0;

    writeProgress(progressFile, "STARTED:" + totalFiles);

    for (var i = 0; i < totalFiles; i++) {
        var inputFile = new File(files[i]);
        var baseName = inputFile.name.replace(/\.ai$/i, "");
        var outputPath = outputDir + "/" + baseName + "_cmyk.ai";

        writeProgress(progressFile, "PROCESSING:" + (i + 1) + ":" + totalFiles + ":" + inputFile.name);

        try {
            var doc = app.open(inputFile);

            if (doc.documentColorSpace === DocumentColorSpace.CMYK) {
                writeProgress(progressFile, "SKIP:" + inputFile.name + ":Already CMYK");
                skipCount++;
                doc.close(SaveOptions.DONOTSAVECHANGES);
                continue;
            }

            // Reimport converted images (if any)
            var infoPath = tmpDir + "/" + baseName + "_images.json";
            var infoFile = new File(infoPath);
            if (infoFile.exists) {
                try {
                    var imgInfoStr = readFile(infoPath);
                    var imgInfo = parseJSON(imgInfoStr);

                    // Collect current rasters to replace
                    var rasters = [];
                    for (var li = 0; li < doc.layers.length; li++) {
                        collectRasterItems(doc.layers[li].pageItems, rasters);
                    }

                    // Replace each raster with converted version
                    for (var j = 0; j < imgInfo.length; j++) {
                        var info = imgInfo[j];
                        var convertedPath = info.path.replace(/\.psd$/, "_cmyk.psd");
                        var convertedFile = new File(convertedPath);

                        if (convertedFile.exists && info.index < rasters.length) {
                            try {
                                var origRaster = rasters[info.index];
                                var placed = doc.placedItems.add();
                                placed.file = convertedFile;
                                placed.position = [info.x, info.y];
                                placed.width = info.w;
                                placed.height = info.h;

                                // Move to same stacking position as original (just above it)
                                placed.move(origRaster, ElementPlacement.PLACEBEFORE);

                                placed.embed();
                                origRaster.remove();
                                writeProgress(progressFile, "INFO:" + inputFile.name + ":Reimported image " + info.index);
                            } catch (e) {
                                writeProgress(progressFile, "INFO:" + inputFile.name + ":Reimport failed for image " + info.index + " - " + e.message);
                            }
                        }
                    }
                } catch (e) {
                    writeProgress(progressFile, "INFO:" + inputFile.name + ":Image reimport skipped - " + e.message);
                }
            }

            // Pre-convert all RGB colors to CMYK using color-managed conversion
            if (enablePreConvert) {
                var preConvertCount = preConvertAllColors(doc);
                if (preConvertCount > 0) {
                    writeProgress(progressFile, "INFO:" + inputFile.name + ":Pre-converted " + preConvertCount + " RGB colors to CMYK");
                }
            }

            // Convert document color space to CMYK
            app.executeMenuCommand("doc-color-cmyk");

            // Fix gray to K-only
            if (enableGrayToK) {
                var fixedCount = fixBlackTextInDoc(doc);
                if (fixedCount > 0) {
                    writeProgress(progressFile, "INFO:" + inputFile.name + ":Fixed " + fixedCount + " gray items to K-only");
                }
            }

            // Save
            var outFile = new File(outputPath);
            var saveOpts = new IllustratorSaveOptions();
            saveOpts.pdfCompatible = true;
            saveOpts.compressed = true;
            doc.saveAs(outFile, saveOpts);
            doc.close(SaveOptions.DONOTSAVECHANGES);

            successCount++;
            writeProgress(progressFile, "SUCCESS:" + inputFile.name);

        } catch (e) {
            errorCount++;
            writeProgress(progressFile, "ERROR:" + inputFile.name + ":" + e.message);
            try { if (app.documents.length > 0) app.documents[0].close(SaveOptions.DONOTSAVECHANGES); } catch (e2) {}
        }
    }

    // Close any documents left open
    while (app.documents.length > 0) {
        try { app.documents[0].close(SaveOptions.DONOTSAVECHANGES); } catch (e) {}
    }

    writeProgress(progressFile, "DONE:" + successCount + ":" + skipCount + ":" + errorCount + ":" + totalFiles);
}

// ---------------------------------------------------------------------------
// Entry point
// ---------------------------------------------------------------------------

function main() {
    var scriptFile = new File($.fileName);
    var scriptDir = scriptFile.parent;
    var configPath = scriptDir.fsName + "/ai_rgb_to_cmyk_config.json";

    var configStr = readFile(configPath);
    var config = parseJSON(configStr);

    var phase = config.phase || "convert";

    if (phase === "export_images") {
        phaseExportImages(config);
    } else if (phase === "convert") {
        phaseConvert(config);
    }
}

main();
