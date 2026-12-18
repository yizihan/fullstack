<script setup lang="ts">
import { ref } from 'vue'
import type { Question } from '../domain'
const props = defineProps<{ item: Question; done?: boolean }>()
const emit = defineEmits<{ correct: [index: number] }>()
const selected = ref(-1)
function pick(i: number) {
  selected.value = i
  if (i === props.item[2]) emit('correct', i)
}
</script>
<template>
  <section class="question">
    <h3>{{ item[0] }}</h3>
    <button
      v-for="(answer, i) in item[1]"
      :key="i"
      :disabled="done"
      @click="pick(i)"
      :class="{ right: done && i === item[2], wrong: !done && selected === i }"
    >
      <b>{{ 'ABCD'[i] }}</b
      >{{ answer }}
    </button>
    <p role="status" v-if="done || selected >= 0" :class="done ? 'good' : 'bad'">
      {{ done ? '回答正确。' : '再想一想。' }}{{ item[3] }}
    </p>
  </section>
</template>
