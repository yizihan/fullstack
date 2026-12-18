<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { CheckCircle2, CircleX, CircleDashed, ListChecks, ArrowRight, ChevronDown } from 'lucide-vue-next'
import { show, inputs, type Code, type Row } from '../domain'
const props = defineProps<{ task: Code; rows: Row[]; selected: number; single: boolean; stale: boolean }>()
const emit = defineEmits<{ select: [index: number] }>()
const tab = ref(0)
const passed = computed(() => props.rows.filter((r) => r.pass).length)
const detail = computed(() => props.rows[props.single ? 0 : props.selected])
const rowAt = (i: number) =>
  props.single ? (i === props.selected ? props.rows[0] : undefined) : props.rows[i]
const scroll = ref<HTMLElement>()
watch(
  () => props.rows,
  () => {
    tab.value = 0
    if (scroll.value) scroll.value.scrollTop = 0
  },
)
</script>
<template>
  <div class="results">
    <div class="resulttabs">
      <button
        v-for="(label, i) in ['测试用例', '求值轨迹', '诊断']"
        :key="label"
        :class="{ chosen: tab === i }"
        @click="tab = i"
      >
        <ListChecks v-if="i === 0" :size="18" />{{ label }}
      </button>
      <small role="status" :class="rows.length && passed === rows.length ? 'good' : ''">{{
        stale
          ? '待重新验证'
          : rows.length
            ? (single ? '单例 ' : '') + passed + ' / ' + rows.length + ' 通过'
            : '等待验证'
      }}</small>
    </div>
    <div class="resultbody" ref="scroll">
      <template v-if="tab === 0">
        <p v-if="detail && !detail.pass" class="diagnosis" role="alert">
          用例 {{ selected + 1 }} ·
          <template v-if="detail.actual !== undefined"
            >期望 {{ show(detail.expected) }}，实际 {{ show(detail.actual) }}。</template
          >{{ detail.why }}
        </p>
        <div class="sampleline labels"><span>输入参数</span><span>期望值</span><span>实际值</span></div>
        <button
          v-for="([input, expected], i) in task.cases"
          :key="i"
          class="sampleline"
          :class="{ selected: i === selected }"
          :aria-pressed="i === selected"
          @click="emit('select', i)"
        >
          <span
            ><CircleDashed v-if="!rowAt(i)" :size="15" /><CheckCircle2
              v-else-if="rowAt(i)?.pass"
              class="good"
              :size="15"
            /><CircleX v-else class="bad" :size="15" />{{ inputs(input) }}</span
          >
          <span>{{ show(expected) }}</span>
          <span :class="rowAt(i) ? (rowAt(i)?.pass ? 'good' : 'bad') : ''"
            >{{
              !rowAt(i) ? '待验证' : rowAt(i)?.actual === undefined ? '检查失败' : show(rowAt(i)!.actual!)
            }}
            <ChevronDown v-if="i === selected" :size="14"
          /></span>
        </button>
      </template>
      <template v-else>
        <p class="keyline">用例 {{ selected + 1 }} · {{ inputs(task.cases[selected][0]) }}</p>
        <p v-if="!detail">选中用例后，点击“验证当前”查看{{ tab === 1 ? '求值过程' : '检查结果' }}。</p>
        <template v-else-if="tab === 1">
          <p class="trace" v-for="(line, i) in detail.trace" :key="i"><ArrowRight :size="15" />{{ line }}</p>
          <p v-if="detail.actual !== undefined">返回 {{ show(detail.actual) }}</p>
          <p v-else class="bad">{{ detail.why }}</p>
        </template>
        <template v-else
          ><p :class="detail.pass ? 'good' : 'bad'">{{ detail.why }}</p>
          <p>{{ task.cases[selected][2] }}</p></template
        >
      </template>
    </div>
  </div>
</template>
