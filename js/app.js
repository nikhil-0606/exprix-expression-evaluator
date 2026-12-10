/**
 * EXPRIX — Main UI Controller & Interactive Visualizer
 */

(function () {
  'use strict';

  const HISTORY_STORAGE_KEY = 'exprix_calc_history_v1';

  const state = {
    analysis: null,
    activePhase: 'all', // 'all' | 'conversion' | 'evaluation'
    currentStepIndex: 0,
    prevStackLen: 0,
    autoPlayTimer: null,
    history: [],
    sandboxStack: ['10', '20']
  };

  // DOM Elements
  const els = {
    floatingLayer: document.getElementById('floating-math-layer'),
    hamburgerBtn: document.getElementById('hamburger-btn'),
    navLinks: document.getElementById('nav-links'),
    navItems: document.querySelectorAll('.nav-link'),

    evalForm: document.getElementById('eval-form'),
    exprInput: document.getElementById('expression-input'),
    clearBtn: document.getElementById('clear-btn'),
    clearAllBtn: document.getElementById('clear-all-btn'),
    evaluateBtn: document.getElementById('evaluate-btn'),
    evalBtnText: document.getElementById('eval-btn-text'),
    exampleChips: document.querySelectorAll('#example-chips .chip'),

    errorBanner: document.getElementById('error-banner'),
    errorTitle: document.getElementById('error-title'),
    errorMessage: document.getElementById('error-message'),

    resInfix: document.getElementById('res-infix'),
    resPostfix: document.getElementById('res-postfix'),
    resPostfixCompact: document.getElementById('res-postfix-compact'),
    resAnswer: document.getElementById('res-answer'),
    resStepsCount: document.getElementById('res-steps-count'),

    phaseTabs: document.querySelectorAll('.phase-tab'),
    prevStepBtn: document.getElementById('prev-step-btn'),
    nextStepBtn: document.getElementById('next-step-btn'),
    playPauseBtn: document.getElementById('play-pause-btn'),
    playBtnText: document.getElementById('play-btn-text'),
    playIcon: document.getElementById('play-icon'),
    resetStepBtn: document.getElementById('reset-step-btn'),
    endStepBtn: document.getElementById('end-step-btn'),

    stackPurposeLabel: document.getElementById('stack-purpose-label'),
    stackStatusBadge: document.getElementById('stack-status-badge'),
    lastOpBadge: document.getElementById('last-op-badge'),
    topPointerVal: document.getElementById('top-pointer-val'),
    stackSizeVal: document.getElementById('stack-size-val'),
    aluBox: document.getElementById('alu-box'),
    aluEquation: document.getElementById('alu-equation'),
    stackItems: document.getElementById('stack-items'),

    stepPhaseBadge: document.getElementById('step-phase-badge'),
    stepCounterLabel: document.getElementById('step-counter-label'),
    stepProgressFill: document.getElementById('step-progress-fill'),
    stepHeadline: document.getElementById('step-headline'),
    stepExplanation: document.getElementById('step-explanation'),
    tapeTitle: document.getElementById('tape-title'),
    tokenTape: document.getElementById('token-tape'),
    bufferLabel: document.getElementById('buffer-label'),
    bufferTokens: document.getElementById('buffer-tokens'),

    traceTabs: document.querySelectorAll('.trace-tab'),
    conversionTableWrap: document.getElementById('conversion-table-wrap'),
    evaluationTableWrap: document.getElementById('evaluation-table-wrap'),
    conversionTbody: document.getElementById('conversion-tbody'),
    evaluationTbody: document.getElementById('evaluation-tbody'),

    historyList: document.getElementById('history-list'),
    clearHistoryBtn: document.getElementById('clear-history-btn'),

    sandboxInput: document.getElementById('sandbox-input'),
    sandboxPushBtn: document.getElementById('sandbox-push-btn'),
    sandboxPopBtn: document.getElementById('sandbox-pop-btn'),
    sandboxPeekBtn: document.getElementById('sandbox-peek-btn'),
    sandboxClearBtn: document.getElementById('sandbox-clear-btn'),
    sandboxMsg: document.getElementById('sandbox-msg'),
    sandboxStackBox: document.getElementById('sandbox-stack-box'),

    copyAlgoBtns: document.querySelectorAll('.copy-algo-btn')
  };

  /* ==================== BACKGROUND FLOATING MATH ==================== */
  function initFloatingMath() {
    const snippets = [
      '(5+3)*2', '5 3 + 2 *', 'PUSH(x)', 'POP()', '10+20/5',
      'TOP == -1', 'LIFO', '(8+2)*(6-3)', 'A*B+C', '15%4',
      'stack[++top]', 'O(n)', '(A+B)*(C-D)', 'TOP--'
    ];

    const count = 18;
    for (let i = 0; i < count; i++) {
      const span = document.createElement('span');
      span.className = 'math-float';
      span.textContent = snippets[i % snippets.length];
      span.style.left = `${(i * 19 + 5) % 94}%`;
      span.style.top = `${(i * 23 + 10) % 92}%`;
      span.style.fontSize = `${0.82 + (i % 4) * 0.16}rem`;
      span.style.animationDuration = `${12 + (i % 7) * 3}s`;
      span.style.animationDelay = `${-(i * 1.4)}s`;
      els.floatingLayer.appendChild(span);
    }
  }

  /* ==================== NAVIGATION ==================== */
  function initNavigation() {
    els.hamburgerBtn.addEventListener('click', () => {
      const isOpen = els.navLinks.classList.toggle('open');
      els.hamburgerBtn.classList.toggle('open', isOpen);
      els.hamburgerBtn.setAttribute('aria-expanded', String(isOpen));
    });

    els.navItems.forEach((link) => {
      link.addEventListener('click', () => {
        els.navLinks.classList.remove('open');
        els.hamburgerBtn.classList.remove('open');
        els.hamburgerBtn.setAttribute('aria-expanded', 'false');
      });
    });

    // Scroll spy for active nav item
    const sections = document.querySelectorAll('main section[id]');
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = entry.target.getAttribute('id');
            els.navItems.forEach((link) => {
              link.classList.toggle('active', link.dataset.section === id);
            });
          }
        });
      },
      { rootMargin: '-35% 0px -55% 0px' }
    );

    sections.forEach((sec) => observer.observe(sec));
  }

  /* ==================== EVALUATION PIPELINE ==================== */
  function getVisibleSteps() {
    if (!state.analysis) return [];
    if (state.activePhase === 'conversion') return state.analysis.conversionSteps;
    if (state.activePhase === 'evaluation') return state.analysis.evaluationSteps;
    return state.analysis.allSteps;
  }

  function handleEvaluate(exprText, options = { saveHistory: true, animateLoad: true }) {
    stopAutoPlay();

    const runCore = () => {
      const result = window.ExprEngine.runExpression(exprText);

      if (!result.ok) {
        showError(result.title, result.message, exprText);
        return;
      }

      hideError();
      state.analysis = result;
      state.currentStepIndex = 0;
      state.prevStackLen = 0;

      // Update summary tiles
      els.resInfix.textContent = result.rawExpression;
      els.resPostfix.textContent = result.postfixSpaced;
      if (result.postfixCompact && result.postfixCompact !== result.postfixSpaced) {
        els.resPostfixCompact.textContent = result.postfixCompact;
        els.resPostfixCompact.classList.remove('hidden');
      } else {
        els.resPostfixCompact.classList.add('hidden');
      }
      els.resAnswer.textContent = result.resultFormatted;
      els.resStepsCount.textContent = `${result.allSteps.length} Steps`;

      renderTraceTables();
      renderCurrentStep();

      if (options.saveHistory) {
        addHistoryItem({
          infix: result.rawExpression,
          postfix: result.postfixSpaced,
          answer: result.resultFormatted,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        });
      }
    };

    if (options.animateLoad) {
      els.evaluateBtn.classList.add('loading');
      els.evaluateBtn.disabled = true;
      els.evalBtnText.textContent = 'Evaluating...';
      setTimeout(() => {
        els.evaluateBtn.classList.remove('loading');
        els.evaluateBtn.disabled = false;
        els.evalBtnText.textContent = 'Evaluate';
        runCore();
      }, 190);
    } else {
      runCore();
    }
  }

  function showError(title, message, rawExpr = '') {
    els.errorTitle.textContent = title;
    els.errorMessage.textContent = message;
    els.errorBanner.classList.remove('hidden');

    state.analysis = null;
    state.currentStepIndex = 0;
    state.prevStackLen = 0;

    els.resInfix.textContent = rawExpr.trim() || '—';
    els.resPostfix.textContent = '—';
    els.resPostfixCompact.classList.add('hidden');
    els.resAnswer.textContent = 'Error';
    els.resStepsCount.textContent = '0 Steps';

    els.conversionTbody.innerHTML = '';
    els.evaluationTbody.innerHTML = '';
    els.tokenTape.innerHTML = '';
    els.bufferTokens.innerHTML = '<span class="muted-placeholder">Halted due to error</span>';
    els.stepHeadline.textContent = title;
    els.stepExplanation.textContent = message;
    els.stepCounterLabel.textContent = 'Step 0 of 0';
    els.stepProgressFill.style.width = '0%';
    els.aluEquation.textContent = 'Execution halted';
    els.aluBox.classList.remove('active-op');

    renderStackVisual([], 'IDLE', 'HALTED');
    els.stackStatusBadge.textContent = 'ERROR';
    els.stackStatusBadge.className = 'status-pill status-error';
    updateStepperButtons();
  }

  function hideError() {
    els.errorBanner.classList.add('hidden');
  }

  function clearWorkspace() {
    stopAutoPlay();
    hideError();
    els.exprInput.value = '';
    els.exprInput.focus();
    state.analysis = null;
    state.currentStepIndex = 0;
    state.prevStackLen = 0;

    els.exampleChips.forEach((c) => c.classList.remove('active'));
    els.resInfix.textContent = '—';
    els.resPostfix.textContent = '—';
    els.resPostfixCompact.classList.add('hidden');
    els.resAnswer.textContent = '—';
    els.resStepsCount.textContent = '0 Steps';

    els.conversionTbody.innerHTML = '';
    els.evaluationTbody.innerHTML = '';
    els.tokenTape.innerHTML = '';
    els.bufferTokens.innerHTML = '<span class="muted-placeholder">Empty</span>';

    els.stepHeadline.textContent = 'Enter an expression to begin';
    els.stepExplanation.textContent = 'Type any arithmetic expression above or select an example chip to inspect the stack trace.';
    els.stepCounterLabel.textContent = 'Step 0 of 0';
    els.stepProgressFill.style.width = '0%';
    els.aluEquation.textContent = 'Waiting for expression...';
    els.aluBox.classList.remove('active-op');

    renderStackVisual([], 'IDLE', 'READY');
    updateStepperButtons();
  }

  /* ==================== STEP RENDERING ==================== */
  function renderCurrentStep() {
    const steps = getVisibleSteps();
    if (!steps.length) {
      updateStepperButtons();
      return;
    }

    if (state.currentStepIndex >= steps.length) {
      state.currentStepIndex = steps.length - 1;
    }
    if (state.currentStepIndex < 0) {
      state.currentStepIndex = 0;
    }

    const step = steps[state.currentStepIndex];
    const total = steps.length;
    const stepNum = state.currentStepIndex + 1;

    // Phase labels
    const isEvalPhase = step.phase === 'evaluation';
    els.stepPhaseBadge.textContent = isEvalPhase
      ? 'PHASE 2 • POSTFIX EVALUATION'
      : 'PHASE 1 • INFIX → POSTFIX';
    els.stepPhaseBadge.classList.toggle('phase-eval', isEvalPhase);
    els.stackPurposeLabel.textContent = isEvalPhase
      ? 'Operand Stack (Postfix Evaluation)'
      : 'Operator Stack (Infix → Postfix)';

    // Progress & text
    els.stepCounterLabel.textContent = `Step ${stepNum} of ${total}`;
    els.stepProgressFill.style.width = `${(stepNum / total) * 100}%`;
    els.stepHeadline.textContent = step.headline;
    els.stepExplanation.textContent = step.explanation;

    // ALU box
    els.aluEquation.textContent = step.aluText;
    els.aluBox.classList.toggle('active-op', Boolean(step.aluActive));

    // Render Stack Visual
    renderStackVisual(step.stack, step.opType, step.opBadge);

    // Render Token Tape
    renderTokenTape(step);

    // Render Output Buffer / Postfix Preview
    renderBufferRow(step);

    // Sync active row in tables and auto-switch table view when stepping through 'all'
    syncActiveTableRow(step);

    updateStepperButtons();
  }

  function renderStackVisual(stackArr, opType, opBadge) {
    const size = stackArr.length;
    const topIdx = size - 1;

    els.lastOpBadge.textContent = opBadge;
    els.topPointerVal.textContent = String(topIdx);
    els.stackSizeVal.textContent = String(size);

    // Status pill
    els.stackStatusBadge.className = 'status-pill';
    if (opType === 'PUSH') {
      els.stackStatusBadge.textContent = 'PUSH';
      els.stackStatusBadge.classList.add('status-push');
    } else if (opType === 'POP') {
      els.stackStatusBadge.textContent = 'POP';
      els.stackStatusBadge.classList.add('status-pop');
    } else if (opType === 'DONE') {
      els.stackStatusBadge.textContent = 'COMPLETE';
      els.stackStatusBadge.classList.add('status-done');
    } else {
      els.stackStatusBadge.textContent = size === 0 ? 'EMPTY' : 'ACTIVE';
      els.stackStatusBadge.classList.add('status-idle');
    }

    els.stackItems.innerHTML = '';

    if (size === 0) {
      const empty = document.createElement('div');
      empty.className = 'stack-empty-state';
      empty.innerHTML = `
        <span>Stack is Empty (TOP = -1)</span>
        <small>Next PUSH will insert at index [0]</small>
      `;
      els.stackItems.appendChild(empty);
      state.prevStackLen = 0;
      return;
    }

    const grew = size > state.prevStackLen;

    stackArr.forEach((val, index) => {
      const node = document.createElement('div');
      const isTop = index === topIdx;
      node.className = 'stack-node';
      if (isTop) {
        node.classList.add('is-top');
        if (opType === 'PUSH' && grew) {
          node.classList.add('anim-push');
        } else if (opType === 'POP') {
          node.classList.add('anim-pop-flash');
        }
      }

      node.innerHTML = `
        <div class="node-left">
          <span class="node-index">[${index}]</span>
          <span class="node-value">${escapeHtml(String(val))}</span>
        </div>
        ${isTop ? '<span class="top-pointer-tag">← TOP</span>' : ''}
      `;
      els.stackItems.appendChild(node);
    });

    state.prevStackLen = size;
  }

  function renderTokenTape(step) {
    if (!state.analysis) return;
    const isEval = step.phase === 'evaluation';
    const tokens = isEval
      ? state.analysis.postfixTokens
      : state.analysis.infixTokens;

    els.tapeTitle.textContent = isEval
      ? 'Postfix Token Stream (Left → Right)'
      : 'Infix Token Stream (Left → Right)';

    els.tokenTape.innerHTML = '';
    tokens.forEach((tok, idx) => {
      const chip = document.createElement('span');
      chip.className = 'token-chip';
      if (step.tokenIndex >= 0) {
        if (idx < step.tokenIndex) chip.classList.add('done');
        else if (idx === step.tokenIndex) chip.classList.add('current');
      }
      chip.textContent = tok;
      els.tokenTape.appendChild(chip);
    });
  }

  function renderBufferRow(step) {
    if (step.phase === 'conversion') {
      els.bufferLabel.textContent = 'Postfix Output Buffer:';
      if (step.output.length === 0) {
        els.bufferTokens.innerHTML = '<span class="muted-placeholder">Empty</span>';
      } else {
        els.bufferTokens.innerHTML = step.output
          .map((t) => `<span class="buf-pill">${escapeHtml(t)}</span>`)
          .join('');
      }
    } else {
      els.bufferLabel.textContent = 'Evaluated Postfix Expression:';
      els.bufferTokens.innerHTML = step.output
        .map((t) => `<span class="buf-pill">${escapeHtml(t)}</span>`)
        .join('');
    }
  }

  /* ==================== TRACE TABLES ==================== */
  function renderTraceTables() {
    if (!state.analysis) return;

    // Conversion Table
    els.conversionTbody.innerHTML = '';
    state.analysis.conversionTable.forEach((row) => {
      const tr = document.createElement('tr');
      tr.dataset.traceIndex = String(row.traceStepIndex);
      tr.innerHTML = `
        <td>${row.stepNo}</td>
        <td><code>${escapeHtml(row.token)}</code></td>
        <td>${escapeHtml(row.action)}</td>
        <td><code>${escapeHtml(row.stackStr)}</code></td>
        <td><code>${escapeHtml(row.outputStr || '—')}</code></td>
      `;
      tr.addEventListener('click', () => jumpToGlobalStep(row.traceStepIndex));
      els.conversionTbody.appendChild(tr);
    });

    // Evaluation Table
    els.evaluationTbody.innerHTML = '';
    state.analysis.evaluationTable.forEach((row) => {
      const tr = document.createElement('tr');
      tr.dataset.traceIndex = String(row.traceStepIndex);
      tr.innerHTML = `
        <td>${row.stepNo}</td>
        <td><code>${escapeHtml(row.token)}</code></td>
        <td>${escapeHtml(row.action)}</td>
        <td><code>${escapeHtml(row.stackStr)}</code></td>
        <td><code>${escapeHtml(row.operationStr)}</code></td>
      `;
      tr.addEventListener('click', () => jumpToGlobalStep(row.traceStepIndex));
      els.evaluationTbody.appendChild(tr);
    });
  }

  function jumpToGlobalStep(globalIndex) {
    if (!state.analysis) return;
    stopAutoPlay();

    // Switch to 'all' if user clicked a table row from another phase
    const targetStep = state.analysis.allSteps[globalIndex];
    if (!targetStep) return;

    if (state.activePhase === 'all') {
      state.currentStepIndex = globalIndex;
    } else if (state.activePhase === targetStep.phase) {
      const offset =
        targetStep.phase === 'evaluation'
          ? state.analysis.conversionSteps.length
          : 0;
      state.currentStepIndex = globalIndex - offset;
    } else {
      setActivePhase('all', globalIndex);
      return;
    }

    renderCurrentStep();
  }

  function syncActiveTableRow(step) {
    if (!state.analysis) return;
    const globalIdx = state.analysis.allSteps.indexOf(step);

    // Switch visible table tab automatically to match current step phase
    if (step.phase === 'evaluation') {
      setActiveTableTab('evaluation');
    } else {
      setActiveTableTab('conversion');
    }

    document.querySelectorAll('.trace-table tbody tr').forEach((tr) => {
      const match = Number(tr.dataset.traceIndex) === globalIdx;
      tr.classList.toggle('active-row', match);
      if (match) {
        tr.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
    });
  }

  function setActiveTableTab(tableKey) {
    els.traceTabs.forEach((tab) => {
      tab.classList.toggle('active', tab.dataset.table === tableKey);
    });
    els.conversionTableWrap.classList.toggle('hidden', tableKey !== 'conversion');
    els.evaluationTableWrap.classList.toggle('hidden', tableKey !== 'evaluation');
  }

  /* ==================== STEPPER & AUTOPLAY CONTROLS ==================== */
  function setActivePhase(phase, customIndex = 0) {
    stopAutoPlay();
    state.activePhase = phase;
    state.currentStepIndex = customIndex;
    state.prevStackLen = 0;

    els.phaseTabs.forEach((tab) => {
      const isMatch = tab.dataset.phase === phase;
      tab.classList.toggle('active', isMatch);
      tab.setAttribute('aria-selected', String(isMatch));
    });

    if (phase === 'evaluation') {
      setActiveTableTab('evaluation');
    } else if (phase === 'conversion') {
      setActiveTableTab('conversion');
    }

    renderCurrentStep();
  }

  function updateStepperButtons() {
    const steps = getVisibleSteps();
    const hasSteps = steps.length > 0;
    els.prevStepBtn.disabled = !hasSteps || state.currentStepIndex <= 0;
    els.nextStepBtn.disabled = !hasSteps || state.currentStepIndex >= steps.length - 1;
    els.playPauseBtn.disabled = !hasSteps;
    els.resetStepBtn.disabled = !hasSteps || state.currentStepIndex === 0;
    els.endStepBtn.disabled = !hasSteps || state.currentStepIndex >= steps.length - 1;
  }

  function toggleAutoPlay() {
    const steps = getVisibleSteps();
    if (!steps.length) return;

    if (state.autoPlayTimer) {
      stopAutoPlay();
      return;
    }

    if (state.currentStepIndex >= steps.length - 1) {
      state.currentStepIndex = 0;
      renderCurrentStep();
    }

    els.playBtnText.textContent = 'Pause';
    els.playIcon.innerHTML = '<rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/>';

    state.autoPlayTimer = setInterval(() => {
      const list = getVisibleSteps();
      if (state.currentStepIndex < list.length - 1) {
        state.currentStepIndex++;
        renderCurrentStep();
      } else {
        stopAutoPlay();
      }
    }, 950);
  }

  function stopAutoPlay() {
    if (state.autoPlayTimer) {
      clearInterval(state.autoPlayTimer);
      state.autoPlayTimer = null;
    }
    els.playBtnText.textContent = 'Auto Play';
    els.playIcon.innerHTML = '<polygon points="5 3 19 12 5 21 5 3"/>';
  }

  /* ==================== CALCULATION HISTORY ==================== */
  function loadHistory() {
    try {
      const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
      if (raw) {
        state.history = JSON.parse(raw);
      }
    } catch {
      state.history = [];
    }
    renderHistory();
  }

  function saveHistory() {
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(state.history));
    } catch {
      // Ignore storage quota issues gracefully
    }
  }

  function addHistoryItem(item) {
    // Avoid duplicating identical top entry
    if (state.history.length > 0 && state.history[0].infix === item.infix) {
      state.history[0] = item;
    } else {
      state.history.unshift(item);
      if (state.history.length > 12) {
        state.history.pop();
      }
    }
    saveHistory();
    renderHistory();
  }

  function renderHistory() {
    els.historyList.innerHTML = '';
    if (state.history.length === 0) {
      els.historyList.innerHTML = '<p class="history-empty">No calculations yet. Evaluate an expression above to record it here.</p>';
      return;
    }

    state.history.forEach((entry) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'history-item';
      btn.innerHTML = `
        <div class="history-top">
          <span class="history-infix">${escapeHtml(entry.infix)}</span>
          <span class="history-ans">= ${escapeHtml(entry.answer)}</span>
        </div>
        <div class="history-bottom">
          <span>Postfix: ${escapeHtml(entry.postfix)}</span>
          <span>${escapeHtml(entry.timestamp)}</span>
        </div>
      `;
      btn.addEventListener('click', () => {
        els.exprInput.value = entry.infix;
        updateActiveExampleChip(entry.infix);
        handleEvaluate(entry.infix, { saveHistory: false, animateLoad: true });
      });
      els.historyList.appendChild(btn);
    });
  }

  /* ==================== LEARN SANDBOX ==================== */
  function initLearnSandbox() {
    const MAX_CAP = 6;

    function renderSandbox() {
      els.sandboxStackBox.innerHTML = '';
      if (state.sandboxStack.length === 0) {
        els.sandboxStackBox.innerHTML = '<div class="stack-empty-state"><span>Empty (TOP = -1)</span></div>';
        return;
      }
      state.sandboxStack.forEach((val, idx) => {
        const isTop = idx === state.sandboxStack.length - 1;
        const div = document.createElement('div');
        div.className = `sb-node ${isTop ? 'sb-top' : ''}`;
        div.innerHTML = `<span>[${idx}] ${escapeHtml(val)}</span><span>${isTop ? '← TOP' : ''}</span>`;
        els.sandboxStackBox.appendChild(div);
      });
    }

    els.sandboxPushBtn.addEventListener('click', () => {
      if (state.sandboxStack.length >= MAX_CAP) {
        els.sandboxMsg.textContent = `Stack Overflow! Maximum demo capacity (${MAX_CAP}) reached.`;
        return;
      }
      const raw = els.sandboxInput.value.trim();
      const val = raw || String(Math.floor(Math.random() * 90) + 10);
      state.sandboxStack.push(val);
      els.sandboxInput.value = '';
      els.sandboxMsg.textContent = `PUSH("${val}") successful. TOP = ${state.sandboxStack.length - 1}.`;
      renderSandbox();
    });

    els.sandboxPopBtn.addEventListener('click', () => {
      if (state.sandboxStack.length === 0) {
        els.sandboxMsg.textContent = 'Stack Underflow! Cannot POP from an empty stack (TOP = -1).';
        return;
      }
      const popped = state.sandboxStack.pop();
      els.sandboxMsg.textContent = `POP() returned "${popped}". TOP = ${state.sandboxStack.length - 1}.`;
      renderSandbox();
    });

    els.sandboxPeekBtn.addEventListener('click', () => {
      if (state.sandboxStack.length === 0) {
        els.sandboxMsg.textContent = 'Stack is empty. PEEK returned null.';
        return;
      }
      const topVal = state.sandboxStack[state.sandboxStack.length - 1];
      els.sandboxMsg.textContent = `PEEK() → Top element is "${topVal}" at index ${state.sandboxStack.length - 1}.`;
    });

    els.sandboxClearBtn.addEventListener('click', () => {
      state.sandboxStack = ['10', '20'];
      els.sandboxMsg.textContent = 'Status: Stack reset to [10, 20]. TOP = 1.';
      renderSandbox();
    });

    renderSandbox();
  }

  /* ==================== COPY PSEUDOCODE ==================== */
  function initCopyButtons() {
    els.copyAlgoBtns.forEach((btn) => {
      btn.addEventListener('click', async () => {
        const targetEl = document.getElementById(btn.dataset.target);
        if (!targetEl) return;
        try {
          await navigator.clipboard.writeText(targetEl.textContent);
          const old = btn.textContent;
          btn.textContent = 'Copied!';
          setTimeout(() => {
            btn.textContent = old;
          }, 1500);
        } catch {
          btn.textContent = 'Select & Copy';
        }
      });
    });
  }

  /* ==================== EVENT BINDINGS ==================== */
  function updateActiveExampleChip(expr) {
    els.exampleChips.forEach((chip) => {
      chip.classList.toggle('active', chip.dataset.expr === expr);
    });
  }

  function escapeHtml(str) {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function bindEvents() {
    els.evalForm.addEventListener('submit', (e) => {
      e.preventDefault();
      updateActiveExampleChip(els.exprInput.value.trim());
      handleEvaluate(els.exprInput.value, { saveHistory: true, animateLoad: true });
    });

    els.clearBtn.addEventListener('click', () => {
      els.exprInput.value = '';
      els.exprInput.focus();
      hideError();
    });

    els.clearAllBtn.addEventListener('click', clearWorkspace);

    els.exampleChips.forEach((chip) => {
      chip.addEventListener('click', () => {
        const expr = chip.dataset.expr;
        els.exprInput.value = expr;
        updateActiveExampleChip(expr);
        handleEvaluate(expr, { saveHistory: true, animateLoad: true });
      });
    });

    els.phaseTabs.forEach((tab) => {
      tab.addEventListener('click', () => setActivePhase(tab.dataset.phase, 0));
    });

    els.traceTabs.forEach((tab) => {
      tab.addEventListener('click', () => setActiveTableTab(tab.dataset.table));
    });

    els.prevStepBtn.addEventListener('click', () => {
      stopAutoPlay();
      if (state.currentStepIndex > 0) {
        state.currentStepIndex--;
        renderCurrentStep();
      }
    });

    els.nextStepBtn.addEventListener('click', () => {
      stopAutoPlay();
      const steps = getVisibleSteps();
      if (state.currentStepIndex < steps.length - 1) {
        state.currentStepIndex++;
        renderCurrentStep();
      }
    });

    els.playPauseBtn.addEventListener('click', toggleAutoPlay);

    els.resetStepBtn.addEventListener('click', () => {
      stopAutoPlay();
      state.currentStepIndex = 0;
      state.prevStackLen = 0;
      renderCurrentStep();
    });

    els.endStepBtn.addEventListener('click', () => {
      stopAutoPlay();
      const steps = getVisibleSteps();
      if (steps.length > 0) {
        state.currentStepIndex = steps.length - 1;
        renderCurrentStep();
      }
    });

    els.clearHistoryBtn.addEventListener('click', () => {
      state.history = [];
      saveHistory();
      renderHistory();
    });
  }

  /* ==================== BOOTSTRAP ==================== */
  function init() {
    initFloatingMath();
    initNavigation();
    initLearnSandbox();
    initCopyButtons();
    loadHistory();
    bindEvents();

    // Load default demo expression (5+3)*2 cleanly without delay
    handleEvaluate('(5+3)*2', { saveHistory: true, animateLoad: false });
  }

  document.addEventListener('DOMContentLoaded', init);
})();
