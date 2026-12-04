// LITTLE DAY 첫 방문 캐릭터(남/여) 선택 화면 UI
export function showCharacterSelect() {
  return new Promise((resolve) => {
    const prevStyle = document.getElementById('little-day-char-select-style');
    if (prevStyle) prevStyle.remove();

    const style = document.createElement('style');
    style.id = 'little-day-char-select-style';
    style.textContent = `
      .char-select-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(54, 38, 48, 0.42);
        backdrop-filter: blur(6px);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 16px;
        box-sizing: border-box;
        overflow-y: auto;
        z-index: 700;
        font-family: "Pretendard", "Segoe UI", sans-serif;
      }

      .char-select-card {
        width: 500px;
        max-width: 100%;
        background: rgba(255, 253, 250, 0.97);
        border-radius: 28px;
        border: 2.5px solid #ffd6e2;
        box-shadow: 0 20px 50px rgba(150, 95, 125, 0.32);
        padding: 28px 24px 24px;
        text-align: center;
        box-sizing: border-box;
        color: #5a3848;
      }

      .char-select-badge {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 4px 14px;
        background: #ffe6ef;
        color: #b04e70;
        border-radius: 999px;
        font-size: 12px;
        font-weight: 800;
        margin-bottom: 12px;
        letter-spacing: 0.04em;
      }

      .char-select-title {
        font-size: 22px;
        font-weight: 900;
        color: #5a3848;
        margin: 0 0 8px;
        line-height: 1.3;
      }

      .char-select-desc {
        font-size: 13.5px;
        color: #8a6878;
        line-height: 1.5;
        margin: 0 0 20px;
        word-break: keep-all;
      }

      .char-select-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 12px;
        margin-bottom: 20px;
      }

      .char-option-btn {
        position: relative;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 8px;
        padding: 18px 12px 16px;
        background: #fff8fb;
        border: 2px solid #ffe1ec;
        border-radius: 20px;
        cursor: pointer;
        font-family: inherit;
        color: #5a3848;
        transition: transform 0.15s ease, border-color 0.15s ease, box-shadow 0.15s ease, background 0.15s ease;
        box-sizing: border-box;
      }

      .char-option-btn:hover {
        transform: translateY(-2px);
        border-color: #ffb8cc;
        box-shadow: 0 8px 20px rgba(210, 140, 170, 0.22);
      }

      .char-option-btn.selected {
        background: #fff0f6;
        border-color: #ff7fa3;
        box-shadow: 0 8px 22px rgba(240, 115, 150, 0.28);
      }

      .char-option-btn[data-char="male"] {
        background: #f6faff;
        border-color: #d9ebff;
      }

      .char-option-btn[data-char="male"]:hover {
        border-color: #a8d0ff;
        box-shadow: 0 8px 20px rgba(125, 165, 220, 0.22);
      }

      .char-option-btn[data-char="male"].selected {
        background: #edf6ff;
        border-color: #6ea8f5;
        box-shadow: 0 8px 22px rgba(110, 168, 245, 0.28);
      }

      .char-option-check {
        position: absolute;
        top: 10px;
        right: 10px;
        width: 22px;
        height: 22px;
        border-radius: 999px;
        background: #ff7fa3;
        color: #ffffff;
        font-size: 12px;
        font-weight: 900;
        display: none;
        align-items: center;
        justify-content: center;
      }

      .char-option-btn[data-char="male"] .char-option-check {
        background: #6ea8f5;
      }

      .char-option-btn.selected .char-option-check {
        display: flex;
      }

      .char-option-avatar {
        width: 68px;
        height: 68px;
        border-radius: 999px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 34px;
        background: #ffe4ee;
        box-shadow: inset 0 -3px 0 rgba(190, 120, 150, 0.18);
      }

      .char-option-btn[data-char="male"] .char-option-avatar {
        background: #deeeff;
        box-shadow: inset 0 -3px 0 rgba(110, 150, 200, 0.18);
      }

      .char-option-name {
        font-size: 16px;
        font-weight: 900;
        color: #5a3848;
      }

      .char-option-sub {
        font-size: 12px;
        color: #8a6878;
        line-height: 1.4;
        word-break: keep-all;
      }

      .char-select-confirm {
        width: 100%;
        height: 48px;
        border: none;
        border-radius: 999px;
        background: linear-gradient(135deg, #ff98b2, #ff7297);
        color: #ffffff;
        font-family: inherit;
        font-size: 16px;
        font-weight: 800;
        cursor: pointer;
        box-shadow: 0 6px 18px rgba(240, 100, 135, 0.35);
        transition: transform 0.15s ease, box-shadow 0.15s ease;
      }

      .char-select-confirm:hover {
        transform: translateY(-2px);
        box-shadow: 0 8px 24px rgba(240, 100, 135, 0.45);
      }

      .char-select-confirm:active {
        transform: scale(0.98);
      }

      @media (max-width: 440px) {
        .char-select-backdrop {
          padding: 12px;
        }
        .char-select-card {
          padding: 22px 16px 18px;
          border-radius: 22px;
        }
        .char-select-title {
          font-size: 19px;
        }
        .char-select-desc {
          font-size: 12.5px;
          margin-bottom: 16px;
        }
        .char-select-grid {
          gap: 10px;
          margin-bottom: 16px;
        }
        .char-option-btn {
          padding: 14px 8px 12px;
          border-radius: 16px;
        }
        .char-option-avatar {
          width: 56px;
          height: 56px;
          font-size: 28px;
        }
        .char-option-name {
          font-size: 15px;
        }
        .char-option-sub {
          font-size: 11px;
        }
      }
    `;
    document.head.appendChild(style);

    let selected = 'female';

    const backdrop = document.createElement('div');
    backdrop.className = 'char-select-backdrop';
    backdrop.innerHTML = `
      <div class="char-select-card" role="dialog" aria-modal="true" aria-labelledby="char-select-title">
        <div class="char-select-badge">✨ LITTLE DAY</div>
        <h2 class="char-select-title" id="char-select-title">함께할 캐릭터를 선택해 주세요</h2>
        <p class="char-select-desc">선택한 캐릭터로 달맞이 마을에서의 하루를 시작합니다.</p>

        <div class="char-select-grid">
          <button type="button" class="char-option-btn selected" data-char="female" aria-pressed="true">
            <span class="char-option-check">✓</span>
            <span class="char-option-avatar" aria-hidden="true">👧</span>
            <span class="char-option-name">여자 캐릭터</span>
            <span class="char-option-sub">민트 가디건 · 큰 분홍 리본</span>
          </button>

          <button type="button" class="char-option-btn" data-char="male" aria-pressed="false">
            <span class="char-option-check">✓</span>
            <span class="char-option-avatar" aria-hidden="true">👦</span>
            <span class="char-option-name">남자 캐릭터</span>
            <span class="char-option-sub">하늘빛 니트 · 단정한 쇼트 헤어</span>
          </button>
        </div>

        <button type="button" class="char-select-confirm">이 캐릭터로 시작하기</button>
      </div>
    `;
    document.body.appendChild(backdrop);

    const optionBtns = Array.from(backdrop.querySelectorAll('.char-option-btn'));
    const confirmBtn = backdrop.querySelector('.char-select-confirm');

    function updateSelection(nextType) {
      selected = nextType === 'male' ? 'male' : 'female';
      for (const btn of optionBtns) {
        const isSelected = btn.dataset.char === selected;
        btn.classList.toggle('selected', isSelected);
        btn.setAttribute('aria-pressed', String(isSelected));
      }
    }

    for (const btn of optionBtns) {
      btn.addEventListener('click', () => {
        updateSelection(btn.dataset.char);
      });
    }

    confirmBtn.addEventListener('click', () => {
      backdrop.remove();
      style.remove();
      resolve(selected);
    });
  });
}
