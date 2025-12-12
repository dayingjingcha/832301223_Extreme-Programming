// 页面加载时获取联系人
document.addEventListener('DOMContentLoaded', function() {
    loadContacts();

    // 搜索功能
    document.getElementById('searchInput').addEventListener('input', function(e) {
        searchContacts(e.target.value);
    });

    // 排序功能
    document.getElementById('sortSelect').addEventListener('change', function(e) {
        sortContacts(e.target.value);
    });

    // 显示收藏
    document.getElementById('showFavoritesBtn').addEventListener('click', function() {
        toggleShowFavorites(this);
    });

    // 导出按钮事件
    document.getElementById('exportBtn').addEventListener('click', exportToExcel);

    // 导入按钮事件
    document.getElementById('importButton').addEventListener('click', importFromExcel);

    // 关闭模态框时重置表单
    document.getElementById('addContactModal').addEventListener('hidden.bs.modal', function() {
        document.getElementById('contactForm').reset();
        resetDynamicFields();
    });

    document.getElementById('importModal').addEventListener('hidden.bs.modal', function() {
        document.getElementById('importForm').reset();
        document.getElementById('importProgress').classList.add('d-none');
    });
});

// 显示提示消息
function showToast(message, type = 'success') {
    const toastContainer = document.getElementById('toastContainer');
    const toastId = 'toast-' + Date.now();

    const bgColor = type === 'success' ? 'bg-success' : type === 'error' ? 'bg-danger' : 'bg-info';
    const icon = type === 'success' ? 'fa-check-circle' : type === 'error' ? 'fa-exclamation-circle' : 'fa-info-circle';

    const toastHtml = `
        <div id="${toastId}" class="toast align-items-center text-white ${bgColor} border-0" role="alert">
            <div class="d-flex">
                <div class="toast-body">
                    <i class="fas ${icon} me-2"></i>
                    ${message}
                </div>
                <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button>
            </div>
        </div>
    `;

    toastContainer.insertAdjacentHTML('beforeend', toastHtml);

    const toastElement = document.getElementById(toastId);
    const toast = new bootstrap.Toast(toastElement, { delay: 3000 });
    toast.show();

    // 移除已隐藏的toast
    toastElement.addEventListener('hidden.bs.toast', function() {
        this.remove();
    });
}

// 加载联系人列表
function loadContacts() {
    fetch('/api/contacts')
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                renderContacts(data.data);
                updateContactCount(data.data);
            } else {
                showToast('加载联系人失败: ' + data.error, 'error');
            }
        })
        .catch(error => {
            console.error('Error:', error);
            showToast('网络错误，请检查服务器连接', 'error');
        });
}

// 更新联系人计数
function updateContactCount(contacts) {
    const total = contacts.length;
    const favorites = contacts.filter(c => c.is_favorite).length;

    document.getElementById('contactCount').textContent = `${total} 个联系人`;
    document.getElementById('favoriteCount').textContent = favorites;
}

