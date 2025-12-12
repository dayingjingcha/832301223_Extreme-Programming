import sqlite3
from datetime import datetime


def get_db_connection():
    """创建数据库连接"""
    conn = sqlite3.connect('contacts.db')
    conn.row_factory = sqlite3.Row  # 允许以字典形式访问行
    return conn


def init_db():
    """初始化数据库表"""
    conn = get_db_connection()
    cursor = conn.cursor()

    # 创建联系人表
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS contacts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            company TEXT,
            phone TEXT,
            email TEXT,
            address TEXT,
            notes TEXT,
            is_favorite INTEGER DEFAULT 0,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')

    conn.commit()
    conn.close()


def get_all_contacts():
    """获取所有联系人，收藏的排在前面"""
    conn = get_db_connection()
    cursor = conn.cursor()

    cursor.execute('''
        SELECT * FROM contacts 
        ORDER BY is_favorite DESC, name ASC
    ''')

    contacts = []
    for row in cursor.fetchall():
        contact = dict(row)
        # 将分号分隔的字符串转回列表
        contact['phones'] = contact['phone'].split(';') if contact['phone'] else []
        contact['emails'] = contact['email'].split(';') if contact['email'] else []
        contacts.append(contact)

    conn.close()
    return contacts


def add_contact(contact_data):
    """添加新联系人"""
    conn = get_db_connection()
    cursor = conn.cursor()

    cursor.execute('''
        INSERT INTO contacts (name, company, phone, email, address, notes, is_favorite)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    ''', (
        contact_data['name'],
        contact_data['company'],
        contact_data['phone'],
        contact_data['email'],
        contact_data['address'],
        contact_data['notes'],
        contact_data['is_favorite']
    ))

    contact_id = cursor.lastrowid
    conn.commit()
    conn.close()
    return contact_id


def toggle_favorite(contact_id):
    """切换收藏状态"""
    conn = get_db_connection()
    cursor = conn.cursor()

    # 获取当前状态
    cursor.execute('SELECT is_favorite FROM contacts WHERE id = ?', (contact_id,))
    current = cursor.fetchone()

    if current:
        new_status = 0 if current[0] == 1 else 1
        cursor.execute('UPDATE contacts SET is_favorite = ? WHERE id = ?', (new_status, contact_id))
        conn.commit()
        conn.close()
        return new_status

    conn.close()
    return None


def delete_contact(contact_id):
    """删除联系人"""
    conn = get_db_connection()
    cursor = conn.cursor()

    cursor.execute('DELETE FROM contacts WHERE id = ?', (contact_id,))
    conn.commit()
    conn.close()