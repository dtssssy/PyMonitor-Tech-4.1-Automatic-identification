// PyMonitor Tech 4.1 client helpers
// Group collapse preferences are stored locally in this browser only.
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('[data-confirm]').forEach((el) => {
    el.addEventListener('click', (event) => {
      if (!window.confirm(el.dataset.confirm)) event.preventDefault();
    });
  });


  const refreshButton = document.getElementById('server-info-refresh');
  if (refreshButton) {
    refreshButton.addEventListener('click', async () => {
      const card = document.getElementById('server-info-card');
      const message = document.getElementById('server-info-message');
      refreshButton.disabled = true;
      card.classList.add('is-refreshing');
      message.textContent = '正在重新识别…';
      try {
        const response = await fetch('/api/server-info/refresh', {
          method: 'POST', headers: {'X-Requested-With': 'XMLHttpRequest'}
        });
        const payload = await response.json();
        if (!response.ok || !payload.ok) throw new Error(payload.error || '刷新失败');
        const info = payload.server_info;
        document.getElementById('server-flag').textContent = info.flag || '🌐';
        document.getElementById('server-country').textContent = info.country_name || '暂未识别';
        document.getElementById('server-country-code').textContent = info.country_code || '--';
        document.getElementById('server-ipv4').textContent = info.ipv4 || '暂不可用';
        document.getElementById('server-ipv6').textContent = info.ipv6 || '暂不可用';
        document.getElementById('server-state').textContent = info.status === 'ok' ? '识别成功' : (info.status === 'partial' ? '部分可用' : '暂不可用');
        document.getElementById('server-updated').textContent = info.updated_text || '刚刚更新';
        message.textContent = '更新完成';
      } catch (error) {
        message.textContent = error.message || '刷新失败，请稍后重试';
      } finally {
        refreshButton.disabled = false;
        card.classList.remove('is-refreshing');
      }
    });
  }

  document.querySelectorAll('[data-group-toggle]').forEach((button) => {
    const id = button.dataset.groupToggle;
    const content = document.querySelector(`[data-group-content="${CSS.escape(id)}"]`);
    if (!content) return;
    const key = `pymonitor.group.${id}.collapsed`;
    const collapsed = localStorage.getItem(key) === '1';
    content.classList.toggle('is-collapsed', collapsed);
    button.setAttribute('aria-expanded', String(!collapsed));
    button.querySelector('.group-heading-right').textContent = collapsed ? '点击展开' : '点击折叠';
    button.addEventListener('click', () => {
      const nextCollapsed = !content.classList.contains('is-collapsed');
      content.classList.toggle('is-collapsed', nextCollapsed);
      button.setAttribute('aria-expanded', String(!nextCollapsed));
      button.querySelector('.group-heading-right').textContent = nextCollapsed ? '点击展开' : '点击折叠';
      localStorage.setItem(key, nextCollapsed ? '1' : '0');
    });
  });
});
