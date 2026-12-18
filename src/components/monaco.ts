import * as monaco from 'monaco-editor/esm/vs/editor/editor.api'
import 'monaco-editor/esm/vs/basic-languages/java/java.contribution'
import 'monaco-editor/esm/vs/basic-languages/sql/sql.contribution'
import 'monaco-editor/esm/vs/basic-languages/xml/xml.contribution'
import 'monaco-editor/esm/vs/basic-languages/shell/shell.contribution'
import Worker from 'monaco-editor/esm/vs/editor/editor.worker?worker'

self.MonacoEnvironment = { getWorker: () => new Worker() }
monaco.editor.defineTheme('lab', {
  base: 'vs-dark',
  inherit: true,
  rules: [
    { token: 'keyword', foreground: 'C6AAFF' },
    { token: 'string', foreground: 'F4C388' },
    { token: 'string.sql', foreground: 'F4C388' },
    { token: 'type.identifier', foreground: '72DFBB' },
    { token: 'number', foreground: 'F9B58A' },
  ],
  colors: {
    'editor.background': '#253c42',
    'editor.foreground': '#E7F1F5',
    'editorCursor.foreground': '#75F1C1',
  },
})
export function mount(
  host: HTMLElement,
  value: string,
  onEdit: (text: string) => void,
  run: () => void,
  trial?: () => void,
  language = 'java',
) {
  const editor = monaco.editor.create(host, {
    value,
    language,
    theme: 'lab',
    ariaLabel: trial ? (language === 'sql' ? 'SQL 编辑器' : '工程编辑器') : 'Java 代码片段',
    fontFamily: '"Cascadia Mono", Consolas, monospace',
    fontSize: 16,
    lineHeight: 27,
    minimap: { enabled: false },
    lineNumbers: trial ? 'on' : 'off',
    lineNumbersMinChars: 3,
    glyphMargin: false,
    folding: false,
    lineDecorationsWidth: trial ? 14 : 0,
    scrollbar: {
      vertical: trial ? 'auto' : 'hidden',
      horizontal: 'hidden',
      verticalScrollbarSize: trial ? 9 : 0,
      horizontalScrollbarSize: 0,
      alwaysConsumeMouseWheel: false,
    },
    wordWrap: 'on',
    scrollBeyondLastLine: false,
    automaticLayout: true,
    renderLineHighlight: 'none',
    overviewRulerLanes: 0,
    hideCursorInOverviewRuler: true,
    quickSuggestions: false,
    // 选中整段 XML 后输入以 < 开头的内容时，保留用户提供的结束标签。
    autoSurround: language === 'xml' ? 'never' : 'languageDefined',
    tabIndex: 0,
    contextmenu: false,
    tabSize: 4,
    matchBrackets: 'near',
    padding: trial ? { top: 12, bottom: 12 } : { top: 0, bottom: 0 },
  })
  const resize = () => (host.style.height = Math.min(162, Math.max(27, editor.getContentHeight())) + 'px')
  if (!trial) {
    editor.onDidContentSizeChange(resize)
    resize()
  } else editor.addCommand(monaco.KeyMod.Shift | monaco.KeyCode.Enter, trial)
  editor.onDidChangeModelContent(() => onEdit(editor.getValue()))
  editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, run)
  return {
    replace(text: string) {
      if (editor.getValue() === text) return
      editor.pushUndoStop()
      editor.executeEdits('example', [{ range: editor.getModel()!.getFullModelRange(), text }])
      editor.pushUndoStop()
      editor.focus()
    },
    dispose() {
      const model = editor.getModel()
      editor.dispose()
      model?.dispose()
    },
  }
}
