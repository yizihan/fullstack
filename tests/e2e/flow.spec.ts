import { test, expect, type Page } from '@playwright/test'
import { lessons } from '../../src/course/catalog'

const click = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click()
const all = (page: Page) => page.locator('.actions .primary').click()
async function write(page: Page, code: string) {
  await page.locator('.monaco-editor .view-lines').click()
  await page.keyboard.press('Control+a')
  await page.keyboard.insertText(code)
}
async function example(page: Page) {
  await page.locator('.hint > summary').click()
  await page.locator('.hint details > summary').click()
  await click(page, '填入示例')
}
async function collect(page: Page) {
  for (const item of (await page.locator('.evidence summary').all()).reverse()) await item.click()
}
test('桌面与窄屏布局', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  for (const [width, height] of [
    [1366, 768],
    [1920, 1080],
    [375, 812],
  ]) {
    await page.setViewportSize({ width, height })
    await page.goto('/')
    if (width > 760) await expect(page.locator('.monaco-host.ready')).toBeVisible()
    if (width > 760) await expect(page.locator('.monaco-editor .view-line')).toHaveCount(1)
    await page.screenshot({ path: 'test-results/layout-' + width + '.png' })
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
  }
  await click(page, '进入练习')
  await page.getByRole('textbox', { name: 'Java 代码片段' }).fill('Integer.parseInt(guests)')
  await page.screenshot({ path: 'test-results/narrow.png' })
  await all(page)
  await expect(page.locator('.passline')).toBeVisible()
  expect(errors).toEqual([])
})
test('类型、编辑、回看、重试小测、恢复和单章重置', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.monaco-host.ready')).toBeVisible()
  await all(page)
  await expect(page.locator('.diagnosis')).toContainText('类型')
  await example(page)
  await expect(page.locator('.passline')).toHaveCount(0)
  await all(page)
  await click(page, '下一步')
  await page.locator('.complete summary').click()
  await expect(page.locator('.complete')).toContainText('Integer.parseInt')
  await write(page, 'capacity - count')
  await page.reload()
  await expect(page.locator('.view-lines')).toContainText('capacity')
  await all(page)
  await click(page, '下一步')
  await collect(page)
  await page.locator('.question button').nth(1).click()
  await click(page, '进入课后小测')
  await page.locator('.question button').first().click()
  await expect(page.locator('.question .bad')).toBeVisible()
  await page.locator('.question button').nth(1).click()
  await page.locator('.question').last().locator('button').first().click()
  await expect(page.locator('.overall')).toContainText('1 / 23')
  await page.reload()
  await expect(page.locator('.passline')).toContainText('本章已完成')
  await page.locator('.passline button').click()
  await expect(page.locator('h1')).toContainText('编号')
  await click(page, '重置本章')
  await click(page, '确认重置')
  await expect(page.locator('.overall')).toContainText('1 / 23')
})
test('相邻时段误修 7/8、单例与等价写法', async ({ page }) => {
  await page.goto('/')
  await page.locator('.review summary').click()
  await click(page, '04 时段冲突')
  await expect(page.locator('.review details')).not.toHaveAttribute('open', '')
  await collect(page)
  await page.locator('.question button').nth(1).click()
  await click(page, '下一步')
  await write(page, 'start < bookedEnd && bookedStart <= end')
  await page.keyboard.press('Control+Enter')
  await expect(page.locator('.resulttabs')).toContainText('7 / 8')
  await page.screenshot({ path: 'test-results/partial.png' })
  await click(page, '验证当前')
  await click(page, '求值轨迹')
  await expect(page.locator('.resultbody')).toContainText('540 <= 540')
  await write(page, '!(end <= bookedStart || start >= bookedEnd)')
  await all(page)
  await expect(page.locator('.resulttabs')).toContainText('8 / 8')
})
test('第 09、12 章乱序取证与整章复测', async ({ page }) => {
  await page.goto('/')
  for (const i of [8, 11]) {
    const lesson = lessons[i]
    await page.locator('.chapters button').nth(i).click()
    for (const task of lesson.tasks) {
      if (task.kind === 'case') {
        const first = page.locator('.evidence summary').first()
        await first.click()
        await expect(page.locator('.evidence strong')).toContainText('1 /')
        await first.click()
        await collect(page)
        await page.reload()
        await page.locator('.question button').nth(task.question[2]).click()
      } else {
        await example(page)
        await all(page)
      }
      await page.locator('.passline button').click()
    }
    for (const q of lesson.quiz) await page.locator('.question').last().locator('button').nth(q[2]).click()
    await expect(page.locator('.passline')).toContainText('本章已完成')
  }
  await page.reload()
  await click(page, '重置本章')
  await click(page, '确认重置')
  await expect(page.locator('.overall')).toContainText('1 / 23')
  await expect(page.locator('.evidence strong')).toContainText('0 / 4')
})

test('目录、速查、缩放、键盘调整与存储降级', async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new Error('disabled')
      },
    }),
  )
  await page.goto('/')
  await expect(page.getByRole('alert').filter({ hasText: '存储不可用' })).toBeVisible()
  await click(page, '全部课程')
  await expect(page.locator('.chapterlist button')).toHaveCount(23)
  await click(page, '关闭')
  await click(page, '知识速查')
  await page.getByRole('textbox', { name: '搜索知识点' }).fill('Comparator')
  await expect(page.locator('dt')).toContainText('Comparator')
  await page.keyboard.press('Escape')
  await click(page, '放大练习区')
  await expect(page.locator('.expanded')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.locator('.expanded')).toHaveCount(0)
  await page.locator('.grip').press('ArrowDown')
  await expect(page.locator('.grip')).toHaveAttribute('aria-valuenow', '60')
})

test('全部课程可连续学习并恢复到通关状态', async ({ page }) => {
  test.setTimeout(150000)
  await page.goto('/')
  for (const lesson of lessons) {
    await expect(page.locator('h1')).toHaveText(lesson.title)
    for (const task of lesson.tasks) {
      if (task.kind === 'case') {
        await collect(page)
        await page.locator('.question button').nth(task.question[2]).click()
      } else {
        await example(page)
        await all(page)
      }
      await page.locator('.passline button').click()
    }
    for (const q of lesson.quiz) await page.locator('.question').last().locator('button').nth(q[2]).click()
    if (lesson !== lessons.at(-1)) await page.locator('.passline button').click()
  }
  await page.reload()
  await expect(page.locator('.overall')).toContainText('23 / 23')
})
