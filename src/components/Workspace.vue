<script setup lang="ts">
import { computed, ref, watch, nextTick, onMounted, onBeforeUnmount } from 'vue'
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronDown,
  CodeXml,
  Coffee,
  Database,
  Files,
  FileSearch,
  Lightbulb,
  Maximize2,
  Minimize2,
  Play,
  RotateCcw,
  ClipboardList,
  FlaskConical,
  CheckCheck,
  Undo2,
} from 'lucide-vue-next'
import { type Lesson, type Row } from '../domain'
import { complete, current, type Progress } from '../storage/progress'
import { check } from '../grading/check'
import Snippet from './Snippet.vue'
import Results from './Results.vue'
import Question from './Question.vue'
import FileEditor from './FileEditor.vue'
import EngineeringResults from './EngineeringResults.vue'
import { checkEngineering } from '../grading/engineering'
import SqlResults from './sql/SqlResults.vue'
import { useSql } from './sql/useSql'

const props = defineProps<{ lesson: Lesson; state: Progress; next: string }>()
const emit = defineEmits<{ save: []; continue: []; terms: []; reset: [] }>()
const position = computed(() => current(props.lesson, props.state))
const index = ref(position.value)
const task = computed(() => props.lesson.tasks[index.value])
const done = computed(() => index.value < position.value)
const passed = computed(() => complete(props.lesson, props.state))
const code = computed(
  () =>
    props.state.drafts[task.value?.id] ??
    (task.value && task.value.kind !== 'case' ? task.value.starter : ''),
)
const evidence = computed(() => props.state.evidence[task.value?.id] ?? [])
const rows = ref<Row[]>([])
const engineering = ref<ReturnType<typeof checkEngineering>>()
const selected = ref(0),
  single = ref(false),
  stale = ref(false),
  expanded = ref(false)
const pane = ref('讲解')
const { tables, report, busy, tab, send } = useSql(task, code, (accepted, answer) => {
  if (accepted) mark(answer)
  pane.value = '结果'
})
const before = ref<string>()
const guide = ref<HTMLElement>()
const lab = ref<HTMLElement>()
const height = ref<number>()
const defaultHeight = computed(() =>
  (task.value?.kind === 'sql' || task.value?.kind === 'engineering') &&
  task.value.starter.split('\n').length <= 3
    ? 44
    : 55,
)
function adjust(event: PointerEvent) {
  if (!lab.value) return
  const rect = lab.value.getBoundingClientRect()
  height.value = Math.max(35, Math.min(72, ((event.clientY - rect.top) * 100) / rect.height))
}
const mode = computed(() =>
  task.value?.kind === 'engineering'
    ? '工程教学模拟'
    : task.value?.kind === 'sql'
      ? 'SQLite 本地执行'
      : task.value?.kind === 'case'
        ? '案例回放'
        : task.value?.kind === 'model'
          ? '结构检查'
          : '表达式模拟',
)
function clear() {
  rows.value = []
  engineering.value = undefined
  stale.value = false
  single.value = false
}
function edit(v: string) {
  if (v === code.value) return
  props.state.drafts[task.value.id] = v
  if (rows.value.length || engineering.value) {
    clear()
    stale.value = true
  }
}
function fill() {
  before.value = code.value
  edit(task.value.example)
  pane.value = '练习'
}
function restoreStarter() {
  if (task.value.kind === 'case') return
  before.value = code.value
  edit(task.value.starter)
}
function undoFill() {
  if (before.value !== undefined) edit(before.value)
  before.value = undefined
}
function passQuiz(choice: number) {
  props.state.quiz.push(choice)
  emit('save')
}
function mark(answer: string) {
  if (done.value) return
  props.state.answers[task.value.id] = answer
  emit('save')
}
function run(only: boolean) {
  if (!task.value || task.value.kind === 'case' || task.value.kind === 'sql') return
  single.value = only
  stale.value = false
  if (task.value.kind === 'engineering') {
    engineering.value = checkEngineering(task.value, code.value, props.state.answers)
    if (!only && engineering.value.pass) mark(code.value)
    pane.value = '结果'
    return
  }
  rows.value = check(task.value, code.value, props.state.answers, only ? selected.value : undefined)
  if (!only) {
    const failed = rows.value.findIndex((r) => !r.pass)
    selected.value = Math.max(failed, 0)
    if (failed < 0) mark(code.value)
  }
  pane.value = '结果'
}
function select(i: number) {
  if (single.value && selected.value !== i) clear()
  selected.value = i
}
function collect(i: number) {
  const key = task.value.id
  if (!evidence.value.includes(i)) {
    props.state.evidence[key] = [...evidence.value, i]
    emit('save')
  }
}
function alignGuide() {
  const panel = guide.value
  if (!panel) return
  panel.scrollTop = 0
  if (index.value > 0 && panel.scrollHeight > panel.clientHeight) {
    const target = panel.querySelector('.step.active, .summarytext')
    if (target)
      panel.scrollTop = Math.max(
        0,
        target.getBoundingClientRect().top - panel.getBoundingClientRect().top - 64,
      )
  }
}
function advance() {
  index.value = position.value
  clear()
  before.value = undefined
  selected.value = 0
  pane.value = '讲解'
  expanded.value = false
  nextTick(alignGuide)
}
function keydown(event: KeyboardEvent) {
  if (document.querySelector('dialog[open]')) return
  if (event.key === 'Escape') expanded.value = false
}
watch(expanded, (v) => document.body.classList.toggle('locked', v))
onMounted(() => {
  window.addEventListener('keydown', keydown)
  alignGuide()
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', keydown)
  document.body.classList.remove('locked')
})
</script>

