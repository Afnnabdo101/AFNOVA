'use strict';

(() => {
  const $ = selector => document.querySelector(selector);
  const recipients = {
    'nova-phone': { name: 'هاتف Nova', platform: 'Android', icon: '#i-phone' },
    'nova-laptop': { name: 'حاسوب Nova', platform: 'Windows', icon: '#i-laptop' }
  };
  const sampleFile = { name: 'مشروع AFNOVA.zip', size: 248 * 1048576, demo: true };
  const state = {
    status: 'ready', progress: 0, file: { ...sampleFile }, recipientId: 'nova-phone',
    elapsed: 0, sent: 0, speed: 0, duration: 0, timer: null, connectTimer: null,
    lastTick: 0, history: [], motionOff: false
  };
  const ui = {
    input: $('#fileInput'), dropzone: $('#dropzone'), start: $('#startTransfer'),
    label: $('#startLabel'), cancel: $('#cancelTransfer'), reset: $('#resetTransfer'),
    approval: $('#approvalPanel'), accept: $('#acceptTransfer'), reject: $('#rejectTransfer'),
    progress: $('#progressValue'), track: $('#progressTrack'), line: $('#progressLine'),
    speed: $('#speedValue'), time: $('#timeValue'), sent: $('#sentValue'),
    status: $('#transferState'), tag: $('#stateTag'), fileName: $('#fileName'),
    fileMeta: $('#fileMeta'), fileBadge: $('#fileBadge'), fileStatus: $('#fileStatus'),
    activity: $('#activityText'), step: $('#activityStep'), history: $('#historyList'),
    toast: $('#toast'), toastText: $('#toastText'), recipientDialog: $('#recipientDialog')
  };
  const statusLabels = {
    ready: ['جاهز لبدء المحاكاة', 'جاهز', 'بدء المحاكاة'],
    connecting: ['جارٍ تجهيز المسار التجريبي…', 'تجهيز', 'جارٍ التجهيز…'],
    waiting: ['بانتظار رد المستلم التجريبي', 'انتظار', 'اختر القبول أو الرفض'],
    transferring: ['محاكاة نقل الملف جارية', 'في حركة', 'إيقاف مؤقت'],
    paused: ['المحاكاة متوقفة مؤقتًا', 'متوقف', 'متابعة المحاكاة'],
    completed: ['اكتملت المحاكاة بنجاح', 'مكتمل', 'محاكاة جديدة'],
    cancelled: ['تم إلغاء المحاكاة', 'ملغى', 'المحاولة مجددًا']
  };
  const isBusy = () => ['connecting', 'waiting', 'transferring', 'paused'].includes(state.status);

  function formatBytes(bytes) {
    if (bytes === 0) return '0 B';
    const units = ['B', 'KB', 'MB', 'GB', 'TB'];
    const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
    const value = bytes / (1024 ** index);
    return `${Number(value.toFixed(index === 0 ? 0 : 2))} ${units[index]}`;
  }
  function formatTime(seconds) {
    const value = Math.floor(seconds);
    return `${String(Math.floor(value / 60)).padStart(2, '0')}:${String(value % 60).padStart(2, '0')}`;
  }
  function toast(message) {
    ui.toastText.textContent = message;
    ui.toast.classList.add('show');
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => ui.toast.classList.remove('show'), 3200);
  }
  function log(message) {
    state.history.unshift({ message, at: new Date() });
    state.history = state.history.slice(0, 8);
    ui.activity.textContent = message;
    ui.history.replaceChildren();
    state.history.slice(0, 3).forEach(entry => {
      const item = document.createElement('li');
      const text = document.createElement('span');
      const timestamp = document.createElement('time');
      text.textContent = entry.message;
      timestamp.dateTime = entry.at.toISOString();
      timestamp.textContent = entry.at.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
      item.append(text, timestamp);
      ui.history.append(item);
    });
    $('#historyCount').textContent = String(state.history.length);
  }
  function clearTimers() {
    clearInterval(state.timer);
    clearTimeout(state.connectTimer);
    state.timer = null;
    state.connectTimer = null;
  }
  function renderMetrics() {
    const percent = Math.round(state.progress);
    ui.progress.textContent = `${percent}%`;
    $('#corePercent').textContent = `${percent}%`;
    ui.line.style.width = `${state.progress}%`;
    ui.track.setAttribute('aria-valuenow', String(percent));
    ui.time.textContent = formatTime(state.elapsed);
    ui.sent.textContent = formatBytes(state.sent);
    ui.speed.textContent = state.status === 'transferring' ? `${formatBytes(state.speed)}/s` : state.status === 'completed' ? 'تم' : state.status === 'paused' ? '0 B/s' : '—';
  }
  function setStatus(next) {
    state.status = next;
    document.body.dataset.status = next;
    const [label, tag, button] = statusLabels[next];
    ui.status.textContent = label;
    ui.tag.textContent = tag;
    ui.step.textContent = tag;
    ui.label.textContent = button;
    ui.start.disabled = ['connecting', 'waiting'].includes(next) || !state.file;
    ui.cancel.hidden = !isBusy();
    ui.approval.hidden = next !== 'waiting';
    ui.dropzone.disabled = isBusy();
    ui.input.disabled = isBusy();
    $('#recipientButton').disabled = isBusy();
    $('#addRecipient').disabled = isBusy();
    $('#visualTag').textContent = next === 'transferring' ? 'SIMULATING' : 'DEMO';
    const phase = { ready: 0, connecting: 1, waiting: 1, transferring: 2, paused: 2, completed: 3, cancelled: -1 }[next];
    document.querySelectorAll('[data-step]').forEach((step, index) => {
      step.classList.toggle('current', index === phase);
      step.classList.toggle('done', phase > index);
    });
    renderMetrics();
  }
  function clearProgress() {
    state.progress = 0;
    state.elapsed = 0;
    state.sent = 0;
    state.speed = 0;
    state.duration = 0;
  }
  function renderFile() {
    const file = state.file;
    ui.fileName.textContent = file.name;
    ui.fileName.title = file.name;
    ui.fileMeta.textContent = `${formatBytes(file.size)} · ${file.demo ? 'ملف تجريبي' : 'محلي، لا يُرفع'}`;
    const extension = file.name.includes('.') ? file.name.split('.').pop().slice(0, 5).toUpperCase() : 'FILE';
    ui.fileBadge.textContent = extension || 'FILE';
    ui.fileStatus.textContent = file.demo ? 'ملف تجريبي' : 'ملفك جاهز';
    $('#dropTitle').textContent = file.demo ? 'ضع ملفك هنا' : 'ملفك جاهز للتجربة';
    $('#dropSub').textContent = file.demo ? 'اسحب وأفلت، أو اضغط للاختيار' : 'اضغط لاختيار ملف آخر، أو اسحبه هنا';
  }
  function selectFile(file) {
    if (isBusy()) { toast('ألغِ المحاكاة أو أعد ضبطها قبل تغيير الملف'); return false; }
    if (!file || typeof file.name !== 'string' || !Number.isFinite(file.size) || file.size < 0) return false;
    clearTimers();
    clearProgress();
    state.file = { name: file.name, size: file.size, demo: false };
    renderFile();
    setStatus('ready');
    log(`تم اختيار ${file.name} — ${formatBytes(file.size)}`);
    toast('تم اختيار الملف محليًا، دون رفعه');
    return true;
  }
  function renderRecipient() {
    const recipient = recipients[state.recipientId];
    $('#recipientName').textContent = recipient.name;
    $('#recipientMeta').textContent = `${recipient.platform} · جهاز تجريبي`;
    $('#visualRecipient').textContent = recipient.name;
    $('#recipientIcon use').setAttribute('href', recipient.icon);
    $('#visualRecipientIcon use').setAttribute('href', recipient.icon);
    document.querySelectorAll('[data-recipient]').forEach(button => {
      const selected = button.dataset.recipient === state.recipientId;
      button.classList.toggle('selected', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
  }
  function selectRecipient(id) {
    if (isBusy()) { toast('ألغِ المحاكاة أو أعد ضبطها قبل تغيير المستلم'); return false; }
    if (!recipients[id]) return false;
    state.recipientId = id;
    clearTimers();
    clearProgress();
    setStatus('ready');
    renderRecipient();
    if (ui.recipientDialog.open) ui.recipientDialog.close();
    log(`الوجهة التجريبية: ${recipients[id].name}`);
    return true;
  }
  function start() {
    if (state.status === 'transferring') return pause();
    if (state.status === 'paused') return resume();
    if (['connecting', 'waiting'].includes(state.status)) return false;
    if (!state.file) { toast('اختر ملفًا أولًا'); return false; }
    clearTimers();
    clearProgress();
    setStatus('connecting');
    log(`تجهيز طلب تجريبي إلى ${recipients[state.recipientId].name}`);
    state.connectTimer = setTimeout(() => {
      state.connectTimer = null;
      if (state.status !== 'connecting') return;
      setStatus('waiting');
      log('الطلب جاهز؛ اختر رد المستلم التجريبي');
      toast('جرّب قبول الطلب أو رفضه من بطاقة الرحلة');
    }, 900);
    return true;
  }
  function beginTicker() {
    clearInterval(state.timer);
    state.lastTick = performance.now();
    state.timer = setInterval(() => {
      if (state.status !== 'transferring') return;
      const now = performance.now();
      const delta = Math.max(0, (now - state.lastTick) / 1000);
      state.lastTick = now;
      state.elapsed = Math.min(state.duration, state.elapsed + delta);
      state.progress = Math.min(100, state.elapsed / state.duration * 100);
      state.sent = Math.min(state.file.size, Math.floor(state.file.size * state.progress / 100));
      renderMetrics();
      if (state.progress >= 100) {
        clearTimers();
        state.sent = state.file.size;
        setStatus('completed');
        log(`اكتملت محاكاة ${state.file.name} — لم يُرسل الملف فعليًا`);
        toast('اكتملت التجربة! الملف لم يغادر جهازك');
      }
    }, 200);
  }
  function accept() {
    if (state.status !== 'waiting') return false;
    state.duration = Math.max(4, Math.min(15, state.file.size / (20 * 1048576)));
    state.speed = state.file.size / state.duration;
    setStatus('transferring');
    log('تم القبول التجريبي، وبدأت محاكاة التقدم');
    beginTicker();
    return true;
  }
  function pause() {
    if (state.status !== 'transferring') return false;
    clearTimers();
    setStatus('paused');
    log('تم إيقاف المحاكاة مؤقتًا؛ التقدم محفوظ');
    toast('يمكنك المتابعة من نفس النقطة');
    return true;
  }
  function resume() {
    if (state.status !== 'paused') return false;
    setStatus('transferring');
    log('تمت متابعة المحاكاة من نفس النقطة');
    beginTicker();
    return true;
  }
  function cancel(reason = 'تم إلغاء المحاكاة') {
    if (!isBusy()) return false;
    clearTimers();
    setStatus('cancelled');
    log(reason);
    toast(reason);
    return true;
  }
  function reject() {
    if (state.status !== 'waiting') return false;
    return cancel('تم رفض الطلب التجريبي؛ لم يبدأ التقدم');
  }
  function reset() {
    clearTimers();
    clearProgress();
    ui.input.value = '';
    setStatus('ready');
    log('تمت إعادة ضبط المحاكاة؛ الملف والوجهة محفوظان');
    toast('جاهز لتجربة جديدة');
    return true;
  }
  function openRecipients() {
    if (isBusy()) return;
    renderRecipient();
    if (!ui.recipientDialog.open) ui.recipientDialog.showModal();
  }
  ui.dropzone.addEventListener('click', () => { ui.input.value = ''; ui.input.click(); });
  ui.input.addEventListener('change', event => selectFile(event.target.files[0]));
  ['dragenter', 'dragover'].forEach(name => ui.dropzone.addEventListener(name, event => {
    event.preventDefault();
    if (!isBusy()) ui.dropzone.classList.add('over');
  }));
  ui.dropzone.addEventListener('dragleave', event => {
    if (!ui.dropzone.contains(event.relatedTarget)) ui.dropzone.classList.remove('over');
  });
  ui.dropzone.addEventListener('drop', event => {
    event.preventDefault();
    ui.dropzone.classList.remove('over');
    if (event.dataTransfer.files.length > 1) toast('تدعم هذه التجربة ملفًا واحدًا؛ تم اختيار الأول');
    selectFile(event.dataTransfer.files[0]);
  });
  // Never let a dropped file navigate away from the application.
  window.addEventListener('dragover', event => event.preventDefault());
  window.addEventListener('drop', event => event.preventDefault());
  ui.start.addEventListener('click', start);
  ui.accept.addEventListener('click', accept);
  ui.reject.addEventListener('click', reject);
  ui.cancel.addEventListener('click', () => cancel());
  ui.reset.addEventListener('click', reset);
  $('#addRecipient').addEventListener('click', openRecipients);
  $('#recipientButton').addEventListener('click', openRecipients);
  document.querySelectorAll('[data-recipient]').forEach(button => button.addEventListener('click', () => selectRecipient(button.dataset.recipient)));
  $('#clearActivity').addEventListener('click', () => {
    state.history = [];
    ui.history.replaceChildren();
    $('#historyCount').textContent = '0';
    ui.activity.textContent = 'السجل فارغ. مسح السجل لا يوقف المحاكاة.';
    toast('تم مسح السجل فقط');
  });
  $('#aboutButton').addEventListener('click', () => $('#aboutDialog').showModal());
  document.querySelectorAll('[data-close]').forEach(button => button.addEventListener('click', () => document.getElementById(button.dataset.close).close()));
  document.querySelectorAll('dialog').forEach(dialog => dialog.addEventListener('click', event => {
    const rect = dialog.getBoundingClientRect();
    if (event.target === dialog && (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom)) dialog.close();
  }));
  $('#motionToggle').addEventListener('click', () => {
    state.motionOff = !state.motionOff;
    document.body.classList.toggle('motion-off', state.motionOff);
    $('#motionToggle').setAttribute('aria-pressed', String(state.motionOff));
    $('#motionToggle').setAttribute('aria-label', state.motionOff ? 'تشغيل الحركات الزخرفية' : 'إيقاف الحركات الزخرفية');
    toast(state.motionOff ? 'تم إيقاف الحركات؛ المحاكاة تستمر' : 'تم تشغيل الحركات');
  });
  document.querySelectorAll('.side-nav a').forEach(link => link.addEventListener('click', () => {
    document.querySelectorAll('.side-nav a').forEach(other => {
      other.classList.toggle('active', other === link);
      if (other === link) other.setAttribute('aria-current', 'page');
      else other.removeAttribute('aria-current');
    });
    $('.breadcrumb b').textContent = link.getAttribute('href') === '#activity' ? 'النشاط' : 'إرسال ملف';
  }));
  window.addEventListener('pagehide', clearTimers);
  // Small read-only state snapshot + actions for deterministic regression testing.
  window.AFNOVA = Object.freeze({
    getState: () => ({ status: state.status, progress: state.progress, file: state.file ? { ...state.file } : null, recipientId: state.recipientId, elapsed: state.elapsed, sent: state.sent }),
    start, pause, resume, cancel, reset, selectFile, selectRecipient, accept, reject
  });
  renderFile();
  renderRecipient();
  setStatus('ready');
})();
