import sharp from 'sharp';

export const DOC_IMAGE_WIDTH = 2400;

/**
 * Resize doc screenshots to a consistent width without cropping content.
 * Pass `maxHeight` only when an explicit height limit is required.
 */
export async function normalizeDocPng(inputPath, outputPath, options = {}) {
  const targetWidth = options.width ?? DOC_IMAGE_WIDTH;
  const maxHeight = options.maxHeight ?? null;
  const trim = options.trim ?? false;

  let pipeline = sharp(inputPath);

  if (trim) {
    pipeline = pipeline.trim({ threshold: 14 });
  }

  const resized = pipeline.resize({
    width: targetWidth,
    kernel: sharp.kernel.lanczos3,
    withoutEnlargement: false,
  });

  const buffer = await resized.png().toBuffer();
  const meta = await sharp(buffer).metadata();
  const width = meta.width ?? targetWidth;
  const height = meta.height ?? 0;

  let outputPipeline = sharp(buffer);

  if (maxHeight && height > maxHeight) {
    outputPipeline = outputPipeline.extract({
      left: 0,
      top: 0,
      width,
      height: maxHeight,
    });
  }

  await outputPipeline
    .sharpen({ sigma: 0.5, m1: 0.4, m2: 0.3 })
    .png({ compressionLevel: 8, effort: 10 })
    .toFile(outputPath);

  return sharp(outputPath).metadata();
}