<template>
  <div class="mobiletabs" v-if="task">
    <button
      v-for="name in task.kind === 'case' ? ['讲解', '练习'] : ['讲解', '练习', '结果']"
      :key="name"
      :class="{ chosen: pane === name }"
      @click="pane = name"
    >
      {{ name }}
    </button>
  </div>
  <main class="workspace" id="workspace" :data-pane="task ? pane : '小测'">
    <section class="guide panel" aria-label="课程讲解">
      <div class="bar">
        <BookOpen />
        <h2>课程讲解</h2>
        <button class="link" @click="emit('terms')">本章术语 <ArrowRight /></button>
      </div>
      <div class="guidebody" ref="guide">
        <p>{{ lesson.theory }}</p>
        <div class="compare">
          <div>
            <b>JS</b><code>{{ lesson.js }}</code>
          </div>
          <div>
            <b>{{ lesson.sql ? 'SQL' : 'Java' }}</b
            ><code>{{ lesson.sql ?? lesson.java }}</code>
          </div>
        </div>
        <details class="reading">
          <summary><BookOpen />{{ lesson.reading[0] }} <ChevronDown /></summary>
          <p>{{ lesson.reading[1] }}</p>
          <p>{{ lesson.reading[2] }}</p>
        </details>
        <div class="tasktitle">
          <ClipboardList />
          <h2>练习任务</h2>
          <small>{{ position }} / {{ lesson.tasks.length }}</small>
        </div>
        <div class="steps">
          <div
            v-for="(step, i) in lesson.tasks"
            :key="step.id"
            class="step"
            :class="{ active: i === index, complete: i < position }"
          >
            <span class="marker"
              ><Check v-if="i < position" /><template v-else>{{ i + 1 }}</template></span
            >
            <details v-if="i < index">
              <summary>
                {{ step.title }} <small>回看 <ChevronDown /></small>
              </summary>
              <p>{{ step.goal }}</p>
              <p>提示 · {{ step.hint }}</p>
              <pre>{{ step.example }}</pre>
              <p>{{ step.note }}</p>
              <p>通过时的答案</p>
              <pre>{{ state.answers[step.id] }}</pre>
            </details>
            <div v-else>
              <h3>{{ step.title }}</h3>
              <template v-if="i === index">
                <p>{{ step.goal }}</p>
                <details class="hint">
                  <summary><Lightbulb />查看提示 <ChevronDown /></summary>
                  <p>{{ step.hint }}</p>
                  <details>
                    <summary>示例与解释 <ChevronDown /></summary>
                    <pre>{{ step.example }}</pre>
                    <p>{{ step.note }}</p>
                    <button v-if="step.kind !== 'case' && !done" class="link fill" @click="fill">
                      <CodeXml />填入示例
                    </button>
                  </details>
                </details>
                <p v-if="done" class="good">{{ step.note }}</p>
              </template>
            </div>
          </div>
        </div>
        <div v-if="!task" class="summarytext">
          <h3>本章总结</h3>
          <p>{{ lesson.summary }}</p>
        </div>
      </div>
      <button v-if="task" class="mobilego primary" @click="pane = '练习'">进入练习 <ArrowRight /></button>
    </section>

    <section
      v-if="task"
      class="lab panel"
      ref="lab"
      :class="{ expanded, 'sql-lab': task.kind === 'sql', 'engineering-lab': task.kind === 'engineering' }"
      :key="task.id"
      aria-label="练习工作台"
    >
      <div
        class="dark"
        :style="
          (height || task.kind === 'sql' || task.kind === 'engineering') && task.kind !== 'case'
            ? { flex: '0 1 ' + (height ?? defaultHeight) + '%' }
            : {}
        "
      >
        <div class="bar editorbar">
          <Files v-if="task.kind === 'engineering'" /><Database v-else-if="task.kind === 'sql'" /><Coffee
            v-else-if="task.kind !== 'case'"
            class="coffee"
          /><FileSearch v-else />
          <strong>{{
            task.kind === 'engineering' ? task.file : task.kind === 'case' ? '故障现场' : lesson.file
          }}</strong>
          <span class="mode"><FlaskConical v-if="task.kind !== 'sql'" />{{ mode }}</span>
          <button
            v-if="task.kind !== 'case'"
            title="还原起始代码"
            aria-label="还原起始代码"
            @click="restoreStarter"
          >
            <RotateCcw />
          </button>
          <button
            class="expand"
            :title="expanded ? '退出放大' : '放大练习区'"
            :aria-label="expanded ? '退出放大' : '放大练习区'"
            @click="expanded = !expanded"
          >
            <Minimize2 v-if="expanded" /><Maximize2 v-else />
          </button>
        </div>
        <template v-if="task.kind === 'engineering'">
          <FileEditor
            :language="task.language"
            :value="code"
            @edit="edit"
            @run="run(true)"
            @grade="run(false)"
          />
          <div class="actions">
            <button v-if="before !== undefined" class="undo" @click="undoFill"><Undo2 />撤销填入</button>
            <small v-else>本地推演 · 不执行工程命令</small>
            <button class="secondary" @click="run(true)"><Play />预览推演</button>
            <button class="primary" aria-label="检查答案" @click="run(false)">
              <CheckCheck />检查答案 <kbd>Ctrl ↵</kbd>
            </button>
          </div>
        </template>
        <template v-else-if="task.kind === 'sql'">
          <FileEditor language="sql" :value="code" @edit="edit" @run="send('run')" @grade="send('grade')" />
          <div class="actions">
            <button v-if="before !== undefined" class="undo" @click="undoFill"><Undo2 />撤销填入</button>
            <small v-else>每次一条 · 判题使用独立副本</small>
            <button class="secondary" :disabled="busy" @click="send('run')"><Play />运行 SQL</button>
            <button
              class="primary"
              aria-label="检查答案"
              aria-keyshortcuts="Control+Enter"
              :disabled="busy"
              @click="send('grade')"
            >
              <CheckCheck />检查答案 <kbd>Ctrl ↵</kbd>
            </button>
          </div>
        </template>
        <template v-else-if="task.kind !== 'case'">
          <Snippet :context="task.context" :value="code" @edit="edit" @run="run(false)" />
          <div class="actions">
            <button v-if="before !== undefined" class="undo" @click="undoFill"><Undo2 />撤销填入</button>
            <details v-else class="scope">
              <summary>支持范围 <ChevronDown /></summary>
              <p>
                仅编辑高亮部分，保留两侧上下文。{{
                  task.kind === 'expr'
                    ? '支持题目变量、十进制 int、布尔、字符串、算术和比较、&&、||、!、括号、Integer.parseInt、trim、isEmpty、equals、length。'
                    : '按题目指定的局部结构解析，在样本上推演数据变化。'
                }}不编译或执行完整 Java。
              </p>
            </details>
            <button class="secondary" @click="run(true)"><Play />验证当前</button>
            <button class="primary" @click="run(false)"><CheckCheck />检查全部用例 <kbd>Ctrl ↵</kbd></button>
          </div>
        </template>
        <div v-else class="evidence">
          <p>
            展开记录收集证据，顺序不限 <strong>{{ evidence.length }} / {{ task.records.length }}</strong>
          </p>
          <details
            v-for="([label, body], i) in task.records"
            :key="label"
            @toggle="($event.target as HTMLDetailsElement).open && collect(i)"
          >
            <summary>
              <Check v-if="evidence.includes(i)" /><FileSearch v-else />{{ label }} <ChevronDown />
            </summary>
            <pre>{{ body }}</pre>
          </details>
        </div>
      </div>
      <div
        v-if="task.kind !== 'case'"
        role="separator"
        aria-label="调整编辑器高度"
        class="grip"
        tabindex="0"
        :aria-valuenow="Math.round(height ?? defaultHeight)"
        aria-valuemin="35"
        aria-valuemax="72"
        @pointerdown="($event.currentTarget as HTMLElement).setPointerCapture($event.pointerId)"
        @pointermove="
          ($event.currentTarget as HTMLElement).hasPointerCapture($event.pointerId) && adjust($event)
        "
        @keydown.up.prevent="height = Math.max(35, (height ?? defaultHeight) - 5)"
        @keydown.down.prevent="height = Math.min(72, (height ?? defaultHeight) + 5)"
      ></div>
      <EngineeringResults
        v-if="task.kind === 'engineering'"
        :task="task"
        :report="engineering"
        :preview="single"
        :stale="stale"
        :answers="state.answers"
      />
      <SqlResults
        v-else-if="task.kind === 'sql'"
        :tables="tables"
        :busy="busy"
        :report="report"
        v-model="tab"
        :preferred="lesson.id === 'changes' || lesson.id === 'inflated' ? 'bookings' : 'rooms'"
        @reset="send('reset')"
      />
      <Results
        v-else-if="task.kind !== 'case'"
        :task="task"
        :rows="rows"
        :selected="selected"
        :single="single"
        :stale="stale"
        @select="select"
      />
      <div v-else class="incident">
        <Question
          v-if="evidence.length === task.records.length"
          :item="task.question"
          :done="done"
          @correct="mark(task.question[1][$event])"
        />
        <p v-else>收齐记录后，根据证据判断原因。</p>
      </div>
      <div class="passline" v-if="done">
        <span
          ><Check />{{
            state.answers[task.id] === code || task.kind === 'case' ? '本步已通过' : '已保留通过版本'
          }}</span
        >
        <button class="primary" @click="advance">
          {{ position === lesson.tasks.length ? '进入课后小测' : '下一步' }} <ArrowRight />
        </button>
      </div>
    </section>
    <section v-else class="panel quiz">
      <div class="bar">
        <CheckCheck />
        <h2>课后小测</h2>
        <small>{{ state.quiz.length }} / 2</small>
      </div>
      <div class="quizbody">
        <template v-for="(item, i) in lesson.quiz" :key="i">
          <Question
            v-if="i <= state.quiz.length"
            :item="item"
            :done="i < state.quiz.length"
            @correct="passQuiz"
          />
        </template>
        <div v-if="passed" class="passline">
          <span><Check />本章已完成</span>
          <button v-if="next" class="primary" @click="emit('continue')">
            继续学习 · {{ next }} <ArrowRight />
          </button>
          <button v-else class="primary" @click="emit('reset')">全部通关 · 再练本章</button>
        </div>
      </div>
    </section>
  </main>
</template>
