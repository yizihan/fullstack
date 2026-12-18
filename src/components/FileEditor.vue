<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount, watch } from 'vue'
const props = defineProps<{ value: string; language: 'java' | 'xml' | 'shell' | 'plaintext' | 'sql' }>()
const emit = defineEmits<{ edit: [value: string]; run: []; grade: [] }>()
const host = ref<HTMLElement>()
const plain = ref<HTMLTextAreaElement>()
const ready = ref(false)
let instance: ReturnType<typeof import('./monaco').mount> | undefined
onMounted(async () => {
  if (matchMedia('(max-width:760px)').matches) return
  try {
    const { mount } = await import('./monaco')
    if (!host.value || document.activeElement === plain.value) return
    instance = mount(
      host.value,
      props.value,
      (v) => emit('edit', v),
      () => emit('grade'),
      () => emit('run'),
      props.language,
    )
    ready.value = true
  } catch {
    ready.value = false
  }
})
watch(
  () => props.value,
  (v) => instance?.replace(v),
)
onBeforeUnmount(() => instance?.dispose())
</script>
<template>
  <div class="file-editor">
    <div ref="host" class="file-host" :class="{ ready, 'sql-host': language === 'sql' }"></div>
    <textarea
      v-if="!ready"
      ref="plain"
      :value="value"
      spellcheck="false"
      :aria-label="language === 'sql' ? 'SQL 编辑器' : '工程编辑器'"
      @input="emit('edit', ($event.target as HTMLTextAreaElement).value)"
      @keydown.ctrl.enter.prevent="emit('grade')"
      @keydown.shift.enter.prevent="emit('run')"
    ></textarea>
  </div>
</template>
<style>
.file-editor {
  position: relative;
  flex: 1;
  min-height: 0;
}
.file-host,
.file-editor > textarea {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
.file-host:not(.ready) {
  visibility: hidden;
}
.file-editor > textarea {
  resize: none;
  padding: 14px;
  background: #15212c;
  color: #dcebf2;
  border: 0;
  font: 15px/1.65 var(--mono);
  tab-size: 2;
}
.file-editor .monaco-editor {
  text-align: left;
}
</style>
