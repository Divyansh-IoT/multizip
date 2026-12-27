use rusqlite::Connection;
use std::path::Path;

#[derive(Debug, serde::Serialize)]
#[serde(tag = "code")]
pub enum Failure { Storage }

pub fn count(path: &Path) -> Result<i64, Failure> {
    let db = Connection::open(path).map_err(|_| Failure::Storage)?;
    initialize(&db).map_err(|_| Failure::Storage)
}

fn initialize(db: &Connection) -> rusqlite::Result<i64> {
    db.execute_batch("CREATE TABLE IF NOT EXISTS operations (
        id INTEGER PRIMARY KEY, kind TEXT NOT NULL, state TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);")?;
    db.query_row("SELECT COUNT(*) FROM operations", [], |row| row.get(0))
}

#[test]
fn initialization_preserves_records() {
    let db = Connection::open_in_memory().unwrap();
    assert_eq!(initialize(&db).unwrap(), 0);
    db.execute("INSERT INTO operations(kind,state) VALUES ('test','pending')", []).unwrap();
    assert_eq!(initialize(&db).unwrap(), 1);
}
