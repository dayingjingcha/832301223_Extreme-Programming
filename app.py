from flask import Flask, render_template, request, jsonify, send_file, redirect, url_for
from database import init_db, get_all_contacts, add_contact, toggle_favorite, delete_contact
from excel_utils import export_to_excel, import_from_excel
import os
import json

app = Flask(__name__)
app.config['SECRET_KEY'] = 'your-secret-key-here'
app.config['UPLOAD_FOLDER'] = 'uploads'
app.config['MAX_CONTENT_LENGTH'] = 16 * 1024 * 1024  # 16MB max file size

# 初始化数据库
init_db()

# 创建必要的目录
os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)
os.makedirs('static/exports', exist_ok=True)


# 主页路由 - 渲染前端页面
@app.route('/')
def index():
    return render_template('index.html')


# API: 获取所有联系人
@app.route('/api/contacts', methods=['GET'])
def api_get_contacts():
    try:
        contacts = get_all_contacts()
        return jsonify({'success': True, 'data': contacts})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500


# API: 创建新联系人
@app.route('/api/contacts', methods=['POST'])
def api_add_contact():
    try:
        data = request.get_json()
        if not data:
            return jsonify({'success': False, 'error': 'No data provided'}), 400

        # 支持多电话、多邮箱
        phones = data.get('phones', [])
        emails = data.get('emails', [])

        # 验证必填字段
        if not data.get('name'):
            return jsonify({'success': False, 'error': 'Name is required'}), 400

        # 将列表转换为字符串存储，用分号分隔
        phone_str = ';'.join([p.strip() for p in phones if p.strip()])
        email_str = ';'.join([e.strip() for e in emails if e.strip()])

        contact_data = {
            'name': data['name'].strip(),
            'company': data.get('company', '').strip(),
            'phone': phone_str,
            'email': email_str,
            'address': data.get('address', '').strip(),
            'notes': data.get('notes', '').strip(),
            'is_favorite': data.get('is_favorite', 0)
        }

        contact_id = add_contact(contact_data)
        return jsonify({'success': True, 'id': contact_id, 'message': 'Contact added successfully'})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 400


# API: 切换收藏状态
@app.route('/api/contacts/<int:contact_id>/favorite', methods=['PUT'])
def api_toggle_favorite(contact_id):
    try:
        result = toggle_favorite(contact_id)
        if result is not None:
            return jsonify({'success': True, 'is_favorite': result})
        else:
            return jsonify({'success': False, 'error': 'Contact not found'}), 404
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 400


# API: 删除联系人
@app.route('/api/contacts/<int:contact_id>', methods=['DELETE'])
def api_delete_contact(contact_id):
    try:
        delete_contact(contact_id)
        return jsonify({'success': True, 'message': 'Contact deleted successfully'})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 400


# API: 导出到Excel
@app.route('/api/export', methods=['GET'])
def api_export():
    try:
        file_path = export_to_excel()
        if os.path.exists(file_path):
            return send_file(
                file_path,
                as_attachment=True,
                download_name='contacts_export.xlsx',
                mimetype='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
            )
        else:
            return jsonify({'success': False, 'error': 'Export file not found'}), 404
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500


# API: 从Excel导入
@app.route('/api/import', methods=['POST'])
def api_import():
    try:
        # 检查文件是否存在
        if 'file' not in request.files:
            return jsonify({'success': False, 'error': 'No file uploaded'}), 400

        file = request.files['file']
        if file.filename == '':
            return jsonify({'success': False, 'error': 'No file selected'}), 400

        # 检查文件扩展名
        allowed_extensions = {'xlsx', 'xls'}
        file_ext = file.filename.rsplit('.', 1)[1].lower() if '.' in file.filename else ''
        if file_ext not in allowed_extensions:
            return jsonify({'success': False, 'error': 'Only Excel files are allowed'}), 400

        # 保存上传的文件
        file_path = os.path.join(app.config['UPLOAD_FOLDER'], file.filename)
        file.save(file_path)

        try:
            # 导入数据
            import_count = import_from_excel(file_path)

            # 清理文件
            if os.path.exists(file_path):
                os.remove(file_path)

            return jsonify({
                'success': True,
                'imported_count': import_count,
                'message': f'Successfully imported {import_count} contacts'
            })
        except Exception as import_error:
            # 清理文件
            if os.path.exists(file_path):
                os.remove(file_path)
            return jsonify({'success': False, 'error': str(import_error)}), 400

    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500


# 错误处理
@app.errorhandler(404)
def not_found_error(error):
    return jsonify({'success': False, 'error': 'Resource not found'}), 404


@app.errorhandler(500)
def internal_error(error):
    return jsonify({'success': False, 'error': 'Internal server error'}), 500


if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)