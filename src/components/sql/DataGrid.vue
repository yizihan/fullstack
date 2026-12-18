<script setup lang="ts">
import type { Grid } from '../../engines/sql/types'
defineProps<{ grid: Grid }>()
</script>
<template>
  <table class="sql-grid">
    <thead>
      <tr>
        <th v-for="(col, i) in grid.columns" :key="i" scope="col">{{ col }}</th>
      </tr>
    </thead>
    <tbody>
      <tr v-for="(row, i) in grid.values" :key="i">
        <td v-for="(v, j) in row" :key="j" :class="{ missing: v === null }">
          {{ v === null ? 'NULL' : v === '' ? "''" : v }}
        </td>
      </tr>
      <tr v-if="!grid.values.length">
        <td :colspan="grid.columns.length" class="missing">没有记录</td>
      </tr>
    </tbody>
  </table>
</template>
