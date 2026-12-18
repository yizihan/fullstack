<script setup lang="ts">
import { ref, watch, nextTick } from 'vue'
import { CheckCircle2, CircleX, Files } from 'lucide-vue-next'
import type { EngineeringTask } from '../domain'
import type { checkEngineering } from '../grading/engineering'
const props = defineProps<{
  task: EngineeringTask
  report?: ReturnType<typeof checkEngineering>
  preview: boolean
  stale: boolean
  answers: Record<string, string>
}>()
const active = ref('任务资料')
const body = ref<HTMLElement>()
watch(
  () => props.report,
  (result) => {
    if (result) active.value = '推演结果'
    nextTick(() => body.value?.scrollTo(0, 0))
  },
)
watch(active, () => nextTick(() => body.value?.scrollTo(0, 0)))
</script>
<template>
  <section class="results engineering-results">
    <div class="resulttabs">
      <button
        v-for="tab in ['任务资料', '推演结果', '检查清单']"
        :key="tab"
        :class="{ chosen: active === tab }"
        @click="active = tab"
      >
        <Files v-if="tab === '任务资料'" />{{ tab }}
      </button>
      <small role="status" :class="!report || preview ? '' : report.pass ? 'good' : 'bad'">
        {{
          stale ? '待重新检查' : !report ? '等待检查' : preview ? '仅预览' : report.pass ? '已通过' : '未通过'
        }}
      </small>
    </div>
    <div class="resultbody" ref="body">
      <template v-if="active === '任务资料'">
        <h3>{{ task.material[0] }}</h3>
        <pre>{{ task.material[1] }}</pre>
        <pre v-if="task.rule === 'repair'">{{ answers.csv }}</pre>
      </template>
      <p v-else-if="!report">点击“预览推演”查看模型反馈。只有“检查答案”会记录通过进度。</p>
      <template v-else-if="active === '推演结果'">
        <p v-if="!report.pass && report.title !== '片段诊断'" class="diagnosis">
          请检查 · {{ report.checks.find(([, ok]) => !ok)?.[0] }}
        </p>
        <h3>{{ report.title }}</h3>
        <pre :class="{ bad: report.title === '片段诊断' }">{{ report.lines.join('\n') }}</pre>
      </template>
      <template v-else>
        <p v-for="([label, ok], i) in report.checks" :key="i" class="check-item" :class="ok ? 'good' : 'bad'">
          <CheckCircle2 v-if="ok" /><CircleX v-else />{{ label }}
        </p>
      </template>
    </div>
  </section>
</template>
<style>
.engineering-lab .actions small {
  color: #bed0d8;
  margin-right: auto;
}
.engineering-lab .editorbar > svg {
  color: #83e5c2;
}
.engineering-results h3 {
  font-size: 14px;
  color: #344d55;
  margin: 5px 0;
}
.engineering-results pre {
  font: 14px/1.65 var(--mono);
  color: #354854;
  tab-size: 2;
}
.engineering-results pre + pre {
  padding-top: 10px;
  margin-top: 10px;
  border-top: 1px solid var(--line);
}
.check-item {
  display: flex;
  gap: 8px;
  align-items: center;
  margin: 7px 0;
}
@media (max-width: 1000px) {
  .engineering-lab .actions small {
    display: none;
  }
  .engineering-lab .secondary {
    margin-left: auto;
  }
}
@media (max-width: 760px) {
  .workspace .engineering-lab .dark {
    min-height: 350px;
  }
  .engineering-results .resultbody {
    max-height: 62vh;
  }
  .workspace[data-pane='结果'] .lab.engineering-lab::before {
    content: '工程教学模拟 · 返回练习可以修改片段。';
  }
  .bar.editorbar .mode {
    font-size: 12px;
  }
  .engineering-lab .editorbar strong {
    font-size: 12px;
  }
}
</style>
