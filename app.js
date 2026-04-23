(() => {
  const state = {
    topics: [],
    topic: null,
    role: null,
    target: null,
    layerIndex: 0,
    questionIndex: 0,
    answers: []
  };

  const layerKeys = ["framing", "attack", "embed"];
  const layerTitles = ["第一層：框定論點", "第二層：拆解論證", "第三層：植入觀點"];
  const layerDescriptions = [
    "把對方鎖在既有三點之內，避免其擴張或補強。",
    "從理由、推論、結論三個環節拆解對方論證。",
    "透過提問主導評審思考方向，而不只是問倒對方。"
  ];

  function getMountNode() {
    let root = document.getElementById("app");
    if (!root) {
      root = document.createElement("div");
      root.id = "app";
      document.body.innerHTML = "";
      document.body.appendChild(root);
    }
    return root;
  }

  async function loadTopics() {
    const res = await fetch("data/topics.json");
    if (!res.ok) {
      throw new Error(`讀取題庫失敗：HTTP ${res.status}`);
    }

    const data = await res.json();
    if (!data || !Array.isArray(data.topics)) {
      throw new Error("topics.json 格式錯誤：缺少 topics 陣列");
    }

    state.topics = data.topics;
  }

  function renderError(message) {
    const root = getMountNode();
    root.innerHTML = `
      <div class="page">
        <section class="card">
          <div class="badge">讀取失敗</div>
          <h1>題庫載入失敗</h1>
          <p>${message}</p>
        </section>
      </div>
    `;
  }

  function renderHome() {
    const root = getMountNode();

    const cards = state.topics.map(topic => `
      <section class="card topic-card">
        <div class="subtle">示範辯題</div>
        <h2>${topic.title}</h2>
        <p>${topic.summary || ""}</p>
        <button class="primary-btn start-btn" data-topic-id="${topic.topic_id}">
          開始訓練
        </button>
      </section>
    `).join("");

    root.innerHTML = `
      <div class="page">
        <section class="card hero-card">
          <div class="badge">辯論課 × 題庫與模組分離版</div>
          <h1>辯論質詢模擬教練</h1>
          <p>頁面模組固定，題庫內容可來自本地 JSON。未來只要換題庫，不必重寫版面。</p>
        </section>
        ${cards}
      </div>
    `;

    document.querySelectorAll(".start-btn").forEach(btn => {
      btn.onclick = () => {
        const topicId = btn.dataset.topicId;
        state.topic = state.topics.find(t => t.topic_id === topicId);
        renderRoleSelect();
      };
    });
  }

  function renderRoleSelect() {
    const root = getMountNode();

    root.innerHTML = `
      <div class="page">
        <section class="card">
          <div class="badge">示範辯題</div>
          <h1>${state.topic.title}</h1>
          <p>請先決定你要扮演哪一方，以及你要質詢誰。</p>
          <div class="button-row">
            <button class="primary-btn" id="btn-con-ask-pro">我是反方，要質詢正方</button>
            <button class="secondary-btn" id="btn-pro-ask-con">我是正方，要質詢反方</button>
            <button class="ghost-btn" id="btn-back-home">返回首頁</button>
          </div>
        </section>
      </div>
    `;

    document.getElementById("btn-con-ask-pro").onclick = () => {
      state.role = "con";
      state.target = "pro";
      renderBriefing();
    };

    document.getElementById("btn-pro-ask-con").onclick = () => {
      state.role = "pro";
      state.target = "con";
      renderBriefing();
    };

    document.getElementById("btn-back-home").onclick = renderHome;
  }

  function renderBriefing() {
    const root = getMountNode();
    const stanceList = (state.topic.stance?.[state.target] || [])
      .map((item, idx) => `<li>${idx + 1}. ${item}</li>`)
      .join("");

    root.innerHTML = `
      <div class="page">
        <section class="card">
          <div class="badge">攻防設定完成</div>
          <h1>${state.role === "con" ? "反方質詢正方" : "正方質詢反方"}</h1>
          <p>你的任務不是讓對方重講，而是先框定，再拆解，最後植入我方觀點。</p>
        </section>

        <section class="card two-col">
          <div class="panel">
            <h2>${state.target === "pro" ? "正方三點主張" : "反方三點主張"}</h2>
            <ol>${stanceList}</ol>
          </div>
          <div class="panel">
            <h2>本輪任務提醒</h2>
            <ul>
              <li>第一層：限定對方只在三點內回答。</li>
              <li>第二層：拆 A、拆推論、拆 B。</li>
              <li>第三層：主導評審與觀眾思考方向。</li>
            </ul>
          </div>
        </section>

        <div class="button-row">
          <button class="primary-btn" id="btn-enter-training">進入訓練</button>
          <button class="ghost-btn" id="btn-back-role">返回上一頁</button>
        </div>
      </div>
    `;

    document.getElementById("btn-enter-training").onclick = () => {
      state.layerIndex = 0;
      state.questionIndex = 0;
      state.answers = [];
      renderTrainingPage();
    };

    document.getElementById("btn-back-role").onclick = renderRoleSelect;
  }

  function getCurrentLayerKey() {
    return layerKeys[state.layerIndex];
  }

  function getCurrentQuestions() {
    const key = getCurrentLayerKey();
    return state.topic.layers?.[key] || [];
  }

  function getCurrentQuestion() {
    return getCurrentQuestions()[state.questionIndex];
  }

  function renderTrainingPage() {
    const root = getMountNode();
    const stanceList = (state.topic.stance?.[state.target] || [])
      .map((item, idx) => `<li>${idx + 1}. ${item}</li>`)
      .join("");

    root.innerHTML = `
      <div class="page">
        <section class="card training-head">
          <div class="left">
            <div class="badge">${layerTitles[state.layerIndex]}</div>
            <h1>${state.topic.title}</h1>
            <p>${layerDescriptions[state.layerIndex]}</p>

            <div class="progress-bar">
              <div class="progress-fill" id="progress-fill"></div>
            </div>
            <div class="subtle" id="progress-text"></div>
          </div>

          <div class="right panel">
            <h2>對方立場摘要</h2>
            <ol>${stanceList}</ol>
          </div>
        </section>

        <section class="card" id="question-container"></section>
      </div>
    `;

    renderCurrentQuestion();
  }

  function renderCurrentQuestion() {
    const questions = getCurrentQuestions();
    const q = getCurrentQuestion();
    const container = document.getElementById("question-container");

    if (!container) return;

    if (!q) {
      container.innerHTML = `
        <div class="result-box">
          <p>目前沒有題目。</p>
          <div class="button-row">
            <button class="primary-btn" id="btn-next-empty">下一層</button>
          </div>
        </div>
      `;
      document.getElementById("btn-next-empty").onclick = nextStep;
      return;
    }

    const ratio = ((state.questionIndex + 1) / Math.max(questions.length, 1)) * 100;
    const progressFill = document.getElementById("progress-fill");
    const progressText = document.getElementById("progress-text");

    if (progressFill) progressFill.style.width = `${ratio}%`;
    if (progressText) {
      progressText.innerText = `第 ${state.questionIndex + 1} / ${questions.length} 題`;
    }

    renderQuestion(q, container);
  }

  function renderQuestion(q, container) {
    container.innerHTML = "";

    const title = document.createElement("h3");
    title.innerText = q.promptLabel || "題目";
    container.appendChild(title);

    const question = document.createElement("p");
    question.innerText = q.question;
    container.appendChild(question);

    if (q.hint) {
      const hintBtn = document.createElement("button");
      hintBtn.innerText = "提示";
      hintBtn.className = "hint-btn";

      const hintText = document.createElement("div");
      hintText.innerText = q.hint;
      hintText.className = "hint-text";
      hintText.style.display = "none";

      hintBtn.onclick = () => {
        hintText.style.display = hintText.style.display === "none" ? "block" : "none";
      };

      container.appendChild(hintBtn);
      container.appendChild(hintText);
    }

    const optionsWrap = document.createElement("div");
    optionsWrap.className = "options-wrap";

    const resultBox = document.createElement("div");
    resultBox.className = "result-box";
    resultBox.style.display = "none";

    q.options.forEach((opt, index) => {
      const btn = document.createElement("button");
      btn.innerText = opt;
      btn.className = "option-btn";

      btn.onclick = () => {
        if (resultBox.style.display === "block") return;

        const isCorrect = index === q.answer;

        state.answers.push({
          topicId: state.topic.topic_id,
          layer: getCurrentLayerKey(),
          questionId: q.question_id,
          selected: index,
          correct: isCorrect
        });

        [...optionsWrap.querySelectorAll("button")].forEach((b, i) => {
          b.disabled = true;
          if (i === q.answer) b.classList.add("correct");
          if (i === index && !isCorrect) b.classList.add("wrong");
        });

        resultBox.style.display = "block";
        resultBox.innerHTML = `
          <p><strong>${isCorrect ? "答對了" : "答錯了"}</strong></p>
          <div class="button-row">
            <button class="primary-btn" id="btn-next-step">
              ${isLastQuestionInLastLayer() ? "查看結果" : isLastQuestionInLayer() ? "進入下一層" : "下一題"}
            </button>
          </div>
        `;

        document.getElementById("btn-next-step").onclick = nextStep;
      };

      optionsWrap.appendChild(btn);
    });

    container.appendChild(optionsWrap);
    container.appendChild(resultBox);
  }

  function isLastQuestionInLayer() {
    const questions = getCurrentQuestions();
    return state.questionIndex >= questions.length - 1;
  }

  function isLastQuestionInLastLayer() {
    return state.layerIndex === layerKeys.length - 1 && isLastQuestionInLayer();
  }

  function nextStep() {
    if (!isLastQuestionInLayer()) {
      state.questionIndex += 1;
      renderCurrentQuestion();
      return;
    }

    if (state.layerIndex < layerKeys.length - 1) {
      state.layerIndex += 1;
      state.questionIndex = 0;
      renderTrainingPage();
      return;
    }

    renderResultPage();
  }

  function renderResultPage() {
    const root = getMountNode();

    const total = state.answers.length;
    const correct = state.answers.filter(a => a.correct).length;

    const byLayer = {
      framing: state.answers.filter(a => a.layer === "framing" && a.correct).length,
      attack: state.answers.filter(a => a.layer === "attack" && a.correct).length,
      embed: state.answers.filter(a => a.layer === "embed" && a.correct).length
    };

    root.innerHTML = `
      <div class="page">
        <section class="card">
          <div class="badge">訓練完成</div>
          <h1>你的作答結果</h1>
          <p>總分：${correct} / ${total}</p>
          <ul>
            <li>框定：${byLayer.framing}</li>
            <li>拆解：${byLayer.attack}</li>
            <li>植入：${byLayer.embed}</li>
          </ul>

          <div class="button-row">
            <button class="primary-btn" id="btn-restart">再做一次</button>
            <button class="secondary-btn" id="btn-home">返回首頁</button>
          </div>
        </section>
      </div>
    `;

    document.getElementById("btn-restart").onclick = () => {
      state.layerIndex = 0;
      state.questionIndex = 0;
      state.answers = [];
      renderRoleSelect();
    };

    document.getElementById("btn-home").onclick = renderHome;
  }

  async function init() {
    try {
      await loadTopics();
      renderHome();
    } catch (err) {
      renderError(err.message || String(err));
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();