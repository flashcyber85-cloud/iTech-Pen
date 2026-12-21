use rusqlite::{params, Connection};
use serde::{Deserialize, Serialize};
use std::{fs, path::PathBuf};
use tauri::Manager;

#[derive(Debug, Clone, Serialize, Deserialize)]
struct Resume {
    id: String,
    name: String,
    role: String,
    updated: String,
    language: String,
    content: serde_json::Value,
}

#[derive(Serialize, Deserialize)]
struct BackupFile {
    format: String,
    version: u32,
    resumes: Vec<Resume>,
}

fn database_path(app: &tauri::AppHandle) -> Result<PathBuf, String> {
    // Portable mode: put portable.txt beside the Windows executable.
    if let Ok(executable) = std::env::current_exe() {
        if let Some(folder) = executable.parent() {
            if folder.join("portable.txt").is_file() {
                let data_folder = folder.join("data");
                fs::create_dir_all(&data_folder).map_err(|e| e.to_string())?;
                return Ok(migrate_old_database(data_folder.join("itech-pen.sqlite3"), None));
            }
        }
    }

    let data_folder = app.path().app_data_dir().map_err(|e| e.to_string())?;
    fs::create_dir_all(&data_folder).map_err(|e| e.to_string())?;
    let old_folder = data_folder.parent().map(|p| p.join("com.itechghz.cv"));
    Ok(migrate_old_database(data_folder.join("itech-pen.sqlite3"), old_folder))
}

/// Older versions (iTech CV) used itech-cv.sqlite3, in a folder named after the old identifier.
/// If the new database does not exist yet, copy the old one (and its WAL files) so no document is lost.
fn migrate_old_database(target: PathBuf, old_identifier_folder: Option<PathBuf>) -> PathBuf {
    if target.exists() {
        return target;
    }
    let mut candidates: Vec<PathBuf> = Vec::new();
    if let Some(folder) = target.parent() {
        candidates.push(folder.join("itech-cv.sqlite3"));
    }
    if let Some(folder) = old_identifier_folder {
        candidates.push(folder.join("itech-cv.sqlite3"));
    }
    for old in candidates {
        if old.is_file() && fs::copy(&old, &target).is_ok() {
            for suffix in ["-wal", "-shm"] {
                let mut from = old.clone().into_os_string();
                from.push(suffix);
                let mut to = target.clone().into_os_string();
                to.push(suffix);
                let from = PathBuf::from(from);
                if from.is_file() {
                    let _ = fs::copy(from, PathBuf::from(to));
                }
            }
            break;
        }
    }
    target
}

fn open_database(app: &tauri::AppHandle) -> Result<Connection, String> {
    let connection = Connection::open(database_path(app)?).map_err(|e| e.to_string())?;
    connection.execute_batch(
        "PRAGMA journal_mode = WAL;
         PRAGMA foreign_keys = ON;
         CREATE TABLE IF NOT EXISTS resumes (
           id TEXT PRIMARY KEY NOT NULL,
           name TEXT NOT NULL,
           role TEXT NOT NULL,
           updated TEXT NOT NULL,
           language TEXT NOT NULL,
           content TEXT NOT NULL
         );"
    ).map_err(|e| e.to_string())?;
    Ok(connection)
}

#[tauri::command]
fn save_resume(app: tauri::AppHandle, resume: Resume) -> Result<(), String> {
    let connection = open_database(&app)?;
    let content = serde_json::to_string(&resume.content).map_err(|e| e.to_string())?;
    connection.execute(
        "INSERT INTO resumes (id,name,role,updated,language,content)
         VALUES (?1,?2,?3,?4,?5,?6)
         ON CONFLICT(id) DO UPDATE SET
           name=excluded.name, role=excluded.role, updated=excluded.updated,
           language=excluded.language, content=excluded.content",
        params![resume.id, resume.name, resume.role, resume.updated, resume.language, content],
    ).map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
fn list_resumes(app: tauri::AppHandle) -> Result<Vec<Resume>, String> {
    let connection = open_database(&app)?;
    let mut statement = connection.prepare(
        "SELECT id,name,role,updated,language,content FROM resumes ORDER BY updated DESC"
    ).map_err(|e| e.to_string())?;

    let rows = statement.query_map([], |row| {
        Ok((
            row.get::<_, String>(0)?,
            row.get::<_, String>(1)?,
            row.get::<_, String>(2)?,
            row.get::<_, String>(3)?,
            row.get::<_, String>(4)?,
            row.get::<_, String>(5)?,
        ))
    }).map_err(|e| e.to_string())?;

    let raw_rows: Vec<_> = rows.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())?;
    raw_rows.into_iter().map(|(id, name, role, updated, language, raw_content)| {
        let content = serde_json::from_str(&raw_content).map_err(|e| e.to_string())?;
        Ok(Resume { id, name, role, updated, language, content })
    }).collect()
}

#[tauri::command]
fn delete_resume(app: tauri::AppHandle, id: String) -> Result<(), String> {
    open_database(&app)?
        .execute("DELETE FROM resumes WHERE id = ?1", params![id])
        .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
fn export_backup(app: tauri::AppHandle) -> Result<String, String> {
    let backup = BackupFile {
        format: "itech-pen-backup".to_string(),
        version: 1,
        resumes: list_resumes(app)?,
    };
    serde_json::to_string_pretty(&backup).map_err(|e| e.to_string())
}

#[tauri::command]
fn restore_backup(app: tauri::AppHandle, backup: String) -> Result<usize, String> {
    let parsed: BackupFile = serde_json::from_str(&backup).map_err(|e| e.to_string())?;
    if (parsed.format != "itech-pen-backup" && parsed.format != "itech-cv-backup") || parsed.version != 1 {
        return Err("Unsupported iTech Pen backup format or version".to_string());
    }

    let mut connection = open_database(&app)?;
    let transaction = connection.transaction().map_err(|e| e.to_string())?;
    transaction.execute("DELETE FROM resumes", []).map_err(|e| e.to_string())?;

    for resume in &parsed.resumes {
        let content = serde_json::to_string(&resume.content).map_err(|e| e.to_string())?;
        transaction.execute(
            "INSERT INTO resumes (id,name,role,updated,language,content) VALUES (?1,?2,?3,?4,?5,?6)",
            params![resume.id, resume.name, resume.role, resume.updated, resume.language, content],
        ).map_err(|e| e.to_string())?;
    }

    let count = parsed.resumes.len();
    transaction.commit().map_err(|e| e.to_string())?;
    Ok(count)
}

/// Opens the Supabase site in the system browser. Only supabase.com addresses are accepted.
#[tauri::command]
fn open_url(url: String) -> Result<(), String> {
    if !(url == "https://supabase.com" || url.starts_with("https://supabase.com/")) { return Err("address not allowed".into()); }
    #[cfg(target_os = "windows")]
    {
        use std::os::windows::process::CommandExt;
        std::process::Command::new("cmd").args(["/C", "start", "", &url]).creation_flags(0x0800_0000).spawn().map_err(|e| e.to_string())?;
    }
    #[cfg(target_os = "macos")]
    { std::process::Command::new("open").arg(&url).spawn().map_err(|e| e.to_string())?; }
    #[cfg(all(unix, not(target_os = "macos")))]
    { std::process::Command::new("xdg-open").arg(&url).spawn().map_err(|e| e.to_string())?; }
    Ok(())
}

pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            save_resume,
            list_resumes,
            delete_resume,
            export_backup,
            restore_backup,
            open_url
        ])
        .run(tauri::generate_context!())
        .expect("failed to start iTech Pen");
}
