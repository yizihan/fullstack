import type { Database, SqlJsStatic } from 'sql.js'
import type { SqlTask } from '../../domain'

const schema = `
PRAGMA foreign_keys = ON;
CREATE TABLE rooms (
  code TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  capacity INTEGER NOT NULL CHECK(capacity > 0),
  enabled INTEGER NOT NULL CHECK(enabled IN (0,1))
);
CREATE TABLE users (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL
);
CREATE TABLE bookings (
  id INTEGER PRIMARY KEY,
  room_code TEXT NOT NULL REFERENCES rooms(code),
  owner_id INTEGER NOT NULL REFERENCES users(id),
  start_min INTEGER NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('ACTIVE','CANCELLED')),
  remark TEXT
);
INSERT INTO users VALUES (1,'陈言'),(2,'李青'),(3,'汪悦'),(4,'许乐'),(5,'周远');
`
export const memberSchema = `CREATE TABLE booking_members (
  booking_id INTEGER NOT NULL REFERENCES bookings(id),
  user_id INTEGER NOT NULL REFERENCES users(id),
  PRIMARY KEY (booking_id, user_id)
);`
const rooms = [
  "('A101','青松',8,1)",
  "('B202','云杉',4,1)",
  "('C303','山茶',8,1)",
  "('D404','海棠',12,0)",
  "('E505','青松',12,1)",
  "('F606','银杏',16,1)",
  "('G707','木棉',6,1)",
]
export function openDatabase(SQL: SqlJsStatic, fixture: SqlTask['fixture'], variant = false): Database {
  const db = new SQL.Database()
  db.run(schema)
  // 故意反转同容量房间的插入次序，暴露缺少次排序键的分页。
  const entries = [...rooms].reverse()
  if (variant) entries.push("('H808','月桂',8,1)", "('J909','红枫',10,1)")
  db.run('INSERT INTO rooms VALUES ' + entries.join(','))
  db.run(`INSERT INTO bookings VALUES
    (101,'A101',1,540,'ACTIVE', NULL),
    (102,'A101',2,660,'ACTIVE','投影'),
    (103,'B202',1,840,'ACTIVE', NULL),
    (104,'C303',3,900,'CANCELLED','延期');`)
  if (variant)
    db.run(`
    UPDATE rooms SET name='飞雪', capacity=9 WHERE code='A101';
    UPDATE users SET name='林嘉' WHERE id=1;
    UPDATE bookings SET room_code='E505', owner_id=3, remark='签到' WHERE id=101;
    INSERT INTO bookings VALUES
      (105,'B202',4,780,'ACTIVE',NULL),
      (106,'B202',4,840,'CANCELLED',NULL),
      (107,'G707',5,600,'ACTIVE',NULL),
      (901,'A101',2,720,'ACTIVE','联调'),
      (902,'A101',2,780,'CANCELLED','联调');`)
  if (fixture !== 'design') {
    db.run(memberSchema)
    db.run(`INSERT INTO booking_members VALUES
      (101,1),(101,2),(101,3),(102,2),(102,4),(103,1),(103,5),(104,3)`)
    if (variant) db.run('INSERT INTO booking_members VALUES (105,4),(105,5),(901,2)')
  }
  if (fixture === 'pending' || fixture === 'cancelled') {
    db.run("INSERT INTO bookings VALUES (900,'A101',2,720,?,'联调')", [
      fixture === 'pending' ? 'ACTIVE' : 'CANCELLED',
    ])
  }
  return db
}
