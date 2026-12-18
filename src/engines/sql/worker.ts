import initSqlJs, { type Database } from 'sql.js'
import wasm from 'sql.js/dist/sql-wasm-browser.wasm?url'
import { grade } from '../../grading/sql'
import { openDatabase } from './fixtures'
import { execute, message, tables } from './database'
import type { Request, Response } from './types'

const runtime = initSqlJs({ locateFile: () => wasm })
let sandbox: Database | undefined
self.onmessage = async ({ data }: MessageEvent<Request>) => {
  const { action, task, code } = data
  const send = (response: Response) => self.postMessage(response)
  try {
    const SQL = await runtime
    if (action === 'grade') {
      send({ feedback: grade(SQL, task, code) })
      return
    }
    if (!sandbox || action === 'reset') {
      sandbox?.close()
      sandbox = openDatabase(SQL, task.fixture)
    }
    if (action === 'reset') {
      send({ tables: tables(sandbox) })
      return
    }
    sandbox.run('SAVEPOINT trial')
    try {
      const result = execute(sandbox, code)
      const snapshot = tables(sandbox)
      sandbox.run('RELEASE trial')
      send({ result, tables: snapshot })
    } catch (error) {
      sandbox.run('ROLLBACK TO trial; RELEASE trial')
      throw error
    }
  } catch (error) {
    send({ error: message(error) })
  }
}
