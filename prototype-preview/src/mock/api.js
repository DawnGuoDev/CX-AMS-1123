// Local mock host: replaces /api + auth/session bootstrap for the standalone preview.
// Same route shapes as the real app, but state lives in memory only.
import { previewUser, previewNav, previewMeta, previewOptions, previewAlarms } from './data.js'
import { validateUserDraft } from '../user-copy.js'

const clone = value => JSON.parse(JSON.stringify(value))
const alarms = clone(previewAlarms)
const state = { options: clone(previewOptions), meta: clone(previewMeta), nav: clone(previewNav), user: clone(previewUser) }
const delay = (ms = 180) => new Promise(resolve => setTimeout(resolve, ms))

export function createMockApi() {
  return async function api(path, body = {}, method = 'POST') {
    await delay()
    const [route, search] = path.split('?')
    if (route === '/bootstrap') return { ...clone(state), user: state.user, loginAt: new Date().toISOString(), settings: {}, smtpConfigured: false }
    if (route === '/options') return { options: clone(state.options) }
    if (route === '/login') return { token: 'preview-token' }
    if (route === '/logout') return { ok: true }
    if (route === '/alarms/pending') return { rows: clone(alarms.filter(a => a.STATUS === 'Process')) }
    if (route === '/alarms/test/options') return clone(state.options)
    if (route === '/alarms/test') {
      const row = { ALARM_KEY: `A-${Date.now()}`, ALARM_ID: `ALM-PREVIEW-${alarms.length + 1}`, TITLE: body.title || '预览测试告警',
        STATUS: 'Process', FACTORY_ID: body.factoryKey, SUB_SYS_ID: body.subsysKey, EQP_ID: body.eqpKey,
        CURRENT_LEVEL: 1, LEVEL_ACK_COUNT: 0, LEVEL_REQUIRED: 2, CREATE_DT: new Date().toISOString(),
        ALARM_INFO_ID: body.alarmCode, EVENT_NAME: '预览事件通知', CONTENT: body.content || '预览触发，仅保存在本页内存中。' }
      alarms.unshift(row)
      return { alarm: clone(row) }
    }
    const alarmMatch = route.match(/^\/alarms\/([^/]+)(?:\/(ack))?$/)
    if (alarmMatch) {
      const row = alarms.find(a => a.ALARM_KEY === decodeURIComponent(alarmMatch[1]))
      if (!row) throw Object.assign(new Error('查无此警报'), { status: 404 })
      if (alarmMatch[2] === 'ack') {
        row.LEVEL_ACK_COUNT = Math.min((row.LEVEL_ACK_COUNT || 0) + 1, row.LEVEL_REQUIRED || 1)
        row.STATUS = row.LEVEL_ACK_COUNT >= (row.LEVEL_REQUIRED || 1) ? 'Completed' : 'Process'
        return { ok: true }
      }
      return { alarm: clone({ ...row, CAN_ACK: row.STATUS === 'Process', ACK_CMT: '', NOTIFICATIONS: [], TRANSACTIONS: [], LEVELS: [], ACKS: [] }) }
    }
    throw Object.assign(new Error(`预览未覆盖接口 ${route}`), { status: 404 })
  }
}

export function previewMasterStore() {
  const rows = {
    SBRM_USER: [
      { USER_KEY: 'U001', USER_ID: 'E0043258', USER_NAME: '陈柏睿', LAST_NAME: '陈', FIRST_NAME: '柏睿', IPPHONE_IM: 'brook.chen',
        IPPHONE_EXT: '3258', ALARM_SMS_PHONE: '13800003258', ALARM_PHONE: '03-5678100', HIRE_DATE: '2022-03-14', IS_EMPLOYEE: 'Y',
        GENDER: 'M', E_MAIL: 'e0043258@example.invalid', PHONE: '03-5678100', MOBILE: '13800003258', TITLE: '设备工程师',
        SHIFT_KEY: 'A', ORGAN_KEY: '设备工程部', ACTIVE: 'Y' },
      { USER_KEY: 'U002', USER_ID: 'E0043288', USER_NAME: '王怡君', LAST_NAME: '王', FIRST_NAME: '怡君', IPPHONE_EXT: '3288',
        ALARM_SMS_PHONE: '13800003288', HIRE_DATE: '2024-06-03', IS_EMPLOYEE: 'Y', GENDER: 'F', E_MAIL: 'e0043288@example.invalid',
        MOBILE: '13800003288', TITLE: '资深设备工程师', SHIFT_KEY: 'B', ORGAN_KEY: '设备工程部', ACTIVE: 'Y' },
      { USER_KEY: 'U003', USER_ID: 'E0031182', USER_NAME: '林志豪', LAST_NAME: '林', FIRST_NAME: '志豪', HIRE_DATE: '2020-09-01',
        IS_EMPLOYEE: 'Y', GENDER: 'M', E_MAIL: 'e0031182@example.invalid', TITLE: '制程工程师', SHIFT_KEY: 'C',
        ORGAN_KEY: '制程工程部', ACTIVE: 'N' },
    ],
    SBRM_FACTORY: [{ FACTORY_ID: 'F01', FACTORY_NAME: '一厂', ACTIVE: 'Y' }, { FACTORY_ID: 'F02', FACTORY_NAME: '二厂', ACTIVE: 'Y' }],
    SBRM_EQP: [{ EQP_ID: 'EQP-001', EQP_NAME: '蚀刻机 A', ACTIVE: 'Y' }, { EQP_ID: 'EQP-002', EQP_NAME: '镀膜机 B', ACTIVE: 'N' }],
  }
  return {
    rows: code => clone(rows[code] || []),
    save: (code, row, editing) => {
      const list = rows[code] || (rows[code] = [])
      if (code === 'SBRM_USER' && !editing) {
        validateUserDraft(row, list.map(item => item.USER_ID))
        const { PASSWORD: _password, USER_KEY: _ignoredKey, ...values } = clone(row)
        const created = { ...values, USER_KEY: `U-PREVIEW-${String(list.length + 1).padStart(3, '0')}`, ACTIVE: 'Y' }
        list.unshift(created)
        return clone(created)
      }
      if (editing) {
        const key = code === 'SBRM_USER' ? 'USER_KEY' : code === 'SBRM_FACTORY' ? 'FACTORY_ID' : 'EQP_ID'
        const target = list.find(item => item[key] === row[key])
        if (!target) throw new Error('找不到要修改的资料')
        Object.assign(target, clone(row))
        return clone(target)
      }
      list.push({ ...clone(row), ACTIVE: row.ACTIVE || 'Y' })
      return clone(row)
    },
    setActive: (code, key, active) => {
      const list = rows[code] || []
      const field = code === 'SBRM_USER' ? 'USER_KEY' : code === 'SBRM_FACTORY' ? 'FACTORY_ID' : 'EQP_ID'
      const target = list.find(item => item[field] === key)
      if (target) target.ACTIVE = active
    },
  }
}
