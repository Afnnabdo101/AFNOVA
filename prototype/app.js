const state = {
  fileName: 'محاضرة التصميم.pdf',
  fileSize: 248,
  progress: 0,
  status: 'ready',
  timer: null,
  elapsed: 0,
  muted: false,
};

const $ = (selector) => document.querySelector(selector);
const els = {
  fileInput: $('#fileInput'),
  dropzone: $('#dropzone'),
  chooseFile: $('#chooseFile'),
  dropTitle: $('#dropTitle'),
  dropSubtitle: $('#dropSubtitle'),
  fileName: $('#fileName'),
  fileMeta: $('#fileMeta'),
  clearFile: $('#clearFile'),
  startTransfer: $('#startTransfer'),
  progressRing: $('#progressRing'),
  progressValue: $('#progressValue'),
  progressState: $('#progressState'),
  transferState: $('#transferState'),
  stateChip: $('#stateChip'),
  stateDot: $('#stateDot'),
  speedValue: $('#speedValue'),
  movedValue: $('#movedValue'),
  leftValue: $('#leftValue'),
  timeValue: $('#timeValue'),
  laneStatus: $('#laneStatus'),
  lanePercent: $('#lanePercent'),
  receiverSignal: $('#receiverSignal'),
  connectionCaption: $('#connectionCaption'),
  sessionLabel: $('#sessionLabel'),
  activityList: $('#activityList'),
  toast: $('#toast'),
  toastMessage: $('#toastMessage'),
};

function showToast(message) {
  els.toastMessage.textContent = message;
  els.toast.classList.add('show');
  window.clearTimeout(showToast.timeout);
  showToast.timeout = window.setTimeout(() => els.toast.classList.remove('show'), 2600);
}

function addActivity(title, detail, icon = '↗', color = 'cyan') {
  const item = document.createElement('div');
  item.className = 'activity-item';
  item.innerHTML = `<span class="activity-icon ${color}">${icon}</span><div><strong>${title}</strong><small>${detail}</small></div><span class="activity-time">الآن</span>`;
  els.activityList.prepend(item);
}

