export const USER_COPY_SHARED_FIELDS = ['ORGAN_KEY', 'SHIFT_KEY', 'TITLE', 'IS_EMPLOYEE', 'GENDER']

export const USER_COPY_CLEARED_FIELDS = [
  'USER_ID', 'USER_NAME', 'LAST_NAME', 'FIRST_NAME', 'MIDDLE_NAME', 'PASSWORD',
  'E_MAIL', 'PHONE', 'MOBILE', 'IPPHONE_IM', 'IPPHONE_EXT', 'ALARM_SMS_PHONE',
  'ALARM_PHONE', 'HIRE_DATE',
]

export function copyUserForCreate(source = {}) {
  const result = Object.fromEntries(USER_COPY_CLEARED_FIELDS.map(field => [field, '']))
  for (const field of USER_COPY_SHARED_FIELDS) result[field] = source[field] ?? ''
  result.ACTIVE = 'Y'
  return result
}

export function resetCopiedUser(current = {}) {
  return copyUserForCreate(current)
}

export function validateUserDraft(row, existingUserIds = []) {
  for (const [field, label] of [['USER_ID', '使用者代码'], ['USER_NAME', '使用者名称'], ['PASSWORD', '密码']]) {
    if (!String(row[field] ?? '').trim()) throw new Error(`${label}为必填`)
  }
  if (existingUserIds.some(id => String(id).toUpperCase() === String(row.USER_ID).trim().toUpperCase())) {
    throw new Error('唯一键组合已存在：[USER_ID]')
  }
  if (row.E_MAIL && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(row.E_MAIL))) {
    throw new Error('E-Mail 格式无效')
  }
  if (row.GENDER && !['M', 'F'].includes(row.GENDER)) throw new Error('性别仅允许 M/F')
  if (row.SHIFT_KEY && !['A', 'B', 'C', 'D'].includes(row.SHIFT_KEY)) throw new Error('班别仅允许 A/B/C/D')
  if (row.IS_EMPLOYEE && !['Y', 'N'].includes(row.IS_EMPLOYEE)) throw new Error('是否公司员工仅允许 Y/N')
}
