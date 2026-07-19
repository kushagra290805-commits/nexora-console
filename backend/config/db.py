import sqlite3
import os

DB_PATH = os.path.join(os.path.dirname(__file__), '..', 'nexora.db')

def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_db()
    conn.execute('''
        CREATE TABLE IF NOT EXISTS providers (
            provider_id TEXT PRIMARY KEY,
            api_key TEXT,
            default_model TEXT,
            fallback_model TEXT,
            base_url TEXT
        )
    ''')
    conn.commit()
    conn.close()

init_db()
