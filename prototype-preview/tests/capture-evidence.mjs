import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright-core'

const baseURL = process.env.PROTOTYPE_URL || 'http://127.0.0.1:4173'
const evidenceDir = new URL('../docs/evidence/', import.meta.url)
await mkdir(evidenceDir, { recursive: true })
const browser = await chromium.launch({ headless: true, executablePath: '/usr/local/bin/chromium', args: ['--no-sandbox'] })

async function open(viewport = { width: 1440, height: 900 }) {
  const page = await browser.newPage({ viewport, deviceScaleFactor: 1 })
  await page.goto(`${baseURL}/#/page/SBRM_USER`, { waitUntil: 'networkidle' })
  await page.getByRole('heading', { name: '使用者管理' }).waitFor()
  return page
}

async function beginCopy(page) {
  await page.locator('tbody tr').filter({ hasText: 'E0043258' }).first().getByRole('button', { name: '复制新增 E0043258', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: '新增' })
  await dialog.waitFor()
  return dialog
}

async function fill(dialog, values) {
  for (const [name, value] of Object.entries(values)) await dialog.locator(`#field-${name}`).fill(value)
}

async function shot(page, name) {
  await page.screenshot({ path: new URL(name, evidenceDir).pathname, fullPage: false, animations: 'disabled' })
  await page.close()
}

try {
  let page = await open()
  await shot(page, '01-list-copy-entry.png')

  page = await open()
  await beginCopy(page)
  await shot(page, '02-copy-prefill.png')

  page = await open()
  let dialog = await beginCopy(page)
  await fill(dialog, { USER_ID: 'E0099001', USER_NAME: '周明宇', PASSWORD: 'Temp#9901', E_MAIL: 'invalid-email' })
  await dialog.getByRole('button', { name: '储存并继续新增下一位' }).click()
  await page.locator('.global-error').filter({ hasText: 'E-Mail 格式无效' }).waitFor()
  await shot(page, '03-copy-validation-error.png')

  page = await open()
  dialog = await beginCopy(page)
  await fill(dialog, { USER_ID: 'E0099001', USER_NAME: '周明宇', PASSWORD: 'Temp#9901', E_MAIL: 'zhou.mingyu@example.invalid' })
  await dialog.getByRole('button', { name: '储存并继续新增下一位' }).click()
  await page.getByRole('status').filter({ hasText: '储存成功' }).waitFor()
  await shot(page, '04-continue-next.png')

  page = await open()
  dialog = await beginCopy(page)
  await fill(dialog, { USER_ID: 'E0099001', USER_NAME: '周明宇', PASSWORD: 'Temp#9901' })
  await dialog.getByRole('button', { name: '储存并继续新增下一位' }).click()
  await page.getByRole('status').filter({ hasText: '储存成功' }).waitFor()
  await fill(dialog, { USER_ID: 'E0099002', USER_NAME: '许雅雯', PASSWORD: 'Temp#9902' })
  await dialog.getByRole('button', { name: '储存', exact: true }).click()
  await dialog.waitFor({ state: 'detached' })
  await page.locator('tbody tr').filter({ hasText: 'E0099002' }).first().waitFor()
  await shot(page, '05-two-users-saved.png')

  page = await open({ width: 1024, height: 768 })
  await shot(page, '06-responsive-1024.png')
  console.log(JSON.stringify({ ok: true, screenshots: 6 }, null, 2))
} finally {
  await browser.close()
}
