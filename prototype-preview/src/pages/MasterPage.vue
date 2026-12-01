<script setup>
// Uses the real AMS shell/components with an in-memory host adapter. The SBRM_USER
// branch mirrors the proposed business behavior; other preview masters keep their
// existing create/edit flow.
import { computed, nextTick, onMounted, ref } from 'vue'
import { Alert as AAlert, Button as AButton, Input as AInput } from 'ant-design-vue'
import { state, clone, notify, t } from '../state'
import DataGrid from '../components/DataGrid.vue'
import RecordDialog from '../components/RecordDialog.vue'
import FieldForm from '../components/FieldForm.vue'
import UiCheckbox from '../components/UiCheckbox.vue'
import { previewMasterStore } from '../mock/api.js'
import { copyUserForCreate, resetCopiedUser } from '../user-copy.js'

const props = defineProps({ code: String })
const store = previewMasterStore()
const master = computed(() => state.meta.masters[props.code] || {})
const rows = ref([]), search = ref(''), draft = ref(null), mode = ref(''), selected = ref([])
const showHidden = ref(false), tab = ref('data'), copySource = ref(null)
const editing = computed(() => mode.value === 'edit')
const isUserPage = computed(() => props.code === 'SBRM_USER')
const isCopyCreate = computed(() => isUserPage.value && mode.value === 'copy')
const keyField = computed(() => master.value.keyField || master.value.columns?.[0]?.field || 'USER_ID')

function load() {
  rows.value = store.rows(props.code)
    .filter(row => showHidden.value || row.ACTIVE !== 'N')
    .filter(row => !search.value || Object.values(row).some(value => String(value).toLowerCase().includes(search.value.toLowerCase())))
  selected.value = []
}

function emptyDraft() {
  const next = Object.fromEntries((master.value.fields || []).map(field => [field.name, field.type === 'checkbox' ? 'Y' : '']))
  return { ...next, ...(master.value.defaults || {}) }
}

function focusUserId() {
  nextTick(() => document.querySelector('#field-USER_ID input, input#field-USER_ID')?.focus())
}

function create() {
  state.error = ''; mode.value = 'create'; copySource.value = null; draft.value = emptyDraft()
  if (isUserPage.value) focusUserId()
}

function copyCreate(row) {
  state.error = ''; mode.value = 'copy'; copySource.value = clone(row); draft.value = copyUserForCreate(row)
  focusUserId()
}

function edit(row) {
  state.error = ''; mode.value = 'edit'; copySource.value = null; draft.value = clone(row)
  delete draft.value.PASSWORD
}

function closeDialog() {
  draft.value = null; mode.value = ''; copySource.value = null; state.error = ''
}

async function save(continueNext = false) {
  state.error = ''
  try {
    store.save(props.code, draft.value, editing.value)
    load()
    notify('储存成功')
    if (isCopyCreate.value && continueNext) {
      draft.value = resetCopiedUser(draft.value)
      await nextTick()
      focusUserId()
    } else closeDialog()
  } catch (error) {
    state.error = error.message
  }
}

function changeActive(active) {
  for (const row of selected.value) store.setActive(props.code, row[keyField.value], active)
  load(); notify('储存成功')
}

onMounted(load)
</script>

<template>
  <p class="description">{{ t(master.desc || '维护主档基本资料。') }}</p>
  <div class="toolbar">
    <a-button class="primary" type="primary" @click="create">{{ t('新增') }}</a-button>
    <a-button v-if="!isUserPage" :disabled="selected.length !== 1" @click="edit(selected[0])">{{ t('复制') }}</a-button>
    <a-button :disabled="selected.length !== 1" @click="edit(selected[0])">{{ t('修改') }}</a-button>
    <a-button :disabled="!selected.length" @click="changeActive('N')">{{ t('隐藏') }}</a-button>
    <a-button :disabled="!selected.length" @click="changeActive('Y')">{{ t('取消隐藏') }}</a-button>
    <label class="check"><UiCheckbox v-model="showHidden" @change="load"/>{{ t('显示已隐藏资料') }}</label>
    <a-button @click="load">{{ t('重新整理') }}</a-button>
    <span class="spacer"/>
    <span class="muted">预览 Mock · {{ rows.length }} 笔资料</span>
  </div>
  <div class="tabs">
    <a-button :class="{ active: tab === 'data' }" @click="tab = 'data'">{{ t('资料') }}</a-button>
    <a-button :class="{ active: tab === 'history' }" @click="tab = 'history'">{{ t('履历') }}</a-button>
  </div>
  <div v-if="tab === 'history'" class="panel history-empty">
    <h3>履历</h3><p class="muted">原型不产生真实 AddNew 审计；集成后由服务端为每次新增独立记录。</p>
  </div>
  <template v-else>
    <div class="grid-search"><a-input v-model:value="search" placeholder="快速过滤" aria-label="快速过滤" @input="load"/></div>
    <DataGrid :rows="rows" :columns="master.columns || []" :row-key="keyField" selectable @select="selected = $event" @open="edit">
      <template #actions="{ row }">
        <a-button v-if="isUserPage" type="link" class="row-copy-create" :aria-label="`复制新增 ${row.USER_ID}`" @click.stop="copyCreate(row)">
          {{ t('复制新增') }}
        </a-button>
      </template>
    </DataGrid>
  </template>

  <RecordDialog v-if="draft" :title="editing ? '修改' : '新增'" wide @close="closeDialog">
    <a-alert v-if="isCopyCreate" class="copy-create-hint" type="info" show-icon
      :message="`复制新增自 ${copySource.USER_ID} · ${copySource.USER_NAME}`"
      description="已带入部门、班别、职称、是否公司员工与性别；身份、密码及个人联系方式需重新填写。"/>
    <form @submit.prevent="save(false)">
      <FieldForm :fields="master.fields || []" :model="draft" :editing="editing"/>
      <div class="form-actions">
        <a-button html-type="button" @click="closeDialog">{{ t('取消') }}</a-button>
        <a-button v-if="isCopyCreate" html-type="button" :disabled="state.busy > 0" @click="save(true)">
          {{ t('储存并继续新增下一位') }}
        </a-button>
        <a-button class="primary" type="primary" html-type="submit" :disabled="state.busy > 0">{{ t('储存') }}</a-button>
      </div>
    </form>
  </RecordDialog>
</template>

<style scoped>
.grid-search{display:flex;justify-content:flex-end;margin:0 0 10px}.grid-search .ant-input{width:220px}
.copy-create-hint{margin-bottom:20px}.history-empty{min-height:180px}.form-actions{position:sticky;bottom:0;background:#fff;z-index:2;padding-bottom:2px}
</style>
