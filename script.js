
let isTypingInProgress = false;
let dialogTimer = null;
let dialogGeneration = 0;

function stopTypeEffect() {
  clearTimeout(dialogTimer);
  dialogTimer = null;
  dialogGeneration++;
  isTypingInProgress = false;
  for (const el of [document.getElementById('pc-text'), document.getElementById('mobile-text')]) {
    if (el) el.classList.remove('typing', 'typing-red');
  }
}

function typeEffect(element, text, speed = 23, callback) {
  stopTypeEffect();
  const generation = dialogGeneration;
  const targets = [document.getElementById('pc-text'), document.getElementById('mobile-text')].filter(Boolean);
  const tokens = text.match(/<[^>]*>|[\s\S]/gu) || [];
  const render = value => {
    for (const el of targets) el.innerHTML = value;
  };
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    render(text);
    if (callback) callback();
    return;
  }
  isTypingInProgress = true;
  for (const el of targets) el.classList.add(el.id === 'mobile-text' && !/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) ? 'typing-red' : 'typing');
  let index = 0;
  let value = '';
  render(value);
  function tick() {
    if (generation !== dialogGeneration) return;
    value += tokens[index++] || '';
    while (index < tokens.length && tokens[index].startsWith('<')) value += tokens[index++];
    render(value);
    if (index < tokens.length) {
      dialogTimer = setTimeout(tick, speed);
    } else {
      dialogTimer = null;
      isTypingInProgress = false;
      for (const el of targets) el.classList.remove('typing', 'typing-red');
      if (callback) callback();
    }
  }
  tick();
}