// 渲染联系人卡片
function renderContacts(contacts) {
    const container = document.getElementById('contactsContainer');

    if (contacts.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-users"></i>
                <h4>暂无联系人</h4>
                <p>点击"添加联系人"按钮开始添加您的第一个联系人</p>
            </div>
        `;
        return;
    }

    container.innerHTML = '';

    contacts.forEach(contact => {
        const card = document.createElement('div');
        card.className = 'col-md-6 col-lg-4';

        // 生成姓名首字母
        const initials = contact.name.charAt(0).toUpperCase();

        // 电话列表HTML
        const phonesHtml = contact.phones && contact.phones.length > 0
            ? contact.phones.map(phone =>
                `<div class="d-flex align-items-center mb-1">
                    <i class="fas fa-phone text-muted me-2" style="width: 20px;"></i>
                    <span class="small">${phone}</span>
                </div>`
            ).join('')
            : '<div class="text-muted small">无电话号码</div>';

        // 邮箱列表HTML
        const emailsHtml = contact.emails && contact.emails.length > 0
            ? contact.emails.map(email =>
                `<div class="d-flex align-items-center mb-1">
                    <i class="fas fa-envelope text-muted me-2" style="width: 20px;"></i>
                    <span class="small">${email}</span>
                </div>`
            ).join('')
            : '<div class="text-muted small">无邮箱地址</div>';

        card.innerHTML = `
            <div class="card contact-card h-100">
                <div class="card-body">
                    <div class="d-flex align-items-start mb-3">
                        <div class="contact-photo flex-shrink-0">
                            ${initials}
                        </div>
                        <div class="flex-grow-1">
                            <div class="d-flex justify-content-between align-items-start">
                                <h5 class="card-title mb-1">${contact.name}</h5>
                                <i class="fas fa-star favorite-star ${contact.is_favorite ? 'active' : ''}"
                                   onclick="toggleFavorite(${contact.id}, this)"
                                   title="${contact.is_favorite ? '取消收藏' : '收藏'}">
                                </i>
                            </div>
                            ${contact.company ? `<h6 class="card-subtitle mb-2 text-muted">
                                <i class="fas fa-building me-1"></i>${contact.company}
                            </h6>` : ''}
                        </div>
                    </div>

                    <div class="mb-3">
                        ${phonesHtml}
                        ${emailsHtml}
                        ${contact.address ? `<div class="d-flex align-items-center mb-1">
                            <i class="fas fa-map-marker-alt text-muted me-2" style="width: 20px;"></i>
                            <span class="small">${contact.address}</span>
                        </div>` : ''}
                        ${contact.notes ? `<div class="mt-2">
                            <small class="text-muted">${contact.notes}</small>
                        </div>` : ''}
                    </div>

                    <div class="action-buttons d-flex justify-content-end">
                        <button class="btn btn-sm btn-danger" onclick="deleteContact(${contact.id})">
                            <i class="fas fa-trash me-1"></i>删除
                        </button>
                    </div>
                </div>
                <div class="card-footer bg-transparent border-top-0 text-end">
                    <small class="text-muted">创建时间: ${new Date(contact.created_at).toLocaleDateString()}</small>
                </div>
            </div>
        `;

        container.appendChild(card);
    });
}

// 搜索联系人
function searchContacts(query) {
    fetch('/api/contacts')
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                const filtered = data.data.filter(contact =>
                    contact.name.toLowerCase().includes(query.toLowerCase()) ||
                    contact.company?.toLowerCase().includes(query.toLowerCase()) ||
                    contact.phones?.some(phone => phone.includes(query)) ||
                    contact.emails?.some(email => email.toLowerCase().includes(query.toLowerCase()))
                );
                renderContacts(filtered);
            }
        });
}

// 排序联系人
function sortContacts(criteria) {
    fetch('/api/contacts')
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                let sorted;
                switch(criteria) {
                    case 'name':
                        sorted = [...data.data].sort((a, b) => a.name.localeCompare(b.name));
                        break;
                    case 'company':
                        sorted = [...data.data].sort((a, b) => (a.company || '').localeCompare(b.company || ''));
                        break;
                    case 'favorite':
                        sorted = [...data.data].sort((a, b) => b.is_favorite - a.is_favorite);
                        break;
                    default:
                        sorted = data.data;
                }
                renderContacts(sorted);
            }
        });
}

// 切换显示收藏
function toggleShowFavorites(button) {
    const showOnlyFavorites = button.classList.toggle('active');

    fetch('/api/contacts')
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                const filtered = showOnlyFavorites
                    ? data.data.filter(contact => contact.is_favorite)
                    : data.data;
                renderContacts(filtered);

                if (showOnlyFavorites) {
                    button.classList.add('btn-warning');
                    button.classList.remove('btn-outline-warning');
                } else {
                    button.classList.remove('btn-warning');
                    button.classList.add('btn-outline-warning');
                }
            }
        });
}

// 重置动态字段
function resetDynamicFields() {
    document.getElementById('phoneContainer').innerHTML = `
        <div class="input-group mb-2">
            <span class="input-group-text"><i class="fas fa-phone"></i></span>
            <input type="tel" class="form-control" name="phones[]" placeholder="输入电话号码">
            <button type="button" class="btn btn-outline-danger" onclick="removeField(this)">
                <i class="fas fa-times"></i>
            </button>
        </div>
    `;

    document.getElementById('emailContainer').innerHTML = `
        <div class="input-group mb-2">
            <span class="input-group-text"><i class="fas fa-envelope"></i></span>
            <input type="email" class="form-control" name="emails[]" placeholder="输入邮箱地址">
            <button type="button" class="btn btn-outline-danger" onclick="removeField(this)">
                <i class="fas fa-times"></i>
            </button>
        </div>
    `;
}

// 动态添加电话字段
function addPhoneField() {
    const container = document.getElementById('phoneContainer');
    const newField = document.createElement('div');
    newField.className = 'input-group mb-2';
    newField.innerHTML = `
        <span class="input-group-text"><i class="fas fa-phone"></i></span>
        <input type="tel" class="form-control" name="phones[]" placeholder="输入电话号码">
        <button type="button" class="btn btn-outline-danger" onclick="removeField(this)">
            <i class="fas fa-times"></i>
        </button>
    `;
    container.appendChild(newField);
}

// 动态添加邮箱字段
function addEmailField() {
    const container = document.getElementById('emailContainer');
    const newField = document.createElement('div');
    newField.className = 'input-group mb-2';
    newField.innerHTML = `
        <span class="input-group-text"><i class="fas fa-envelope"></i></span>
        <input type="email" class="form-control" name="emails[]" placeholder="输入邮箱地址">
        <button type="button" class="btn btn-outline-danger" onclick="removeField(this)">
            <i class="fas fa-times"></i>
        </button>
    `;
    container.appendChild(newField);
}

// 移除字段
function removeField(button) {
    button.closest('.input-group').remove();
}

// 保存联系人
function saveContact() {
    const form = document.getElementById('contactForm');

    if (!form.checkValidity()) {
        form.reportValidity();
        return;
    }

    const formData = {
        name: document.querySelector('input[name="name"]').value,
        company: document.querySelector('input[name="company"]').value,
        phones: Array.from(document.querySelectorAll('input[name="phones[]"]')).map(input => input.value).filter(p => p.trim()),
        emails: Array.from(document.querySelectorAll('input[name="emails[]"]')).map(input => input.value).filter(e => e.trim()),
        address: document.querySelector('input[name="address"]').value,
        notes: document.querySelector('textarea[name="notes"]').value,
        is_favorite: document.querySelector('input[name="is_favorite"]').checked ? 1 : 0
    };

    fetch('/api/contacts', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(formData)
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            // 关闭模态框
            const modal = bootstrap.Modal.getInstance(document.getElementById('addContactModal'));
            modal.hide();

            // 显示成功消息
            showToast('联系人添加成功！');

            // 刷新列表
            loadContacts();
        } else {
            showToast('添加失败: ' + data.error, 'error');
        }
    })
    .catch(error => {
        console.error('Error:', error);
        showToast('网络错误，请重试', 'error');
    });
}

// 切换收藏状态
function toggleFavorite(contactId, starElement) {
    fetch(`/api/contacts/${contactId}/favorite`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' }
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            starElement.classList.toggle('active');
            showToast(data.is_favorite ? '已添加到收藏' : '已取消收藏');
            loadContacts(); // 刷新列表以更新计数
        } else {
            showToast('操作失败: ' + data.error, 'error');
        }
    })
    .catch(error => {
        console.error('Error:', error);
        showToast('网络错误，请重试', 'error');
    });
}

// 删除联系人
function deleteContact(contactId) {
    if (confirm('确定要删除这个联系人吗？此操作不可撤销。')) {
        fetch(`/api/contacts/${contactId}`, {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' }
        })
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                showToast('联系人删除成功');
                loadContacts();
            } else {
                showToast('删除失败: ' + data.error, 'error');
            }
        })
        .catch(error => {
            console.error('Error:', error);
            showToast('网络错误，请重试', 'error');
        });
    }
}

// 导出到Excel
function exportToExcel() {
    fetch('/api/export')
        .then(response => {
            if (response.ok) {
                return response.blob();
            }
            return response.json().then(data => { throw new Error(data.error || '导出失败'); });
        })
        .then(blob => {
            // 创建下载链接
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'contacts_export.xlsx';
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
            document.body.removeChild(a);

            showToast('导出成功，文件已开始下载');
        })
        .catch(error => {
            console.error('Error:', error);
            showToast('导出失败: ' + error.message, 'error');
        });
}

// 从Excel导入
function importFromExcel() {
    const fileInput = document.getElementById('excelFile');
    const file = fileInput.files[0];

    if (!file) {
        showToast('请选择要导入的Excel文件', 'error');
        return;
    }

    // 显示进度
    const progressDiv = document.getElementById('importProgress');
    progressDiv.classList.remove('d-none');

    const formData = new FormData();
    formData.append('file', file);

    fetch('/api/import', {
        method: 'POST',
        body: formData
    })
    .then(response => response.json())
    .then(data => {
        progressDiv.classList.add('d-none');

        if (data.success) {
            // 关闭模态框
            const modal = bootstrap.Modal.getInstance(document.getElementById('importModal'));
            modal.hide();

            showToast(`导入成功！共导入 ${data.imported_count} 个联系人`);
            loadContacts(); // 刷新列表
        } else {
            showToast('导入失败: ' + data.error, 'error');
        }
    })
    .catch(error => {
        progressDiv.classList.add('d-none');
        console.error('Error:', error);
        showToast('导入失败: ' + error.message, 'error');
    });
}




