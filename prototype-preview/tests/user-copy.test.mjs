import test from 'node:test'
import assert from 'node:assert/strict'
import { copyUserForCreate, resetCopiedUser, validateUserDraft } from '../src/user-copy.js'

const source = {
  USER_KEY: 'U001', USER_ID: 'E0043258', USER_NAME: '陈柏睿', LAST_NAME: '陈', FIRST_NAME: '柏睿',
  PASSWORD: 'never-copy', E_MAIL: 'old@example.invalid', PHONE: '03-5678100', HIRE_DATE: '2026-01-01',
  ORGAN_KEY: '设备工程部', SHIFT_KEY: 'B', TITLE: '设备工程师', IS_EMPLOYEE: 'Y', GENDER: 'M', ACTIVE: 'N',
}

test('复制新增仅保留共用字段并强制启用', () => {
  const copied = copyUserForCreate(source)
  assert.deepEqual(
    Object.fromEntries(['ORGAN_KEY', 'SHIFT_KEY', 'TITLE', 'IS_EMPLOYEE', 'GENDER'].map(key => [key, copied[key]])),
    { ORGAN_KEY: '设备工程部', SHIFT_KEY: 'B', TITLE: '设备工程师', IS_EMPLOYEE: 'Y', GENDER: 'M' },
  )
  for (const key of ['USER_ID', 'USER_NAME', 'LAST_NAME', 'FIRST_NAME', 'PASSWORD', 'E_MAIL', 'PHONE', 'HIRE_DATE']) {
    assert.equal(copied[key], '')
  }
  assert.equal(copied.ACTIVE, 'Y')
  assert.equal(copied.USER_KEY, undefined)
})

test('继续新增会保留当前共用字段并再次清空个人字段', () => {
  const current = { ...copyUserForCreate(source), USER_ID: 'N001', USER_NAME: '新同事', PASSWORD: '123456', E_MAIL: 'new@example.com' }
  const next = resetCopiedUser(current)
  assert.equal(next.ORGAN_KEY, '设备工程部')
  assert.equal(next.SHIFT_KEY, 'B')
  assert.equal(next.USER_ID, '')
  assert.equal(next.USER_NAME, '')
  assert.equal(next.PASSWORD, '')
  assert.equal(next.E_MAIL, '')
})

test('新增校验覆盖必填、唯一与邮箱格式', () => {
  assert.throws(() => validateUserDraft({}, []), /使用者代码为必填/)
  assert.throws(() => validateUserDraft({ USER_ID: 'E0043258', USER_NAME: '新人', PASSWORD: '123456' }, ['e0043258']), /唯一键组合已存在/)
  assert.throws(() => validateUserDraft({ USER_ID: 'N001', USER_NAME: '新人', PASSWORD: '123456', E_MAIL: 'bad-mail' }, []), /E-Mail 格式无效/)
  assert.doesNotThrow(() => validateUserDraft({ USER_ID: 'N001', USER_NAME: '新人', PASSWORD: '123456', E_MAIL: 'new@example.com', GENDER: 'F', SHIFT_KEY: 'A', IS_EMPLOYEE: 'Y' }, []))
})
