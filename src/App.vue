<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import {
  BookOpenText,
  ChevronDown,
  Clock3,
  Keyboard,
  ListTree,
  RotateCcw,
  Search,
  X,
  Check,
  NotebookText,
} from 'lucide-vue-next'
import { lessons, planned, stages } from './course/catalog'
import { numberOf } from './domain'
import { complete, fresh } from './storage/progress'
import { useSession } from './storage/useSession'
import Workspace from './components/Workspace.vue'

const { session, warning, save } = useSession()
const index = computed(() => lessons.findIndex((l) => l.id === session.active))
const lesson = computed(() => lessons[index.value])
const stage = computed(() => stages.find((s) => s.lessons.includes(lesson.value))!)
const chapterNo = (id: string) => numberOf(lessons.findIndex((l) => l.id === id))
const completed = computed(() => lessons.filter((l) => complete(l, session.chapters[l.id])))
const next = computed(() =>
  [...lessons.slice(index.value + 1), ...lessons.slice(0, index.value)].find(
    (l) => !completed.value.includes(l),
  ),
)
const dialog = ref<HTMLDialogElement>()
const modal = ref(''),
  query = ref(''),
  all = ref(false),
  revision = ref(0)
const terms = computed(() => {
  const entries = (all.value ? lessons : [lesson.value]).flatMap((l) => l.terms)
  return [...new Map(entries)].filter((entry) =>
    entry.join(' ').toLowerCase().includes(query.value.trim().toLowerCase()),
  )
})
function open(name: string, global = false) {
  modal.value = name
  query.value = ''
  all.value = global
  nextTick(() => {
    dialog.value?.showModal()
    dialog.value?.querySelector('input')?.focus()
  })
}
function go(id: string) {
  session.active = id
  dialog.value?.close()
  save()
  window.scrollTo(0, 0)
}
function reset() {
  session.chapters[session.active] = fresh()
  revision.value++
  go(session.active)
}
</script>
<template>
  <a class="skip" href="#workspace">跳到学习区</a>
  <header>
    <div class="wrap mast">
      <img src="/mark.svg" alt="" width="36" height="36" /><strong>FullStackLab</strong
      ><span class="sub">前端转全栈实战</span>
      <button @click="open('知识速查', true)"><BookOpenText />知识速查</button>
      <button class="shortcuts" aria-label="快捷键" @click="open('快捷键')">
        <Keyboard /><span>快捷键</span>
      </button>
    </div>
  </header>
  <div class="wrap">
    <nav :aria-label="stage.name + '章节'">
      <button class="catalog" aria-label="全部课程" @click="open('全部课程')">
        <ListTree />{{ stage.name }} <ChevronDown />
      </button>
      <div class="chapters">
        <button
          v-for="l in stage.lessons"
          :key="l.id"
          :title="l.name"
          :aria-label="chapterNo(l.id) + ' ' + l.name"
          :aria-current="l.id === lesson.id ? 'step' : undefined"
          :class="{ finished: completed.includes(l) }"
          @click="go(l.id)"
        >
          <Check v-if="completed.includes(l) && l.id !== lesson.id" />{{ chapterNo(l.id) }}
        </button>
      </div>
      <div class="overall">
        学习进度 <progress :value="completed.length" :max="lessons.length" /><b
          >{{ completed.length }} / {{ lessons.length }} 章</b
        >
      </div>
    </nav>
    <p role="alert" v-if="warning" class="bad">{{ warning }}</p>
    <section class="intro">
      <div>
        <div class="meta">
          <b>CHAPTER {{ numberOf(index) }}</b
          ><span>{{ lesson.name }}</span
          ><Clock3 />约 {{ lesson.minutes }} 分钟
        </div>
        <h1>{{ lesson.title }}</h1>
        <p>{{ lesson.scene }}</p>
      </div>
      <img class="art" src="./assets/desk.svg" alt="" />
    </section>
    <div class="review" :key="session.active + revision">
      <details>
        <summary><NotebookText />本章速览 <ChevronDown /></summary>
        <p>{{ lesson.summary }}</p>
      </details>
      <button @click="open('重置本章')"><RotateCcw />重置本章</button>
    </div>
    <Workspace
      :key="session.active + revision"
      :lesson="lesson"
      :state="session.chapters[session.active]"
      :next="next?.name ?? ''"
      @save="save"
      @continue="next && go(next.id)"
      @reset="open('重置本章')"
      @terms="open('知识速查')"
    />
  </div>
  <dialog ref="dialog" aria-labelledby="modal" @click.self="dialog?.close()">
    <div class="bar">
      <h2 id="modal">{{ modal }}</h2>
      <button aria-label="关闭" @click="dialog?.close()"><X /></button>
    </div>
    <div class="modalbody">
      <template v-if="modal === '全部课程'">
        <section v-for="(group, i) in stages" :key="group.name">
          <h3>
            {{ numberOf(i) }}　{{ group.name }} ·
            {{ group.lessons.filter((l) => completed.includes(l)).length }} / {{ group.lessons.length }} 章
          </h3>
          <div class="chapterlist">
            <button
              v-for="l in group.lessons"
              :key="l.id"
              :class="{ here: l.id === lesson.id }"
              @click="go(l.id)"
            >
              {{ chapterNo(l.id) }}　{{ l.name }} <Check v-if="completed.includes(l)" />
            </button>
          </div>
        </section>
        <h3>后续阶段 · 规划中</h3>
        <div class="chapterlist">
          <p v-for="(stage, i) in planned" :key="stage">{{ numberOf(i + stages.length) }}　{{ stage }}</p>
        </div>
      </template>
      <template v-else-if="modal === '知识速查'">
        <label class="search"
          ><Search /><input v-model="query" placeholder="搜索中文、英文或关键字" aria-label="搜索知识点"
        /></label>
        <label><input type="checkbox" v-model="all" /> 搜索全部章节</label>
        <dl>
          <template v-for="[key, meaning] in terms" :key="key"
            ><dt>{{ key }}</dt>
            <dd>{{ meaning }}</dd></template
          >
        </dl>
        <p v-if="!terms.length">没找到匹配的术语，请试试其他关键词。</p>
      </template>
      <template v-else-if="modal === '重置本章'">
        <p>将清除「{{ lesson.name }}」的草稿、练习记录和小测进度。其他章节不受影响。</p>
        <div class="confirm">
          <button @click="dialog?.close()">取消</button
          ><button class="primary" @click="reset">确认重置</button>
        </div>
      </template>
      <template v-else>
        <p>在编辑区按 Ctrl + Enter 检查全部用例。</p>
        <p>工程化练习按 Shift + Enter 预览推演，Ctrl + Enter 检查答案。不会运行 Maven、注解处理器或 JUnit。</p>
        <p>
          SQL 编辑器中按 Ctrl + Enter 检查答案，Shift + Enter
          在试验库运行。每步的试验库和判题库独立，切换步骤后试验数据重建。
        </p>
        <p>Ctrl + Z 撤销编辑，Ctrl + M 切换 Tab 键的焦点导航模式。</p>
        <p>Esc 退出放大或关闭弹窗。</p>
        <p>草稿与进度保存在当前浏览器和站点。Java 练习仅使用本地教学模拟。</p>
      </template>
    </div>
  </dialog>
</template>
