/**
 * lib/imageUtils.ts
 *
 * Client-side helper functions for resizing, compressing,
 * scaling, and adjusting business logo images.
 */

export interface LogoAdjustOptions {
    sourceUrl: string;
    scale?: number;             // Zoom level (0.5 to 3.0, default 1.0)
    offsetX?: number;           // Pan horizontal offset (-100 to 100% of frame)
    offsetY?: number;           // Pan vertical offset (-100 to 100% of frame)
    outputSize?: number;        // Output canvas resolution (default 512px)
    backgroundColor?: string;   // "transparent" | "#ffffff" | custom hex
}

/**
 * Loads an image from a dataURL or remote URL.
 */
export function loadImage(src: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
        const img = new window.Image();
        img.crossOrigin = "anonymous";
        img.onload = () => resolve(img);
        img.onerror = (err) => reject(new Error("Failed to load image: " + err));
        img.src = src;
    });
}

/**
 * Reads a File object and returns a base64 Data URL.
 */
export function readFileAsDataUrl(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => {
            if (typeof reader.result === "string") {
                resolve(reader.result);
            } else {
                reject(new Error("Failed to read file as Data URL"));
            }
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}

/**
 * Downscales and compresses large images (e.g. 10MB camera shots or 4000x4000 assets)
 * to a lightweight, receipt-optimized resolution (< 150KB) while preserving aspect ratio.
 */
export async function resizeAndCompressImage(
    fileOrDataUrl: File | string,
    maxDimension = 600,
    quality = 0.9
): Promise<string> {
    const rawDataUrl = typeof fileOrDataUrl === "string"
        ? fileOrDataUrl
        : await readFileAsDataUrl(fileOrDataUrl);

    try {
        const img = await loadImage(rawDataUrl);
        const { width, height } = img;

        if (width <= maxDimension && height <= maxDimension && rawDataUrl.length < 300_000) {
            // Already reasonably sized
            return rawDataUrl;
        }

        const ratio = Math.min(maxDimension / width, maxDimension / height, 1);
        const targetW = Math.round(width * ratio);
        const targetH = Math.round(height * ratio);

        const canvas = document.createElement("canvas");
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext("2d");
        if (!ctx) return rawDataUrl;

        // High quality downscaling
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(img, 0, 0, targetW, targetH);

        // Keep PNG format to preserve alpha channel transparency
        return canvas.toDataURL("image/png", quality);
    } catch (err) {
        console.warn("[imageUtils] resize failed, falling back to raw dataUrl:", err);
        return rawDataUrl;
    }
}

/**
 * Crops, scales, and centers an image onto a square output canvas
 * according to user-selected zoom and pan coordinates.
 */
export async function cropAndScaleLogo(options: LogoAdjustOptions): Promise<string> {
    const {
        sourceUrl,
        scale = 1.0,
        offsetX = 0,
        offsetY = 0,
        outputSize = 512,
        backgroundColor = "transparent",
    } = options;

    const img = await loadImage(sourceUrl);
    const canvas = document.createElement("canvas");
    canvas.width = outputSize;
    canvas.height = outputSize;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Could not get canvas context");

    // Clear background
    ctx.clearRect(0, 0, outputSize, outputSize);
    if (backgroundColor && backgroundColor !== "transparent") {
        ctx.fillStyle = backgroundColor;
        ctx.fillRect(0, 0, outputSize, outputSize);
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";

    // Calculate base fit (contain mode)
    const baseRatio = Math.min(outputSize / img.width, outputSize / img.height);
    const drawWidth = img.width * baseRatio * scale;
    const drawHeight = img.height * baseRatio * scale;

    // Center in canvas + user offset
    const centerX = (outputSize - drawWidth) / 2 + offsetX * (outputSize / 200);
    const centerY = (outputSize - drawHeight) / 2 + offsetY * (outputSize / 200);

    ctx.drawImage(img, centerX, centerY, drawWidth, drawHeight);

    return canvas.toDataURL("image/png", 0.95);
}
