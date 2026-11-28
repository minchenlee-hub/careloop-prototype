import html2canvas from 'html2canvas'
import { jsPDF } from 'jspdf'

/** 把畫面元素轉成高解析度的 canvas（白底，給就醫前摘要用） */
async function render(el: HTMLElement): Promise<HTMLCanvasElement> {
  return html2canvas(el, { scale: 2, backgroundColor: '#ffffff', useCORS: true })
}

/** 存成 PNG 圖片（可存相簿、傳 LINE 給診所） */
export async function saveAsImage(el: HTMLElement, filename: string): Promise<void> {
  const canvas = await render(el)
  const url = canvas.toDataURL('image/png')
  const link = document.createElement('a')
  link.href = url
  link.download = filename.endsWith('.png') ? filename : `${filename}.png`
  link.click()
}

/** 存成 PDF（可列印、附在就醫資料） */
export async function saveAsPdf(el: HTMLElement, filename: string): Promise<void> {
  const canvas = await render(el)
  const img = canvas.toDataURL('image/png')
  const pdf = new jsPDF({ unit: 'pt', format: 'a4' })
  const margin = 24
  const pageW = pdf.internal.pageSize.getWidth()
  const pageH = pdf.internal.pageSize.getHeight()
  const w = pageW - margin * 2
  const h = (canvas.height / canvas.width) * w
  // 內容過長時分頁
  let remaining = h
  let position = margin
  if (h <= pageH - margin * 2) {
    pdf.addImage(img, 'PNG', margin, margin, w, h)
  } else {
    while (remaining > 0) {
      pdf.addImage(img, 'PNG', margin, position, w, h)
      remaining -= pageH - margin * 2
      if (remaining > 0) { pdf.addPage(); position -= pageH - margin * 2 }
    }
  }
  pdf.save(filename.endsWith('.pdf') ? filename : `${filename}.pdf`)
}

/** 行動裝置若支援，直接叫出系統分享（傳給診所），回傳是否成功分享 */
export async function shareImage(el: HTMLElement, filename: string, title: string): Promise<boolean> {
  const canvas = await render(el)
  const blob: Blob | null = await new Promise(r => canvas.toBlob(r, 'image/png'))
  if (!blob) return false
  const file = new File([blob], filename.endsWith('.png') ? filename : `${filename}.png`, { type: 'image/png' })
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean }
  if (nav.canShare && nav.canShare({ files: [file] })) {
    await nav.share({ files: [file], title })
    return true
  }
  return false
}
