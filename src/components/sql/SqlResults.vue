<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Table2, RefreshCw } from 'lucide-vue-next'
import type { Table, Response } from '../../engines/sql/types'
import DataGrid from './DataGrid.vue'

const props = defineProps<{ tables: Table[]; report?: Response; busy: boolean; preferred: string }>()
const tab = defineModel<string>({ required: true })
defineEmits<{ reset: [] }>()
const selected = ref(props.preferred)
const table = computed(() => props.tables.find((t) => t.name === selected.value) ?? props.tables[0])
const feedback = computed(() => props.report?.feedback)
const result = computed(() => feedback.value?.result ?? props.report?.result)
const body = ref<HTMLElement>()
watch([tab, () => props.report, selected], () => body.value?.scrollTo(0, 0))
</script>
<template>
  <section class="results sql-results" aria-label="数据库">
    <div class="resulttabs">
      <button
        v-for="label in ['运行结果', '表数据', '表结构']"
        :key="label"
        :class="{ chosen: tab === label }"
        @click="tab = label"
      >
        {{ label }}
      </button>
      <button
        class="reset-db"
        :disabled="busy"
        title="只恢复当前步骤的试验数据，保留草稿和进度"
        @click="$emit('reset')"
      >
        <RefreshCw />重置试验库
      </button>
    </div>
    <div class="sql-scroll" ref="body">
      <p v-if="busy" role="status">SQLite 处理中…</p>
      <template v-else-if="tab === '运行结果'">
        <p v-if="report?.error" class="diagnosis" role="alert">{{ report.error }}</p>
        <p v-else-if="feedback" role="status" :class="feedback.pass ? 'good' : 'diagnosis'">
          {{ feedback.pass ? '检查通过' : '未通过' }} · {{ feedback.message }}
        </p>
        <p v-else-if="!result">运行 SQL 可在试验库中查看结果。检查答案会在独立的初始数据上重新执行。</p>
        <template v-if="result">
          <p class="sql-caption">
            {{ feedback ? '判题副本' : '试验库' }} · {{ result.operation }} ·
            {{
              result.changed !== undefined
                ? '影响 ' + result.changed + ' 行'
                : result.grid.columns.length
                  ? '返回 ' + result.grid.values.length + ' 行'
                  : '语句执行成功'
            }}
            <template v-if="result.changed !== undefined || result.operation === 'CREATE'">{{
              feedback ? '，不改变试验库' : '，可切换查看表数据和结构'
            }}</template>
          </p>
          <DataGrid v-if="result.grid.columns.length" :grid="result.grid" />
        </template>
        <details v-if="feedback?.expected">
          <summary>查看期望结果</summary>
          <DataGrid :grid="feedback.expected" />
        </details>
      </template>
      <template v-else-if="table">
        <div class="table-switch">
          <label
            ><Table2 /><select
              aria-label="选择数据表"
              :value="table.name"
              @change="selected = ($event.target as HTMLSelectElement).value"
            >
              <option v-for="item in tables" :key="item.name">{{ item.name }}</option>
            </select></label
          >
          <small>试验库 · {{ table.data.values.length }} 行</small>
        </div>
        <DataGrid :grid="tab === '表数据' ? table.data : table.structure" />
      </template>
      <p v-else>试验库尚未就绪，点击重置试验库重新载入。</p>
    </div>
  </section>
</template>
