// ===== TOAST NOTIFICATION - Thay thế alert() =====

(function () {
    // Tạo container
    function createContainer() {
        if (document.getElementById('toast-container')) return;
        const el = document.createElement('div');
        el.id = 'toast-container';
        el.style.cssText = 'position:fixed;top:24px;right:24px;z-index:99999;display:flex;flex-direction:column;gap:10px;pointer-events:none;';
        document.body.appendChild(el);
    }

    // Tạo confirm overlay
    function createConfirmOverlay() {
        if (document.getElementById('confirm-overlay')) return;
        const el = document.createElement('div');
        el.id = 'confirm-overlay';
        el.style.cssText = 'display:none;position:fixed;inset:0;background:rgba(0,0,0,.5);z-index:99998;align-items:center;justify-content:center;padding:20px;font-family:Inter,sans-serif;';
        el.innerHTML = `
            <div id="confirm-box" style="background:#fff;border-radius:20px;padding:32px 28px 24px;max-width:400px;width:100%;box-shadow:0 20px 60px rgba(0,0,0,.2);text-align:center;">
                <div id="confirm-icon" style="font-size:48px;margin-bottom:14px;"></div>
                <div id="confirm-title" style="font-size:18px;font-weight:700;color:#1a1a2e;margin-bottom:8px;"></div>
                <div id="confirm-msg" style="font-size:14px;color:#8a94a6;line-height:1.6;margin-bottom:24px;"></div>
                <div style="display:flex;gap:10px;justify-content:center;">
                    <button id="confirm-cancel" style="padding:11px 24px;border-radius:10px;font-size:14px;font-weight:600;background:#f0f4f8;color:#4a5568;border:1.5px solid #e8edf2;cursor:pointer;font-family:Inter,sans-serif;"></button>
                    <button id="confirm-ok" style="padding:11px 24px;border-radius:10px;font-size:14px;font-weight:600;color:#fff;border:none;cursor:pointer;font-family:Inter,sans-serif;"></button>
                </div>
            </div>`;
        document.body.appendChild(el);
    }

    // Inject CSS
    function injectCSS() {
        if (document.getElementById('toast-style')) return;
        const style = document.createElement('style');
        style.id = 'toast-style';
        style.textContent = `
            @keyframes toastIn  { from{opacity:0;transform:translateX(60px) scale(.9)} to{opacity:1;transform:translateX(0) scale(1)} }
            @keyframes toastOut { from{opacity:1;transform:translateX(0) scale(1)} to{opacity:0;transform:translateX(60px) scale(.9)} }
            @keyframes toastProg{ from{width:100%} to{width:0%} }
            .toast-item {
                display:flex;align-items:flex-start;gap:12px;
                background:#fff;border-radius:14px;padding:16px 18px;
                min-width:300px;max-width:380px;
                box-shadow:0 8px 32px rgba(0,0,0,.14);
                pointer-events:all;
                animation:toastIn .35s cubic-bezier(.34,1.56,.64,1);
                position:relative;overflow:hidden;
                font-family:Inter,sans-serif;
            }
            .toast-item.hide { animation:toastOut .3s ease forwards; }
            .toast-success { border-left:4px solid #52c41a; }
            .toast-error   { border-left:4px solid #ff4d4f; }
            .toast-warning { border-left:4px solid #fa8c16; }
            .toast-info    { border-left:4px solid #1890ff; }
            .toast-icon-wrap { font-size:22px;flex-shrink:0;margin-top:1px; }
            .toast-body { flex:1; }
            .toast-title { font-size:14px;font-weight:700;color:#1a1a2e;margin-bottom:3px; }
            .toast-msg   { font-size:13px;color:#4a5568;line-height:1.5; }
            .toast-close { background:none;border:none;font-size:16px;color:#c0c8d4;cursor:pointer;padding:0;flex-shrink:0;transition:color .2s; }
            .toast-close:hover { color:#4a5568; }
            .toast-bar { position:absolute;bottom:0;left:0;height:3px;animation:toastProg 3s linear forwards; }
            .toast-success .toast-bar { background:#52c41a; }
            .toast-error   .toast-bar { background:#ff4d4f; }
            .toast-warning .toast-bar { background:#fa8c16; }
            .toast-info    .toast-bar { background:#1890ff; }
        `;
        document.head.appendChild(style);
    }

    // Khởi tạo khi DOM sẵn sàng
    function init() {
        createContainer();
        createConfirmOverlay();
        injectCSS();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

    // ===== SHOW TOAST =====
    window.showToast = function (message, type = 'success', title = '') {
        // Đảm bảo container tồn tại
        if (!document.getElementById('toast-container')) createContainer();
        injectCSS();

        const icons    = { success: '✅', error: '❌', warning: '⚠️', info: 'ℹ️' };
        const titles   = { success: 'Thành công', error: 'Lỗi', warning: 'Cảnh báo', info: 'Thông báo' };

        const toast = document.createElement('div');
        toast.className = `toast-item toast-${type}`;
        toast.innerHTML = `
            <div class="toast-icon-wrap">${icons[type] || '📢'}</div>
            <div class="toast-body">
                <div class="toast-title">${title || titles[type]}</div>
                <div class="toast-msg">${message}</div>
            </div>
            <button class="toast-close" onclick="this.closest('.toast-item').classList.add('hide');setTimeout(()=>this.closest('.toast-item')?.remove(),300)">✕</button>
            <div class="toast-bar"></div>`;

        document.getElementById('toast-container').appendChild(toast);
        setTimeout(() => {
            toast.classList.add('hide');
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    };

    // ===== SHOW CONFIRM =====
    window.showConfirm = function (message, onConfirm, options = {}) {
        if (!document.getElementById('confirm-overlay')) createConfirmOverlay();

        const {
            title       = 'Xác nhận',
            icon        = '🗑️',
            confirmText = 'Xác nhận',
            cancelText  = 'Hủy',
            type        = 'danger'
        } = options;

        const bgMap = {
            danger:  'linear-gradient(135deg,#ff4d4f,#cf1322)',
            primary: 'linear-gradient(135deg,#52c41a,#389e0d)',
            blue:    'linear-gradient(135deg,#1890ff,#096dd9)'
        };

        const overlay = document.getElementById('confirm-overlay');
        document.getElementById('confirm-icon').textContent  = icon;
        document.getElementById('confirm-title').textContent = title;
        document.getElementById('confirm-msg').textContent   = message;

        const cancelBtn = document.getElementById('confirm-cancel');
        const okBtn     = document.getElementById('confirm-ok');
        cancelBtn.textContent = cancelText;
        okBtn.textContent     = confirmText;
        okBtn.style.background = bgMap[type] || bgMap.danger;

        overlay.style.display = 'flex';

        // Xóa event cũ bằng clone
        const newOk = okBtn.cloneNode(true);
        newOk.textContent      = confirmText;
        newOk.style.background = bgMap[type] || bgMap.danger;
        okBtn.parentNode.replaceChild(newOk, okBtn);

        const newCancel = cancelBtn.cloneNode(true);
        newCancel.textContent = cancelText;
        cancelBtn.parentNode.replaceChild(newCancel, cancelBtn);

        newOk.onclick     = () => { overlay.style.display = 'none'; onConfirm(); };
        newCancel.onclick = () => { overlay.style.display = 'none'; };
        overlay.onclick   = (e) => { if (e.target === overlay) overlay.style.display = 'none'; };
    };

    // ===== GHI ĐÈ window.alert() =====
    window.alert = function (message) {
        const msg = String(message).toLowerCase();
        let type = 'success';
        if (msg.includes('lỗi') || msg.includes('error') || msg.includes('thất bại') ||
            msg.includes('không thể') || msg.includes('sai') || msg.includes('không đúng') ||
            msg.includes('không tìm') || msg.includes('không có quyền')) {
            type = 'error';
        } else if (msg.includes('cảnh báo') || msg.includes('chú ý') || msg.includes('warning')) {
            type = 'warning';
        } else if (msg.includes('thông báo') || msg.includes('info')) {
            type = 'info';
        }
        showToast(message, type);
    };

})();
