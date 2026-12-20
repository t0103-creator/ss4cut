const retouchPresets = {
 natural: { skin: 38, light: 24, tone: 'neutral' },
 clear: { skin: 50, light: 42, tone: 'clear' },
 warm: { skin: 34, light: 25, tone: 'warm' },
 mono: { skin: 32, light: 20, tone: 'mono' },
 original: { skin: 0, light: 0, tone: 'neutral' },
}

const detectedFaces = new WeakMap()
let faceDetector

function inspectFaceAreas(photos) {
 if (location.protocol === 'file:') return Promise.resolve(false)
 faceDetector ??= import('./assets/vision/vision_bundle.mjs')
  .then(async ({ FilesetResolver, FaceDetector }) => {
   const assets = await FilesetResolver.forVisionTasks('./assets/vision')
   return FaceDetector.createFromOptions(assets, {
    baseOptions: { modelAssetPath: './assets/vision/blaze_face_short_range.tflite', delegate: 'CPU' },
    runningMode: 'IMAGE',
    minDetectionConfidence: .55,
   })
  }).catch(() => null)
 return faceDetector.then(detector => {
  if (!detector) return false
  const sample = document.createElement('canvas')
  const context = sample.getContext('2d')
  let updated = false
  for (const photo of photos) {
   if (detectedFaces.has(photo)) continue
   const scale = Math.min(1, 480 / photo.width)
   sample.width = Math.round(photo.width * scale)
   sample.height = Math.round(photo.height * scale)
   context.drawImage(photo, 0, 0, sample.width, sample.height)
   try {
    const faces = detector.detect(sample).detections.map(({ boundingBox: box }) => [
     (box.originX + box.width * .5) / sample.width,
     (box.originY + box.height * .54) / sample.height,
     box.width * .54 / sample.width,
     box.height * .61 / sample.height,
    ])
    detectedFaces.set(photo, faces)
    updated = true
   } catch {
    // The skin-color mask remains available if detection fails on this photo.
   }
  }
  return updated
 })
}

function softenChannel(source, current, left, right, above, below, strength) {
 const a = source[left], b = source[right], c = source[above], d = source[below]
 const edge = Math.max(Math.abs(a - current), Math.abs(b - current), Math.abs(c - current), Math.abs(d - current))
 return current + ((a + b + c + d) / 4 - current) * strength * Math.max(0, 1 - edge / 38)
}

function retouchSlot(context, [x, y, width, height], photo, { skin, light, tone }, [cropX, cropY, cropWidth, cropHeight]) {
 if (!skin && !light && tone === 'neutral') return
 const pixels = context.getImageData(x, y, width, height)
 const data = pixels.data
 const faces = detectedFaces.get(photo)?.map(([cx, cy, rx, ry]) => [
  (cx * photo.width - cropX) * width / cropWidth,
  (cy * photo.height - cropY) * height / cropHeight,
  cropWidth / (rx * photo.width * width),
  cropHeight / (ry * photo.height * height),
 ])
 const smooth = skin / 100 * .72
 const exposure = light / 100 * .29
 const source = smooth && faces?.length !== 0 ? new Uint8ClampedArray(data) : data
 const step = Math.max(2, Math.round(width / 235))
 const rowStride = width * 4
 const horizontal = step * 4, vertical = step * rowStride

 for (let row = 0; row < height; row++) {
  for (let col = 0; col < width; col++) {
   const i = row * rowStride + col * 4
   let red = source[i], green = source[i + 1], blue = source[i + 2]
   // A broad skin-color mask limits smoothing to skin-like colors within faces.
   const chroma = red - blue
   const skinWeight = smooth && red > green && green >= blue - 5 && chroma > 8 && chroma < 115
    ? Math.min(1, (chroma - 8) / 16, (115 - chroma) / 32, (red - green) / 12)
    : 0
   if (skinWeight && source !== data && col >= step && col < width - step && row >= step && row < height - step) {
    let area = faces ? 0 : .62
    if (faces) {
     for (const [cx, cy, invX, invY] of faces) {
      const dx = (col - cx) * invX, dy = (row - cy) * invY
      area = Math.max(area, 1 - dx * dx - dy * dy)
     }
     area = Math.min(1, area * 2.5)
    }
    if (area > 0) {
     const left = i - horizontal, right = i + horizontal, above = i - vertical, below = i + vertical
     // Sharp edges stay intact instead of blurring eyes, hair and outlines.
     const strength = smooth * area * skinWeight
     red = softenChannel(source, red, left, right, above, below, strength)
     green = softenChannel(source, green, left + 1, right + 1, above + 1, below + 1, strength)
     blue = softenChannel(source, blue, left + 2, right + 2, above + 2, below + 2, strength)
    }
   }
   const luminance = .299 * red + .587 * green + .114 * blue
   const lift = luminance * (1 - luminance / 255) * exposure
   if (tone === 'mono') {
    data[i] = data[i + 1] = data[i + 2] = luminance + lift
   } else {
    data[i] = red + lift + (tone === 'warm' ? 6 : 0)
    data[i + 1] = green + lift + (tone === 'warm' ? 2 : 0)
    data[i + 2] = blue + lift + (tone === 'warm' ? -5 : tone === 'clear' ? 4 : 0)
   }
  }
 }
 context.putImageData(pixels, x, y)
}
