const frameLayouts = {
 portrait: { width: 1200, height: 1776, top: 58, rowStep: 766, photoWidth: 540, photoHeight: 744, footer: 1600, caption: 1710 },
 landscape: { width: 1776, height: 1200, top: 48, rowStep: 490, photoWidth: 828, photoHeight: 466, footer: 1030, caption: 1138 },
}

function frameLayout(portrait) {
 return portrait ? frameLayouts.portrait : frameLayouts.landscape
}

function frameSlot(portrait, index) {
 const layout = frameLayout(portrait)
 return [48 + index % 2 * (layout.photoWidth + 24), layout.top + Math.floor(index / 2) * layout.rowStep, layout.photoWidth, layout.photoHeight]
}

function matchesFrameLayout(width, height, portrait) {
 const layout = frameLayout(portrait)
 if (width === layout.width && height === layout.height) return true
 return width === 1200 && (portrait ? height === 3552 || height === 3600 : height === 1130)
}

function reflowLegacyFrame(image, portrait) {
 const canvas = document.createElement('canvas')
 const layout = frameLayout(portrait)
 canvas.width = layout.width
 canvas.height = layout.height
 const context = canvas.getContext('2d')
 if (!portrait) {
  // Keep the trim and gutters at their original thickness as the openings grow.
  remapFrame(context, image, [0, 48, 588, 612, 1152, 1200], [0, 48, 876, 900, 1728, 1776],
   [0, 48, 453, 477, 882, 918, 1130], [0, 48, 514, 538, 1004, 1030, 1200])
  return canvas
 }
 // Extend the frame background, then replace each opening with its original trim and artwork.
 context.drawImage(image, 38, 120, 1, 1, 0, 0, canvas.width, canvas.height)
 const footer = frameLayouts.portrait.footer
 for (const edgeX of [0, 1160]) {
  context.drawImage(image, edgeX, 48, 40, 3350, edgeX, 48, 40, footer - 48)
 }
 context.drawImage(image, 0, 0, image.width, 48, 0, 0, canvas.width, 48)
 for (let i = 0; i < 4; i++) {
  const [x, y, width, height] = frameSlot(true, i)
  const oldX = [52, 600, 1148]
  const newX = [x - 8, x + width / 2, x + width + 8]
  const oldY = [52, 352, 578, 878].map(value => value + 840 * i)
  const newY = [y - 8, y + 142, y + height - 142, y + height + 8]
  context.clearRect(newX[0], newY[0], width + 16, height + 16)
  for (let row = 0; row < 3; row++) {
   for (let col = 0; col < 2; col++) {
    context.drawImage(image, oldX[col], oldY[row], oldX[col + 1] - oldX[col], oldY[row + 1] - oldY[row],
     newX[col], newY[row], newX[col + 1] - newX[col], newY[row + 1] - newY[row])
   }
  }
 }
 context.clearRect(0, footer, canvas.width, canvas.height - footer)
 context.drawImage(image, 0, 3398, image.width, image.height - 3398, 0, footer, canvas.width, canvas.height - footer)
 return canvas
}

function remapFrame(context, image, sourceX, targetX, sourceY, targetY) {
 for (let row = 0; row < sourceY.length - 1; row++) {
  for (let col = 0; col < sourceX.length - 1; col++) {
   context.drawImage(image,
    sourceX[col], sourceY[row], sourceX[col + 1] - sourceX[col], sourceY[row + 1] - sourceY[row],
    targetX[col], targetY[row], targetX[col + 1] - targetX[col], targetY[row + 1] - targetY[row])
  }
 }
}

const frameMasks = new WeakMap()

function photoBounds(artwork, slot, photo, index) {
 const [x, y, width, height] = slot
 const fit = Math.min(width / photo.width, height / photo.height)
 const fittedWidth = Math.max(1, Math.round(photo.width * fit))
 const fittedHeight = Math.max(1, Math.round(photo.height * fit))
 const centered = [x + Math.floor((width - fittedWidth) / 2), y + Math.floor((height - fittedHeight) / 2), fittedWidth, fittedHeight]
 if (!artwork) return centered

 let masks = frameMasks.get(artwork)
 if (!masks) {
  masks = []
  frameMasks.set(artwork, masks)
 }
 const stride = width + 1
 if (!masks[index]) {
  const surface = document.createElement('canvas')
  surface.width = width
  surface.height = height
  const context = surface.getContext('2d')
  context.drawImage(artwork, x, y, width, height, 0, 0, width, height)
  const pixels = context.getImageData(0, 0, width, height).data
  const mask = new Uint32Array(stride * (height + 1))
  for (let row = 0; row < height; row++) {
   let occupied = 0
   for (let col = 0; col < width; col++) {
    occupied += Number(pixels[(row * width + col) * 4 + 3] !== 0)
    mask[(row + 1) * stride + col + 1] = occupied + mask[row * stride + col + 1]
   }
  }
  masks[index] = mask
 }

 // Find the largest full photo that fits within the transparent window, including arched openings and stickers.
 const mask = masks[index]
 let best = null
 let low = 1, high = Math.max(fittedWidth, fittedHeight)
 while (low <= high) {
  const size = Math.floor((low + high) / 2)
  const w = Math.max(1, Math.round(fittedWidth * size / Math.max(fittedWidth, fittedHeight)))
  const h = Math.max(1, Math.round(fittedHeight * size / Math.max(fittedWidth, fittedHeight)))
  let position = null, distance = Infinity
  for (let row = 0; row <= 12; row++) {
   const top = Math.round((height - h) * row / 12)
   for (let col = 0; col <= 12; col++) {
    const left = Math.round((width - w) * col / 12)
    const a = top * stride + left, b = a + h * stride
    if (mask[b + w] - mask[b] - mask[a + w] + mask[a]) continue
    const offset = (left - (width - w) / 2) ** 2 + (top - (height - h) / 2) ** 2
    if (offset >= distance) continue
    distance = offset
    position = [x + left, y + top, w, h]
   }
  }
  if (position) {
   best = position
   low = size + 1
  } else high = size - 1
 }
 return best || centered
}
