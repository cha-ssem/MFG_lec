/**
 * @file prompt-copy.js
 * @description 프롬프트 원클릭 복사, 텍스트 직접 수정(contenteditable) 및 토스트 알림 컴포넌트
 */

/**
 * 토스트 메시지를 화면에 표시합니다.
 * @param {string} message - 표시할 텍스트
 * @param {string} [type='success'] - 토스트 종류 ('success' | 'info')
 */
function showToast(message, type = 'success') {
  let container = document.getElementById('toastContainer');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toastContainer';
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `<span>✓</span> <span>${message}</span>`;
  container.appendChild(toast);

  // 애니메이션 트리거
  requestAnimationFrame(() => {
    toast.classList.add('show');
  });

  // 2.5초 후 자동 제거
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => {
      if (toast.parentNode) {
        toast.parentNode.removeChild(toast);
      }
    }, 300);
  }, 2500);
}

/**
 * 텍스트 요소에서 줄바꿈이 보존된 순수 텍스트를 추출합니다.
 * @param {HTMLElement} element - 텍스트 요소
 * @returns {string}
 */
function extractPromptText(element) {
  if (!element) return '';
  if (element.value !== undefined) {
    return element.value.trim();
  }
  // innerText는 렌더링된 줄바꿈(\n)을 그대로 보존합니다.
  const rawText = element.innerText || element.textContent || '';
  return rawText.trim();
}

/**
 * 텍스트를 클립보드에 복사하고 버튼 상태를 갱신합니다.
 * @param {string} text - 복사할 텍스트
 * @param {HTMLElement} [buttonElement=null] - 복사를 트리거한 버튼
 * @param {boolean} [isEdited=false] - 사용자가 수정한 텍스트인지 여부
 */
async function copyToClipboard(text, buttonElement = null, isEdited = false) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
    } else {
      // Fallback for non-https or older browsers
      const textArea = document.createElement('textarea');
      textArea.value = text;
      textArea.style.position = 'fixed';
      textArea.style.left = '-9999px';
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
    }

    if (isEdited) {
      showToast('수정한 프롬프트가 클립보드에 복사되었습니다! ✨');
    } else {
      showToast('프롬프트가 클립보드에 복사되었습니다!');
    }

    if (buttonElement) {
      const originalHtml = buttonElement.innerHTML;
      buttonElement.innerHTML = '<span>✓</span> 복사완료!';
      buttonElement.classList.add('copied');

      setTimeout(() => {
        buttonElement.innerHTML = originalHtml;
        buttonElement.classList.remove('copied');
      }, 2000);
    }
  } catch (err) {
    console.error('클립보드 복사 실패:', err);
    showToast('복사에 실패했습니다. 직접 복사해주세요.', 'info');
  }
}

/**
 * 문서 내의 모든 .copy-btn 이벤트 리스너를 바인딩합니다.
 */
function initCopyButtons() {
  document.addEventListener('click', (event) => {
    const target = event.target.closest('.copy-btn');
    if (!target) return;

    let textToCopy = '';
    let isModified = false;
    const targetSelector = target.getAttribute('data-target');

    if (targetSelector) {
      const targetEl = document.querySelector(targetSelector);
      if (targetEl) {
        textToCopy = extractPromptText(targetEl);
        const parentCol = targetEl.closest('.compare-col');
        if (parentCol && parentCol.classList.contains('is-modified')) {
          isModified = true;
        }
      }
    } else {
      const panel = target.closest('.prompt-panel-dark, .prompt-panel-light, .prompt-box');
      if (panel) {
        if (panel.classList.contains('is-modified')) {
          isModified = true;
        }
        const textarea = panel.querySelector('.prompt-edit-textarea');
        if (textarea && textarea.value) {
          textToCopy = textarea.value.trim();
        } else {
          const contentEl = panel.querySelector('.prompt-panel-content, .prompt-content');
          if (contentEl) {
            textToCopy = extractPromptText(contentEl);
          }
        }
      }
    }

    if (textToCopy) {
      copyToClipboard(textToCopy, target, isModified);
    }
  });
}

/**
 * 모든 프롬프트 블록 내 텍스트에 편집 가능(contenteditable) 속성 및 수정 감지 이벤트를 설정합니다.
 */
function initEditablePrompts() {
  const promptTexts = document.querySelectorAll('.prompt-panel-content, .compare-col-body');
  promptTexts.forEach((el) => {
    if (!el.hasAttribute('contenteditable')) {
      el.setAttribute('contenteditable', 'true');
    }
    el.setAttribute('spellcheck', 'false');
    if (!el.getAttribute('title')) {
      el.setAttribute('title', '클릭하여 내용을 직접 수정한 후 복사할 수 있습니다.');
    }

    // 텍스트 수정 감지
    if (!el.dataset.hasEditListener) {
      el.dataset.hasEditListener = 'true';
      el.addEventListener('input', () => {
        const panel = el.closest('.prompt-panel-dark, .prompt-panel-light, .compare-col, .prompt-box');
        if (panel) {
          panel.classList.add('is-modified');
          const hint = panel.querySelector('.prompt-edit-hint');
          if (hint) {
            hint.textContent = '✏️ 수정됨';
          }
        }
      });
    }
  });
}

// 스크립트 로드 시 버튼 및 편집기 이벤트 리스너 초기화
document.addEventListener('DOMContentLoaded', () => {
  initCopyButtons();
  initEditablePrompts();

  // 부서별 탭 클릭 등 동적 렌더링 시에도 편집 기능이 유지되도록 감시
  const deptContent = document.getElementById('deptTabContent');
  if (deptContent) {
    const observer = new MutationObserver(() => {
      initEditablePrompts();
    });
    observer.observe(deptContent, { childList: true, subtree: true });
  }
});
