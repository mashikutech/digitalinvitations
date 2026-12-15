import QRCode from "qrcode";
import logoUrl from "../assets/mashikutech logo.png";

let emblemPromise;

async function loadEmblem() {
  const image = new Image();
  image.src = logoUrl;
  await image.decode();

  // Isolate the MT emblem above the wordmark in the 1254px source.
  const emblem = document.createElement("canvas");
  emblem.width = emblem.height = 320;
  const ctx = emblem.getContext("2d");
  ctx.drawImage(image, 286, 178, 710, 710, 0, 0, 320, 320);

  // Remove the white matte, including the blended edges of the colored strokes.
  const pixels = ctx.getImageData(0, 0, 320, 320);
  const { data } = pixels;
  for (let i = 0; i < data.length; i += 4) {
    const white = Math.min(data[i], data[i + 1], data[i + 2]);
    const alpha = Math.min(1, (255 - white) / 220);
    if (white > 235) {
      data[i + 3] = 0;
      continue;
    }
    for (let c = i; c < i + 3; c++) {
      data[c] = 255 - (255 - data[c]) / alpha;
    }
    data[i + 3] *= alpha;
  }
  ctx.putImageData(pixels, 0, 0);
  return emblem;
}

// Draw the eCards initials directly so small exports need no font download.
function drawEcardsMark(qr, size) {
  qr.save();
  qr.scale(size / 100, size / 100);
  qr.transform(1, 0, -0.12, 1, 0, 0);
  qr.lineWidth = 9;
  qr.lineCap = "round";
  qr.lineJoin = "round";
  qr.strokeStyle = "#D20C24";
  qr.beginPath();
  qr.moveTo(-40, 3);
  qr.lineTo(-8, 3);
  qr.bezierCurveTo(-7, -18, -40, -18, -40, 5);
  qr.bezierCurveTo(-40, 22, -22, 25, -12, 17);
  qr.stroke();
  qr.strokeStyle = "#07346C";
  qr.beginPath();
  qr.moveTo(39, -17);
  qr.bezierCurveTo(26, -32, 4, -22, 4, 0);
  qr.bezierCurveTo(4, 21, 25, 29, 39, 15);
  qr.stroke();
  qr.restore();
}

export async function drawInvitationQr(ctx, value, { x, y, width, height, color, badge }) {
  const side = Math.min(width, height);
  const canvas = document.createElement("canvas");
  await QRCode.toCanvas(canvas, value, {
    width: side,
    margin: 0,
    errorCorrectionLevel: "H",
    color: { dark: color, light: "#00000000" },
  });

  const qr = canvas.getContext("2d");
  const size = canvas.width;
  qr.translate(size / 2, size / 2);
  // Leave a narrow transparent gap between the badge and the QR modules.
  qr.globalCompositeOperation = "destination-out";
  qr.beginPath();
  qr.arc(0, 0, size * 0.14, 0, Math.PI * 2);
  qr.fill();
  qr.globalCompositeOperation = "source-over";
  qr.fillStyle = "#F8FAFC";
  qr.beginPath();
  qr.arc(0, 0, size * 0.12, 0, Math.PI * 2);
  qr.fill();
  qr.strokeStyle = color;
  qr.lineWidth = Math.max(1, size * 0.008);
  qr.stroke();
  if (badge === "ec") {
    drawEcardsMark(qr, size * 0.22);
  } else {
    emblemPromise ??= loadEmblem();
    const emblem = await emblemPromise;
    const mark = size * 0.2;
    qr.imageSmoothingQuality = "high";
    qr.drawImage(emblem, -mark / 2, -mark / 2, mark, mark);
  }
  ctx.drawImage(canvas, x + (width - side) / 2, y + (height - side) / 2, side, side);
}