document.addEventListener("DOMContentLoaded", () => {
  const pcText = document.getElementById('pc-text');
  const mobileText = document.getElementById('mobile-text');
  const pcChoices = document.getElementById('pc-choices');
  const mobileChoices = document.getElementById('mobile-choices');
  const linksArea = document.getElementById('links-area');
  const mobileBox = document.getElementById('mobile-box');
  const mobileEmoji = document.getElementById('mobile-emoji');
  const mobileChoicesTitle = document.getElementById('mobile-choices-title');
  
  const knightImg = document.getElementById("knight-sprite");
  const knightContainer = knightImg ? knightImg.parentElement : null;
  const fireContainer = document.getElementById('fire-container');
  const cokiImg = document.getElementById('coki-img');
  
  const soundToggle = document.getElementById('sound-toggle');
  const soundIcon = document.getElementById('sound-icon');
  const bgAudio = document.getElementById('bg-audio');
  
  const bagToggle = document.getElementById('bag-toggle');
  const invCount = document.getElementById('inv-count');
  const inventoryModal = document.getElementById('inventory-modal');
  const invClose = document.getElementById('inv-close');
  const invSlots = document.getElementById('inv-slots');

  const questText = document.getElementById('quest-text');

  const youDiedScreen = document.getElementById('you-died-screen');
  const youDiedTitle = document.getElementById('you-died-title');
  const retryBtn = document.getElementById('retry-btn');

  const siteTitle = document.getElementById('site-title');

  const isRealMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
  let wantsFireSound = false;

  let inventory = [];
  let currentQuest = null;

  const questPool = [
    { id: 'click_knight', target: 'knight', required: 5, current: 0, desc: "روی شوالیه ۵ بار کلیک کن", reward: "قهوه پیکسلی" },
    { id: 'click_fire', target: 'fire', required: 4, current: 0, desc: "روی آتش ۴ بار کلیک کن", reward: "زغال جادویی" },
    { id: 'click_coki', target: 'coki', required: 3, current: 0, desc: "روی کوکی ۳ بار کلیک کن", reward: "استخوان طلایی" }
  ];

  const itemEmojis = {
    "قهوه پیکسلی": "☕",
    "زغال جادویی": "🔥",
    "استخوان طلایی": "🦴",
    "تاج پیکسلی": "👑"
  };


  function saveGameState() {
    try {
      localStorage.setItem('adlerz_game_state', JSON.stringify({inventory, currentQuest}));
    } catch {}
  }

  function loadGameState() {
    try {
      const saved = localStorage.getItem('adlerz_game_state');
      const parsed = saved ? JSON.parse(saved) : null;
      if (parsed && typeof parsed === 'object') {
        inventory = Array.isArray(parsed.inventory) ? parsed.inventory.filter(item => typeof item === 'string').slice(0, 8) : [];
        const stored = parsed.currentQuest;
        const base = stored && questPool.find(quest => quest.id === stored.id);
        if (base && Number.isInteger(stored.current) && stored.current >= 0 && stored.current < base.required) {
          currentQuest = {...base, current: stored.current};
        }
      }
    } catch {
      inventory = [];
      currentQuest = null;
    }
    if (!currentQuest) initRandomQuest();
    else updateQuestUI();
    updateInventoryUI();
  }

  function initRandomQuest() {
    const r = Math.floor(Math.random() * questPool.length);
    currentQuest = JSON.parse(JSON.stringify(questPool[r]));
    saveGameState();
    updateQuestUI();
  }

  function updateQuestUI() {
    if (!currentQuest) {
      questText.textContent = "کوستی فعال نیست.";
      return;
    }
    questText.textContent = `${currentQuest.desc} (${currentQuest.current}/${currentQuest.required})`;
  }

  function progressQuest(targetType) {
    if (!currentQuest || currentQuest.target !== targetType) return false;
    currentQuest.current++;
    saveGameState();
    updateQuestUI();
    
    if (currentQuest.current >= currentQuest.required) {
      if (inventory.length >= 8) {
        showFloatingBubble("کیفت پر شده! جایی برای آیتم جدید نداری.", true);
      } else {
        inventory.push(currentQuest.reward);
        updateInventoryUI();
        showFloatingBubble(`کوست کامل شد! ${currentQuest.reward} دریافت کردی.`, false);
      }
      initRandomQuest();
      return true;
    }
    return false;
  }

  function addItemToInventory(itemName, successMessage, fullMessage) {
    if (inventory.length >= 8) {
      showFloatingBubble(fullMessage, true);
      return;
    }
    inventory.push(itemName);
    updateInventoryUI();
    showFloatingBubble(successMessage, false);
  }

  function updateInventoryUI() {
    if (inventory.length > 0) {
      invCount.textContent = inventory.length;
      invCount.classList.remove('hidden');
    } else {
      invCount.classList.add('hidden');
    }
    invSlots.innerHTML = "";
    for (let i = 0; i < 8; i++) {
      const slot = document.createElement('div');
      slot.className = "border border-gray-800 bg-[#12131a] flex items-center justify-center text-xs p-1 h-10 w-10 relative";
      if (inventory[i]) {
        slot.textContent = itemEmojis[inventory[i]] || "❔";
        slot.title = inventory[i];
      }
      invSlots.appendChild(slot);
    }
  }

  loadGameState();

  bagToggle.addEventListener('click', () => {
    inventoryModal.classList.remove('hidden');
  });
  invClose.addEventListener('click', () => {
    inventoryModal.classList.add('hidden');
  });

  if (soundToggle && bgAudio && soundIcon) {
    const music = document.getElementById('personal-music');
    const input = document.getElementById('music-file');
    const select = document.getElementById('music-select');
    let url = null, ctx = null, source = null;
    const update = () => {
      const playing = wantsFireSound && (!bgAudio.paused || !music.paused);
      soundToggle.setAttribute('aria-pressed', String(playing));
      soundIcon.textContent = playing ? String.fromCodePoint(128266) : String.fromCodePoint(128263);
    };
    function prepareMusic() {
      music.volume = 0.045;
      try {
        const Context = window.AudioContext || window.webkitAudioContext;
        if (!Context) return;
        if (!ctx) ctx = new Context();
        if (!source) {
          source = ctx.createMediaElementSource(music);
          const gain = ctx.createGain();
          gain.gain.value = 0.045;
          source.connect(gain);
          gain.connect(ctx.destination);
        }
        music.volume = 1;
        if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      } catch {}
    }
    async function playSound() {
      bgAudio.volume = 0.45;
      if (url) prepareMusic();
      await Promise.allSettled([bgAudio.play(), ...(url ? [music.play()] : [])]);
      if (!wantsFireSound) { bgAudio.pause(); music.pause(); }
      else if (bgAudio.paused && music.paused) wantsFireSound = false;
      update();
    }
    for (const audio of [bgAudio, music]) {
      for (const event of ['playing','pause','error']) audio.addEventListener(event, update);
    }
    select.addEventListener('click', () => input.click());
    input.addEventListener('change', () => {
      const file = input.files && input.files[0];
      if (!file) return;
      music.pause();
      if (url) URL.revokeObjectURL(url);
      url = URL.createObjectURL(file);
      music.src = url;
      select.title = file.name;
      select.setAttribute('aria-label', 'انتخاب موسیقی شخصی: ' + file.name);
      wantsFireSound = true;
      void playSound();
      input.value = '';
    });
    window.addEventListener('pagehide', event => {
      if (!event.persisted && url) URL.revokeObjectURL(url);
    });
    soundToggle.addEventListener('click', () => {
      wantsFireSound = !wantsFireSound;
      if (wantsFireSound) void playSound();
      else { bgAudio.pause(); music.pause(); update(); }
    });
  }

  if (siteTitle) {
    let titleClickCount = 0;
    siteTitle.addEventListener('click', () => {
      titleClickCount++;
      if (titleClickCount >= 5) {
        titleClickCount = 0;
        addItemToInventory(
          "تاج پیکسلی",
          "یه رمز پیدا کردی! تاج پیکسلی گرفتی 👑",
          "کیفت پر شده! جایی برای تاج نداری."
        );
      }
    });
  }

  if (isRealMobile && mobileText) {
    mobileText.innerHTML = pcText.innerHTML;
    mobileText.classList.remove('typing-red');
    mobileText.classList.add('typing');
    if (mobileEmoji) {
      mobileEmoji.textContent = "🔥";
      mobileEmoji.classList.remove('animate-bounce');
    }
    if (mobileBox) {
      mobileBox.classList.remove('bg-[#150d0d]/95', 'border-red-600');
      mobileBox.classList.add('bg-[#0d0e15]/95', 'border-[#ffbe1a]');
      const arrows = mobileBox.querySelectorAll('.rotate-45');
      arrows.forEach(arrow => {
        arrow.classList.remove('bg-[#150d0d]', 'border-b-4', 'border-r-4', 'border-t-4', 'border-red-600');
        arrow.classList.add('bg-[#0d0e15]', 'border-[#ffbe1a]');
        if (arrow.classList.contains('absolute') && arrow.classList.contains('left-1/2')) {
          arrow.classList.add('border-b-4', 'border-r-4');
        } else {
          arrow.classList.add('border-t-4', 'border-r-4');
        }
      });
    }
    if (mobileChoicesTitle) {
      mobileChoicesTitle.classList.remove('text-[#ff8080]/70');
      mobileChoicesTitle.classList.add('text-[#8a8a98]');
    }
  }

  let isLargeScreen = window.innerWidth >= 1280;
  let activeText = isLargeScreen ? pcText : mobileText;
  let activeChoicesContainer = isLargeScreen ? pcChoices : mobileChoices;
  
  let selectedOption = 'yes'; 
  let selectionLocked = false;    
  
  const initialText = "من ادلرز هستم؛ وب می‌سازم، بازی می‌کنم و هر از گاهی هم همین‌جا کنار آتش می‌نشینم." ;

  const urlParams = new URLSearchParams(window.location.search);
  const refParam = urlParams.get('ref');

  const knownRefs = {
  };

  function getRefGreeting(ref) {
    if (!ref) return null;
    const safeRef = ref.replace(/[^a-zA-Z0-9\-_ ]/g, '').trim().slice(0, 30);
    if (!safeRef) return null;
    const label = knownRefs[safeRef.toLowerCase()] || safeRef;
    return `از پروژه‌ی «${label}» اومدی؟ باحاله که سر زدی 👀<br>`;
  }

  const refGreeting = getRefGreeting(refParam);
  const finalInitialText = refGreeting ? refGreeting + initialText : initialText;

  const knightQuips = [
    "انگول نکن",
    "مگه کوری؟",
    "بشین بچه",
    "نکو بچه",
    "باع",
    "کرم داری؟",
    "موز داری؟",
    "هندونه داری؟",
    "بادومجون داری؟",
    "میخاره؟",
    "میخاری؟",
    "میخوری؟"
  ];
  let lastKnightQuip = "";

  function nextKnightQuip() {
    const options = knightQuips.filter(line => line !== lastKnightQuip);
    lastKnightQuip = options[Math.floor(Math.random() * options.length)];
    return lastKnightQuip;
  }


  const letterFiles = [1, 2, 3, 4].map(n => 'knight-letter-0' + n + '.png');
  const drinkFile = 'knight-drink-sheet.png';
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let knightPhase = 'intro';
  let knightTimer = null;
  let knightRaf = null;
  let knightAccepted = false;
  let knightCancelled = false;
  let introStarted = false;
  let storyReady = false;

  const knightCanvas = knightImg ? knightImg.getContext('2d', {alpha: true}) : null;
  if (knightCanvas) knightCanvas.imageSmoothingEnabled = false;

  async function loadKnightAsset(src) {
    const asset = new Image();
    asset.src = src;
    try {
      await asset.decode();
      return asset;
    } catch {
      return null;
    }
  }

  let letterImages = [];
  let drinkImage = null;
  const lettersReady = Promise.all(letterFiles.map(loadKnightAsset)).then(images => {
    letterImages = images;
    return images.every(Boolean);
  });
  const drinkReady = loadKnightAsset(drinkFile).then(image => {
    drinkImage = image;
    return Boolean(image);
  });

  function knightState(phase, frame) {
    knightPhase = phase;
    knightImg.dataset.phase = phase;
    knightImg.dataset.frame = String(frame);
  }

  function drawKnight(image, sx = 0, sy = 0) {
    if (!knightCanvas || !image) return;
    knightCanvas.clearRect(0, 0, 296, 296);
    knightCanvas.drawImage(image, sx, sy, 296, 296, 0, 0, 296, 296);
    knightImg.style.backgroundImage = 'none';
  }

  function letterFrame(index, phase) {
    drawKnight(letterImages[index]);
    knightState(phase, index + 1);
  }

  function drinkFrame(index, phase) {
    drawKnight(drinkImage, index % 8 * 296, Math.floor(index / 8) * 296);
    knightState(phase, index + 1);
  }

  function playKnightFrames(frames, render, phase, complete) {
    if (knightCancelled) return;
    cancelAnimationFrame(knightRaf);
    let index = 0;
    let shownAt = performance.now();
    render(frames[0][0], phase);
    function next(now) {
      if (knightCancelled) return;
      if (now - shownAt >= frames[index][1]) {
        index++;
        if (index === frames.length) {
          knightRaf = null;
          complete();
          return;
        }
        shownAt = now;
        render(frames[index][0], phase);
      }
      knightRaf = requestAnimationFrame(next);
    }
    knightRaf = requestAnimationFrame(next);
  }

  async function startDrinking() {
    if (!knightAccepted || knightCancelled || !knightImg) return;
    if (!await drinkReady || knightCancelled || knightPhase !== 'idle') return;
    if (reducedMotion.matches) {
      drinkFrame(0, 'idle');
      return;
    }
    const frames = Array.from({length: 32}, (_, i) => [i, i === 11 ? 200 : i === 31 ? 1000 : 100]);
    playKnightFrames(frames, drinkFrame, 'drinking', () => {
      drinkFrame(0, 'idle');
      knightTimer = setTimeout(startDrinking, 1000 + Math.floor(Math.random() * 9000));
    });
  }

  function afterAcceptance() {
    if (storyReady) return;
    storyReady = true;
    typeEffect(activeText, "<span dir=\"ltr\">Abracadabra! ✨</span><br>بشین، هنوز تا صبح وقت داریم.", 23);
    for (const button of document.querySelectorAll('[data-story]')) button.classList.remove('hidden');
  }

  function stowLetter() {
    if (!knightImg || !knightAccepted || knightCancelled || knightPhase !== 'letter-held') return;
    const finished = () => {
      letterFrame(0, 'idle');
      afterAcceptance();
      startDrinking();
    };
    if (reducedMotion.matches) finished();
    else playKnightFrames([[3, 90], [2, 110], [1, 110], [0, 110]], letterFrame, 'letter-stow', finished);
  }

  async function beginKnightScene() {
    if (!knightImg || introStarted || knightCancelled) return;
    introStarted = true;
    knightState('intro', 1);
    const available = await lettersReady;
    if (knightCancelled) return;
    if (!available) {
      knightState('idle', 1);
      if (knightAccepted) { afterAcceptance(); startDrinking(); }
      else typeEffect(activeText, "خب...<br>" + finalInitialText, 23);
      return;
    }
    const hold = () => {
      letterFrame(3, 'letter-held');
      if (knightAccepted) stowLetter();
      else typeEffect(activeText, "خب...<br>" + finalInitialText, 23);
    };
    if (reducedMotion.matches) hold();
    else playKnightFrames([[0, 120], [1, 150], [2, 150], [3, 130]], letterFrame, 'letter-reveal', hold);
  }

  function acceptKnightScene() {
    knightAccepted = true;
    if (!introStarted) beginKnightScene();
    if (knightPhase === 'letter-held') stowLetter();
    if (knightPhase === 'idle') { afterAcceptance(); startDrinking(); }
  }

  function cancelKnightScene() {
    knightCancelled = true;
    clearTimeout(knightTimer);
    cancelAnimationFrame(knightRaf);
    knightTimer = null;
    knightRaf = null;
  }

  const campfireTales = [
    "پادشاه گفت: سرزمینم در خطر است.<br>گفتم: لطفاً یه اسکرین‌شات از ارورش بفرستید.",
    "دیشب کوکی یه ساعت به دیوار پارس کرد.<br>رفتم ببینم چه خبره... دیوار بود.",
    "از اژدها پرسیدم می‌تونی آتیش روشن کنی؟ گفت آره.<br>گفتم خب روشن کن. گفت کبریت داری؟",
    "به کوکی گفتم برو دنبال آرزوهات.<br>پنج دقیقه بعد با یه تیکه نون برگشت.",
    "یه خیار رفت پیش فالگیر، گفت آینده‌م چیه؟<br>گفت شور.",
    "یه جادوگر گفت الان جلوی چشمت غیب می‌شم.<br>گفتم اول پول چایی رو بده، بعد غیب شو.",
    "من و کوکی رفتیم مهمونی. پرسیدن این سگ مال کیه؟<br>کوکی زل زد بهم؛ مجبور شدم بگم من مال اونم.",
    "پادشاه گفت به‌خاطر شجاعتت هرچی بخوای بهت می‌دم.<br>گفتم این کلاه رو یه دقیقه نگه دار. هنوز منتظره.",
    "یه کدو رفت سر قرار. طرف نیومد.<br>برگشت خونه شد کدو تنبل.",
    "از خرس پرسیدم چرا عسل دوست داری؟<br>گفت داداش مگه اومدی مصاحبه؟",
    "یه ماهی اومد پیش آتیش. گفتم چیزی شده؟<br>گفت نه. خیلی خشک جواب داد.",
    "کوکی شمشیرمو برداشت و رفت.<br>گفتم برگرد، گفت هاپ. بحث منطقی بود؛ باختم.",
    "یه بار به قورباغه گفتم بیا یه چایی بخور.<br>پرید تو فنجون. آدم مگه اینجوری چایی می‌خوره؟",
    "گفتم این زره نسل به نسل رسیده دستم.<br>یکی گفت مبارکه، حالا خودت چند وقته نشُستیش؟",
    "یه مرغ اومد گفت من از فردا سحرخیز می‌شم.<br>خروس گفت به من نگو، به ساعتت بگو.",
    "کوکی یک روز خیلی جدی نشست و نگاهم کرد.<br>فکر کردم می‌خواد حرف مهمی بزنه. عطسه کرد و رفت.",
    "یک پیرمرد از من خواست سه تا آرزو کنم.<br>گفتم چایی، قند، بعد قندِ بیشتر. گفت شما هم هنر داری.",
    "یه غول آمد گفت باید از روی من رد شی.<br>گفتم اشکال نداره، کنار برو از پیاده‌رو می‌رم.",
    "یه شوالیه رفت دنبال نیمه گمشده‌اش.<br>آخر سر فهمید نیمه دیگه ساندویچش رو کوکی خورده.",
    "در وصف تو هزار شعر نوشتم<br>تهش خوابم گرفت، بقیه‌ش رو ننوشتم.",
    "صدای پای تو آمد، دلم لرزید<br>کوکی بود که قابلمه را می‌کشید.",
    "عاشق شدم و نامه نوشتم، چه شبی!<br>کوکی نامه را خورد؛ عجب بی‌ادبی.",
    "به نام خداوند نون و پنیر<br>کوکی بیا قبل از اینکه شاممُ ببری، یه عکس بگیر.",
    "گفتند برای عاشقی باید دل داشته باشی.<br>گفتم دارم. گفتن دل و جیگر فرق داره، شوالیه.",
    "یه بادمجون گفت یه روز پادشاه می‌شم.<br>آخرین بار با کشک دیده شد.",
    "شیر به خرگوش گفت چرا از من نمی‌ترسی؟<br>گفت امروز حوصله ندارم، فردا بیا.",
    "کنار آتش خوابم برد. صبح بیدار شدم دیدم کوکی پتو رو کشیده روی خودش.<br>از این به بعد اون صاحب منه."
  ];
  let remainingTales = [...campfireTales];
  let lastTale = "";
  function nextTale() {
    if (!remainingTales.length) remainingTales = campfireTales.filter(tale => tale !== lastTale);
    const index = Math.floor(Math.random() * remainingTales.length);
    lastTale = remainingTales.splice(index, 1)[0];
    return lastTale;
  }

  for (const button of document.querySelectorAll('[data-story]')) {
    button.addEventListener('click', () => {
      if (!storyReady) return;
      typeEffect(activeText, nextTale(), 21);
    });
  }

  showChoices();
  typeEffect(activeText, "بزا ببینم این نامه عاشقانمو کجا گذاشتم...", 23, beginKnightScene);

  function handleResize() {
    const nextLarge = window.innerWidth >= 1280;
    if (nextLarge === isLargeScreen) return;
    activeChoicesContainer.classList.add("hidden");
    isLargeScreen = nextLarge;
    activeText = isLargeScreen ? pcText : mobileText;
    activeChoicesContainer = isLargeScreen ? pcChoices : mobileChoices;
    if (!selectionLocked) showChoices();
    else activeChoicesContainer.classList.add("hidden");
  }

  window.addEventListener('resize', handleResize);

  let emberIntervalTime = 250;
  let emberTimer = null;

  function createEmber() {
    if (!fireContainer) return;
    const ember = document.createElement('div');
    ember.className = 'pixel-ember';
    const randomLeft = Math.floor(Math.random() * 40) + 20;
    const randomDrift = Math.floor(Math.random() * 60) - 30;
    const randomDuration = (Math.random() * 1.5 + 1.0).toFixed(2);
    const randomColor = Math.random() > 0.5 ? '#ff8030' : '#ffbe1a';
    ember.style.left = `${randomLeft}%`;
    ember.style.setProperty('--ember-drift', `${randomDrift}px`);
    ember.style.setProperty('--ember-dur', `${randomDuration}s`);
    ember.style.backgroundColor = randomColor;
    fireContainer.appendChild(ember);
    setTimeout(() => { ember.remove(); }, parseFloat(randomDuration) * 1000);
  }

  function startEmberSpawning() {
    if (emberTimer) clearInterval(emberTimer);
    emberTimer = setInterval(createEmber, emberIntervalTime);
  }

  if (fireContainer) {
    startEmberSpawning();
    fireContainer.addEventListener('click', (e) => {
      e.stopPropagation();
      progressQuest('fire');
      fireContainer.style.transform = 'scale(1.3)';
      emberIntervalTime = 50;
      startEmberSpawning();
      for(let i=0; i<15; i++) { setTimeout(createEmber, i * 30); }
      
      if (storyReady && !isTypingInProgress) {
        showFloatingBubble("هومم... گرم‌تر شد.", false);
        if (Math.random() > 0.5) {
          const fireThanks = "ممنون مسافر! هیزم خوبی بود. حالا بیا باز هم کنار آتش استراحت کن.";
          typeEffect(activeText, fireThanks, 30);
        }
      }
      setTimeout(() => {
        fireContainer.style.transform = '';
        emberIntervalTime = 250;
        startEmberSpawning();
      }, 2000);
    });
  }

  function showChoices() {
    if (selectionLocked) return;
    activeChoicesContainer.classList.remove('hidden');
    activeChoicesContainer.classList.remove('fade-in-pixel');
    updateSelectionVisuals();
    enableSelectionControls();
  }

  function updateSelectionVisuals() {
    if (selectionLocked) return;
    const options = activeChoicesContainer.querySelectorAll('[data-choice]');
    options.forEach(opt => {
      const isSelected = opt.getAttribute('data-choice') === selectedOption;
      const highlightColor = (isLargeScreen || isRealMobile) ? 'text-[#ffbe1a]' : 'text-[#ff8080]';
      if (isSelected) {
        opt.classList.add('underline', 'underline-offset-4', 'decoration-2', highlightColor);
      } else {
        opt.classList.remove('underline', 'underline-offset-4', 'decoration-2', 'text-[#ffbe1a]', 'text-[#ff8080]');
      }
    });
  }

  function triggerYouDiedScreen() {
    youDiedScreen.classList.remove('opacity-0', 'pointer-events-none');
    youDiedScreen.classList.add('opacity-100');
    youDiedTitle.classList.add('animate-you-died');

    setTimeout(() => {
      retryBtn.classList.remove('hidden');
      retryBtn.classList.add('fade-in-pixel');
    }, 2000);
  }

  if (retryBtn) {
    retryBtn.addEventListener('click', () => {
      location.reload();
    });
  }

  function confirmSelection() {
    if (selectionLocked) return;
    selectionLocked = true;
    activeChoicesContainer.classList.add('hidden');

    if (selectedOption === 'yes') {
      linksArea.classList.remove('hidden');
      stopTypeEffect();
      acceptKnightScene();
    } else {
      linksArea.classList.add('hidden');
      stopTypeEffect();
      cancelKnightScene();
      triggerYouDiedScreen();
    }
  }

  function enableSelectionControls() {
    const options = activeChoicesContainer.querySelectorAll('[data-choice]');
    options.forEach(opt => { opt.replaceWith(opt.cloneNode(true)); });
    const freshOptions = activeChoicesContainer.querySelectorAll('[data-choice]');
    freshOptions.forEach(opt => {
      opt.addEventListener('mouseenter', () => {
        if (selectionLocked) return;
        selectedOption = opt.getAttribute('data-choice');
        updateSelectionVisuals();
      });
      opt.addEventListener('click', (e) => {
        e.stopPropagation();
        selectedOption = opt.getAttribute('data-choice');
        confirmSelection();
      });
    });
  }

  document.addEventListener('keydown', (e) => {
    if (selectionLocked || (e.target instanceof HTMLElement && e.target.closest('button, a, input, textarea'))) return;
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
      selectedOption = 'no';
      updateSelectionVisuals();
    } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
      selectedOption = 'yes';
      updateSelectionVisuals();
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      confirmSelection();
    }
  });

  function showFloatingBubble(message, isWarning = false, anchor = knightContainer) {
    if (!anchor) return;
    const existingBubbles = anchor.querySelectorAll('.pixel-pop-bubble');
    existingBubbles.forEach(b => b.remove());

    const bubble = document.createElement('div');
    const borderColor = (isWarning && !isRealMobile) ? 'border-red-500' : 'border-[#ffbe1a]';
    const textColor = (isWarning && !isRealMobile) ? 'text-[#ff8080]' : 'text-[#ffbe1a]';
    const bgColor = (isWarning && !isRealMobile) ? 'bg-[#150d0d]/95' : 'bg-[#0d0e15]/95';

    bubble.className = `pixel-pop-bubble absolute left-1/2 -top-12 z-50 pointer-events-none flex flex-col items-center justify-center px-4 py-2 border-2 ${borderColor} ${bgColor} shadow-[4px_4px_0px_0px_rgba(0,0,0,0.8)] min-w-[160px] max-w-[220px] text-center`;
    bubble.innerHTML = `
      <span class="text-[10px] font-bold leading-5 ${textColor}">${message}</span>
      <div class="absolute -bottom-[6px] left-1/2 -translate-x-1/2 w-2 h-2 ${bgColor} border-b-2 border-r-2 ${borderColor} rotate-45"></div>
    `;
    anchor.appendChild(bubble);
    bubble.addEventListener('animationend', () => { bubble.remove(); });
    setTimeout(() => bubble.remove(), 3000);
  }


  const cokiReplies = [
    "آره، با اون بازی کن، با این بازی نکن.",
    "کوکی، اونو بذار زمین! با اون بازی نکن.",
    "کوکی بیا، مسافر برامون موز آورده.",
    "کوکی، این مسافره، شام نیست.",
    "کوکی، شمشیرتو بده ببینم چی تو دهنته.",
    "تو با کوکی حرف بزن، من گوش می‌دم."
  ];
  const idleReplies = [
    "کوکی نگا... داره نگامون می‌کنه، کاری نمی‌کنه.",
    "الو؟ داش؟",
    "هستی؟",
    "یووووووووووووووووووووو؟",
    "کوکی، فکر کنم مسافر خوابش برده.",
    "مسافر؟ این سکوت داره مشکوک می‌شه."
  ];
  const returnReplies = [
    "کجا رفته بودی؟",
    "دا؟ زنده شدی؟ چایی بیارم؟",
    "بالاخره برگشتی؟ چایی سرد شد.",
    "اِ! سلام دوباره. کوکی داشت نگران می‌شد."
  ];
  const lastReplies = new Map();
  function pickReply(lines) {
    const options = lines.filter(line => line !== lastReplies.get(lines));
    const chosen = options[Math.floor(Math.random() * options.length)];
    lastReplies.set(lines, chosen);
    return chosen;
  }

  let idleTimer = null;
  let wasIdle = false;
  let lastReturn = -Infinity;
  let lastBarkCount = 0;

  function scheduleIdle(delay = 18000) {
    clearTimeout(idleTimer);
    if (knightCancelled || document.hidden) return;
    idleTimer = setTimeout(() => {
      if (knightCancelled || document.hidden) return;
      if (isTypingInProgress || knightPhase === 'intro' || knightPhase === 'letter-reveal' || knightPhase === 'letter-stow') {
        scheduleIdle(5000);
        return;
      }
      wasIdle = true;
      showFloatingBubble(pickReply(idleReplies), false);
      scheduleIdle(18000 + Math.floor(Math.random() * 15000));
    }, delay);
  }

  function recordInteraction() {
    if (knightCancelled) return;
    if (wasIdle) {
      wasIdle = false;
      lastReturn = performance.now();
      showFloatingBubble(pickReply(returnReplies), false);
    }
    scheduleIdle();
  }

  document.addEventListener('pointerdown', recordInteraction, {capture: true, passive: true});
  document.addEventListener('keydown', event => { if (!event.repeat) recordInteraction(); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clearTimeout(idleTimer);
    else scheduleIdle();
  });
  scheduleIdle();



  function showCokiBark(count) {
    const anchor = cokiImg.parentElement;
    anchor.querySelectorAll('.coki-bark').forEach(bubble => bubble.remove());
    const bubble = document.createElement('div');
    bubble.className = 'coki-bark';
    bubble.textContent = Array(count).fill("هاپ!").join(" ");
    anchor.appendChild(bubble);
    bubble.addEventListener('animationend', () => bubble.remove(), {once: true});
    setTimeout(() => bubble.remove(), 2500);
  }

  if (cokiImg) {
    cokiImg.addEventListener('click', (e) => {
      e.stopPropagation();
      const questCompleted = progressQuest('coki');
      cokiImg.classList.remove('hit-shake-coki');
      void cokiImg.offsetWidth;
      cokiImg.classList.add('hit-shake-coki');
      const counts = [1, 2, 3, 4, 5].filter(n => n !== lastBarkCount);
      lastBarkCount = counts[Math.floor(Math.random() * counts.length)];
      showCokiBark(lastBarkCount);
      if (!questCompleted && performance.now() - lastReturn > 1000) {
        showFloatingBubble(pickReply(cokiReplies), false);
      }
    });
  }

  if (knightImg) {
    knightImg.addEventListener('click', (e) => {
      e.stopPropagation();
      const questCompleted = progressQuest('knight');
      knightImg.classList.remove('hit-shake');
      void knightImg.offsetWidth;
      knightImg.classList.add('hit-shake');
      if (!questCompleted && performance.now() - lastReturn > 1000) showFloatingBubble(nextKnightQuip(), false);
    });

  }

});
