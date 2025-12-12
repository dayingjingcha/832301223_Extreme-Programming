import pandas as pd
from database import get_db_connection, add_contact
from datetime import datetime


def export_to_excel():
    """导出联系人到Excel文件"""
    conn = get_db_connection()

    # 读取数据
    query = "SELECT name, company, phone, email, address, notes, is_favorite FROM contacts"
    df = pd.read_sql_query(query, conn)

    conn.close()

    # 重命名列名为中文
    df.columns = ['姓名', '公司', '电话', '邮箱', '地址', '备注', '是否收藏']

    # 将收藏状态转换为是/否
    df['是否收藏'] = df['是否收藏'].apply(lambda x: '是' if x == 1 else '否')

    # 生成文件名
    timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
    filename = f'contacts_export_{timestamp}.xlsx'
    filepath = f'static/exports/{filename}'

    # 确保目录存在
    import os
    os.makedirs('static/exports', exist_ok=True)

    # 保存到Excel
    df.to_excel(filepath, index=False, engine='openpyxl')

    return filepath


def import_from_excel(filepath):
    """从Excel文件导入联系人"""
    try:
        # 读取Excel文件
        df = pd.read_excel(filepath, engine='openpyxl')

        # 确保列名匹配
        column_mapping = {
            '姓名': 'name',
            '公司': 'company',
            '电话': 'phone',
            '邮箱': 'email',
            '地址': 'address',
            '备注': 'notes',
            '是否收藏': 'is_favorite'
        }

        # 重命名列
        df.rename(columns=column_mapping, inplace=True)

        # 处理收藏列
        if 'is_favorite' in df.columns:
            df['is_favorite'] = df['is_favorite'].apply(
                lambda x: 1 if str(x).strip() in ['是', 'Yes', 'True', '1'] else 0
            )
        else:
            df['is_favorite'] = 0

        # 处理缺失值
        df.fillna('', inplace=True)

        # 导入到数据库
        conn = get_db_connection()
        cursor = conn.cursor()

        imported_count = 0
        for _, row in df.iterrows():
            # 检查是否已存在（基于姓名和电话）
            cursor.execute(
                'SELECT id FROM contacts WHERE name = ? AND phone = ?',
                (row['name'], row['phone'])
            )

            if not cursor.fetchone():
                cursor.execute('''
                    INSERT INTO contacts (name, company, phone, email, address, notes, is_favorite)
                    VALUES (?, ?, ?, ?, ?, ?, ?)
                ''', (
                    row['name'],
                    row['company'],
                    row['phone'],
                    row['email'],
                    row['address'],
                    row['notes'],
                    row['is_favorite']
                ))
                imported_count += 1

        conn.commit()
        conn.close()

        return imported_count

    except Exception as e:
        print(f"导入错误: {str(e)}")
        raise




