<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue'
import { PencilLine } from 'lucide-vue-next'

const props = defineProps<{ context: string; value: string }>()
const emit = defineEmits<{ edit: [value: string]; run: [] }>()
const lines = computed(() => props.context.split('\n'))
const source = ref<HTMLElement>()
const ready = ref(false)
let instance: ReturnType<typeof import('./monaco').mount> | undefined
let disposed = false
onMounted(async () => {
  if (matchMedia('(max-width: 760px)').matches) return
  try {
    const lib = await import('./monaco')
    const host = source.value?.querySelector<HTMLElement>('.monaco-host')
    if (!disposed && host && document.activeElement !== host.parentElement?.querySelector('textarea'))
      instance = lib.mount(
        host,
        props.value,
        (v) => emit('edit', v),
        () => emit('run'),
      )
    ready.value = !!instance
  } catch {
    ready.value = false
  }
})
watch(
  () => props.value,
  (v) => instance?.replace(v),
)
onBeforeUnmount(() => {
  disposed = true
  instance?.dispose()
})
function tokens(line: string) {
  return line
    .split(
      /(\/\/.*|\b(?:static|class|int|boolean|return|private|public|new|if|implements|for|try|catch|null|true|false)\b|\b[A-Z]\w*\b|\b\d+\b)/g,
    )
    .map((text, i) => ({
      text,
      cls:
        i % 2 === 0
          ? ''
          : text.startsWith('//')
            ? 'comment'
            : /^[A-Z]/.test(text)
              ? 'type'
              : /^\d/.test(text)
                ? 'num'
                : 'kw',
    }))
}
</script>
<template>
  <div class="source" ref="source">
    <div v-for="(line, i) in lines" :key="i" class="line" :class="{ editing: line.includes('§') }">
      <span class="ln">{{ i + 1 }}</span>
      <code v-if="!line.includes('§')"
        ><span v-for="(t, k) in tokens(line)" :key="k" :class="t.cls">{{ t.text }}</span></code
      >
      <div v-else class="editable">
        <code
          ><span v-for="(t, k) in tokens(line.split('§')[0])" :key="k" :class="t.cls">{{
            t.text
          }}</span></code
        >
        <div
          class="entry"
          :style="{ width: Math.max(2, ...value.split('\n').map((s) => s.length)) + 1 + 'ch' }"
        >
          <div class="monaco-host" :class="{ ready }"></div>
          <textarea
            v-if="!ready"
            spellcheck="false"
            aria-label="Java 代码片段"
            :value="value"
            :rows="Math.min(6, Math.max(1, Math.ceil(value.length / 34)))"
            @input="emit('edit', ($event.target as HTMLTextAreaElement).value)"
            @keydown.ctrl.enter.prevent="emit('run')"
          ></textarea>
        </div>
        <code>{{ line.split('§')[1] }}</code
        ><PencilLine :size="15" />
      </div>
    </div>
  </div>
</template>
