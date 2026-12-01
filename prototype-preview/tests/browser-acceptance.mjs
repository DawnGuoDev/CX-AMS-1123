import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'

const baseURL = process.env.PROTOTYPE_URL || 'http://127.0.0.1:4173'

const browser = await chromium.launch({ headless: true, executablePath: '/usr/local/bin/chromium', args: ['--no-sandbox'] })
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })
const consoleErrors = []
const failedRequests = []
page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
page.on('requestfailed', request => failedRequests.push(`${request.method()} ${request.url()} ${request.failure()?.errorText || ''}`))

const row = userId => page.locator('tbody tr').filter({ hasText: userId }).first()
const copyFromRow = async userId => row(userId).getByRole('button', { name: `复制新增 ${userId}`, exact: true }).click()
const field = (dialog, name) => dialog.locator(`#field-${name}`)
const selectedText = (dialog, name) => dialog.locator(`[data-field="${name}"] .ant-select-selection-item`).textContent()

try {
  await page.goto(`${baseURL}/#/page/SBRM_USER`, { waitUntil: 'networkidle' })
  await page.getByRole('heading', { name: '使用者管理' }).waitFor()
  assert.equal(await page.locator('.toolbar').getByRole('button', { name: '复制新增', exact: true }).count(), 0, '复制新增不应位于批量工具条')
  assert.equal(await page.locator('tbody .row-copy-create').count(), 2, '每一行应提供复制新增入口')
  await copyFromRow('E0043258')

  let dialog = page.getByRole('dialog', { name: '新增' })
  await dialog.waitFor()
  assert.equal(await field(dialog, 'USER_ID').inputValue(), '')
  assert.equal(await field(dialog, 'USER_NAME').inputValue(), '')
  assert.equal(await field(dialog, 'PASSWORD').inputValue(), '')
  assert.equal(await field(dialog, 'E_MAIL').inputValue(), '')
  assert.match((await selectedText(dialog, 'ORGAN_KEY')) || '', /设备工程部/)
  assert.match((await selectedText(dialog, 'SHIFT_KEY')) || '', /A 班/)
  assert.equal(await field(dialog, 'TITLE').inputValue(), '设备工程师')
  assert.match((await selectedText(dialog, 'GENDER')) || '', /男/)
  await dialog.getByRole('button', { name: '储存并继续新增下一位' }).waitFor()

  await field(dialog, 'USER_ID').fill('E0099001')
  await field(dialog, 'USER_NAME').fill('周明宇')
  await field(dialog, 'PASSWORD').fill('Temp#9901')
  await field(dialog, 'E_MAIL').fill('invalid-email')
  await dialog.getByRole('button', { name: '储存并继续新增下一位' }).click()
  await page.locator('.global-error').filter({ hasText: 'E-Mail 格式无效' }).waitFor()
  assert.equal(await field(dialog, 'USER_ID').inputValue(), 'E0099001', '失败时保留人员代码')
  assert.equal(await field(dialog, 'E_MAIL').inputValue(), 'invalid-email', '失败时保留邮箱输入')

  await field(dialog, 'E_MAIL').fill('zhou.mingyu@example.invalid')
  await dialog.getByRole('button', { name: '储存并继续新增下一位' }).click()
  await page.getByRole('status').filter({ hasText: '储存成功' }).waitFor()
  assert.equal(await dialog.isVisible(), true, '继续新增成功后弹窗应保持打开')
  assert.equal(await field(dialog, 'USER_ID').inputValue(), '')
  assert.equal(await field(dialog, 'USER_NAME').inputValue(), '')
  assert.equal(await field(dialog, 'PASSWORD').inputValue(), '')
  assert.equal(await field(dialog, 'E_MAIL').inputValue(), '')
  assert.match((await selectedText(dialog, 'ORGAN_KEY')) || '', /设备工程部/)
  assert.equal(await field(dialog, 'TITLE').inputValue(), '设备工程师')
  assert.equal(await page.evaluate(() => document.activeElement?.id), 'field-USER_ID')

  await field(dialog, 'USER_ID').fill('E0099002')
  await field(dialog, 'USER_NAME').fill('许雅雯')
  await field(dialog, 'PASSWORD').fill('Temp#9902')
  await dialog.getByRole('button', { name: '储存', exact: true }).click()
  await dialog.waitFor({ state: 'detached' })
  await row('E0099001').waitFor()
  await row('E0099002').waitFor()

  await copyFromRow('E0043258')
  dialog = page.getByRole('dialog', { name: '新增' })
  await field(dialog, 'USER_ID').fill('E0043288')
  await field(dialog, 'USER_NAME').fill('重复代码')
  await field(dialog, 'PASSWORD').fill('Temp#dup')
  await dialog.getByRole('button', { name: '储存', exact: true }).click()
  await page.locator('.global-error').filter({ hasText: '唯一键组合已存在' }).waitFor()
  assert.equal(await dialog.isVisible(), true)
  assert.equal(await field(dialog, 'USER_ID').inputValue(), 'E0043288')
  await dialog.getByRole('button', { name: '取消', exact: true }).click()

  await page.getByRole('button', { name: '新增', exact: true }).click()
  dialog = page.getByRole('dialog', { name: '新增' })
  assert.equal(await dialog.getByRole('button', { name: '储存并继续新增下一位' }).count(), 0, '普通新增不出现连续动作')
  assert.match((await selectedText(dialog, 'SHIFT_KEY')) || '', /A 班/)
  assert.match((await selectedText(dialog, 'GENDER')) || '', /男/)
  await dialog.getByRole('button', { name: '取消', exact: true }).click()

  const showHidden = page.locator('.toolbar').getByRole('checkbox')
  await showHidden.check()
  await row('E0031182').waitFor()
  await copyFromRow('E0031182')
  dialog = page.getByRole('dialog', { name: '新增' })
  assert.match((await selectedText(dialog, 'ORGAN_KEY')) || '', /制程工程部/)
  assert.match((await selectedText(dialog, 'SHIFT_KEY')) || '', /C 班/)
  await field(dialog, 'USER_ID').fill('E0099003')
  await field(dialog, 'USER_NAME').fill('停用来源新人')
  await field(dialog, 'PASSWORD').fill('Temp#9903')
  await dialog.getByRole('button', { name: '储存', exact: true }).click()
  const createdFromHidden = row('E0099003')
  await createdFromHidden.waitFor()
  assert.match((await createdFromHidden.textContent()) || '', /Y/, '停用来源复制的新使用者仍应启用')

  await page.setViewportSize({ width: 1024, height: 768 })
  await page.reload({ waitUntil: 'networkidle' })
  await page.getByRole('heading', { name: '使用者管理' }).waitFor()
  assert.equal(await row('E0043258').getByRole('button', { name: '复制新增 E0043258', exact: true }).isVisible(), true)

  assert.deepEqual(failedRequests, [], `存在失败请求：${failedRequests.join('\n')}`)
  assert.deepEqual(consoleErrors, [], `存在控制台错误：${consoleErrors.join('\n')}`)
  console.log(JSON.stringify({ ok: true, scenarios: 8, viewports: ['1440x900', '1024x768'], consoleErrors, failedRequests }, null, 2))
} finally {
  await browser.close()
}
