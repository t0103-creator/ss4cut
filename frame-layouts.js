const frameLayouts = {
 portrait: { height: 1776, top: 58, rowStep: 766, photoHeight: 744, footer: 1600, caption: 1710 },
 landscape: { height: 1130, top: 48, rowStep: 429, photoHeight: 405, footer: 918, caption: 1032 },
}

function frameLayout(portrait) {
 return portrait ? frameLayouts.portrait : frameLayouts.landscape
}

function frameSlot(portrait, index) {
 const layout = frameLayout(portrait)
 return [48 + index % 2 * 564, layout.top + Math.floor(index / 2) * layout.rowStep, 540, layout.photoHeight]
}

function matchesFrameLayout(width, height, portrait) {
 return width === 1200 && (height === frameLayout(portrait).height || (portrait && (height === 3552 || height === 3600)))
}

function reflowLegacyFrame(image) {
 const canvas = document.createElement('canvas')
 canvas.width = 1200
 canvas.height = frameLayouts.portrait.height
 const context = canvas.getContext('2d')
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