function formatTime(seconds) {
  const mins = String(Math.floor(seconds / 60)).padStart(2, '0');
  const secs = String(seconds % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

function setProgress(value) {
  state.progress = Math.max(0, Math.min(100, value));
  const circumference = 396;
  els.progressRing.style.strokeDashoffset = circumference - (circumference * state.progress) / 100;
  els.progressValue.innerHTML = `${Math.round(state.progress)}<span>%</span>`;
  els.lanePercent.textContent = `${Math.round(state.progress)}%`;
  els.movedValue.textContent = `${Math.round((state.fileSize * state.progress) / 100)} MB`;
  els.leftValue.textContent = `${Math.max(0, Math.round(state.fileSize - (state.fileSize * state.progress) / 100))} MB`;
}

function setStatus(status) {
  state.status = status;
  const statuses = {
    ready: { state: 'في انتظار البدء', chip: 'جاهز', progress: 'لم يبدأ', lane: 'جاهز للإرسال', session: 'الجلسة جاهزة', signal: '○ في الانتظار', caption: 'P2P / تلقائي', color: 'neutral' },
    connecting: { state: 'جارٍ الاتصال...', chip: 'اتصال', progress: 'جارٍ الاتصال', lane: 'يتم إنشاء المسار', session: 'جارٍ الاتصال', signal: '◌ يتصل الآن', caption: 'STUN / فحص المسار', color: 'active' },
    waiting: { state: 'بانتظار موافقة أحمد', chip: 'انتظار', progress: 'بانتظار القبول', lane: 'بانتظار الموافقة', session: 'بانتظار القبول', signal: '◌ بانتظار القبول', caption: 'مشفر / آمن', color: 'waiting' },
    transferring: { state: 'يتم نقل الملف الآن', chip: 'ينقل الآن', progress: 'قيد النقل', lane: 'البيانات تتحرك', session: 'النقل نشط', signal: '● يستقبل الآن', caption: 'P2P / مباشر', color: 'active' },
    completed: { state: 'اكتمل النقل بنجاح', chip: 'مكتمل', progress: 'تم الإرسال', lane: 'اكتمل النقل', session: 'النقل مكتمل', signal: '● تم الاستلام', caption: 'تم التحقق', color: 'success' },
    cancelled: { state: 'تم إلغاء النقل', chip: 'ملغى', progress: 'تم الإلغاء', lane: 'توقف النقل', session: 'النقل متوقف', signal: '○ في الانتظار', caption: 'المسار مغلق', color: 'error' },
  };
  const current = statuses[status];
  els.transferState.textContent = current.state;
  els.stateChip.textContent = current.chip;
  els.progressState.textContent = current.progress;
  els.laneStatus.textContent = current.lane;
  els.sessionLabel.textContent = current.session;
  els.receiverSignal.textContent = current.signal;
  els.connectionCaption.textContent = current.caption;
  els.stateDot.className = `state-dot ${current.color === 'success' ? 'success' : current.color === 'error' ? 'error' : current.color === 'active' ? 'active' : ''}`;
  els.stateChip.className = `state-chip ${current.color === 'success' ? 'done' : current.color === 'active' ? 'live' : ''}`;
  els.receiverSignal.className = `device-signal ${current.color === 'waiting' || current.color === 'neutral' ? 'waiting' : ''}`;
  els.progressRing.style.stroke = current.color === 'success' ? 'var(--mint)' : current.color === 'error' ? 'var(--red)' : 'var(--cyan)';
}

function stopTimer() {
  window.clearInterval(state.timer);
  state.timer = null;
}

function beginTransfer() {
  if (state.status === 'transferring') {
    stopTimer();
    setStatus('waiting');
    els.startTransfer.innerHTML = '<span class="button-pulse"></span>متابعة النقل';
    showToast('تم إيقاف النقل مؤقتًا');
    addActivity('تم إيقاف النقل مؤقتًا', 'يمكن المتابعة من نفس المكان', 'Ⅱ', 'purple');
    return;
  }

  if (state.status === 'waiting') {
    setStatus('transferring');
    els.startTransfer.innerHTML = '<span class="button-pulse"></span>إيقاف مؤقت';
    addActivity('وافق أحمد على النقل', 'بدأت البيانات بالتحرك مباشرة', '✓', 'cyan');
    startProgressTimer();
    return;
  }

  if (state.status === 'completed' || state.status === 'cancelled') {
    setProgress(0);
    state.elapsed = 0;
  }

  setStatus('connecting');
  els.startTransfer.disabled = true;
  els.startTransfer.innerHTML = 'جارٍ الاتصال...';
  addActivity('جارٍ إنشاء اتصال آمن', 'فحص أفضل مسار بين الجهازين', '⌁', 'purple');
  window.setTimeout(() => {
    if (state.status !== 'connecting') return;
    setStatus('waiting');
    els.startTransfer.disabled = false;
    els.startTransfer.innerHTML = '<span class="button-pulse"></span>قبول وبدء النقل';
    showToast('وصل طلب النقل إلى جهاز أحمد');
    addActivity('طلب النقل في انتظار القبول', `${state.fileName} · ${state.fileSize} MB`, '↓', 'purple');
  }, 1450);
}

function startProgressTimer() {
  stopTimer();
  state.timer = window.setInterval(() => {
    state.progress += Math.random() * 3.8 + .8;
    state.elapsed += 1;
    const speed = 8 + Math.round(Math.random() * 7);
    els.speedValue.textContent = `${speed}.${Math.round(Math.random() * 9)} MB/s`;
    els.timeValue.textContent = formatTime(state.elapsed);
    setProgress(state.progress);
    if (state.progress >= 100) {
      setProgress(100);
      stopTimer();
      setStatus('completed');
      els.startTransfer.disabled = false;
      els.startTransfer.innerHTML = '<span class="button-pulse"></span>إرسال مرة أخرى';
      els.speedValue.textContent = 'اكتمل';
      els.leftValue.textContent = '0 MB';
      showToast('اكتمل نقل الملف بنجاح');
      addActivity('اكتمل نقل الملف', `${state.fileName} · تم التحقق`, '✓', 'cyan');
    }
  }, 230);
}

function updateFile(file) {
  if (!file) return;
  state.fileName = file.name;
  state.fileSize = Math.max(1, Math.round(file.size / (1024 * 1024)) || 1);
  els.fileName.textContent = state.fileName;
  els.fileMeta.textContent = `${state.fileSize} MB · جاهز للإرسال`;
  els.dropTitle.textContent = 'تم اختيار الملف';
  els.dropSubtitle.textContent = 'يمكنك تغييره في أي وقت';
  setProgress(0);
  setStatus('ready');
  showToast('تم تجهيز الملف للإرسال');
}

els.chooseFile.addEventListener('click', (event) => { event.stopPropagation(); els.fileInput.click(); });
els.dropzone.addEventListener('click', () => els.fileInput.click());
els.dropzone.addEventListener('keydown', (event) => { if (event.key === 'Enter' || event.key === ' ') els.fileInput.click(); });
els.fileInput.addEventListener('change', (event) => updateFile(event.target.files[0]));
['dragenter', 'dragover'].forEach((eventName) => els.dropzone.addEventListener(eventName, (event) => { event.preventDefault(); els.dropzone.classList.add('drag-over'); }));
['dragleave', 'drop'].forEach((eventName) => els.dropzone.addEventListener(eventName, (event) => { event.preventDefault(); els.dropzone.classList.remove('drag-over'); }));
els.dropzone.addEventListener('drop', (event) => updateFile(event.dataTransfer.files[0]));
els.startTransfer.addEventListener('click', beginTransfer);
els.clearFile.addEventListener('click', () => { state.fileName = 'محاضرة التصميم.pdf'; state.fileSize = 248; els.fileName.textContent = state.fileName; els.fileMeta.textContent = '248 MB · جاهز للإرسال'; els.dropTitle.textContent = 'اسحب الملف هنا'; els.dropSubtitle.textContent = 'أو اختر من جهازك · يدعم الملفات والمجلدات'; setProgress(0); setStatus('ready'); showToast('تمت إعادة الملف التجريبي'); });
$('#addRecipient').addEventListener('click', () => { showToast('سيظهر اختيار المستلمين المتعددين في المرحلة القادمة'); addActivity('ميزة الإرسال الجماعي', 'ستضاف في المرحلة الثانية', '+', 'purple'); });
$('#clearLog').addEventListener('click', () => { els.activityList.innerHTML = '<div class="activity-item"><span class="activity-icon cyan">⌁</span><div><strong>تم تنظيف السجل</strong><small>جاهز لنشاط جديد</small></div><span class="activity-time">الآن</span></div>'; showToast('تم تنظيف سجل النشاط'); });
$('#closeTip').addEventListener('click', (event) => { event.currentTarget.closest('.mini-tip').remove(); });
$('#soundToggle').addEventListener('click', (event) => { state.muted = !state.muted; event.currentTarget.setAttribute('aria-pressed', String(!state.muted)); event.currentTarget.textContent = state.muted ? '×' : '◖'; showToast(state.muted ? 'تم كتم أصوات الواجهة' : 'تم تفعيل أصوات الواجهة'); });

document.querySelectorAll('.nav-links a').forEach((link) => link.addEventListener('click', () => { document.querySelectorAll('.nav-links a').forEach((item) => item.classList.remove('active')); link.classList.add('active'); }));

setProgress(0);
setStatus('ready');
