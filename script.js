let isTypingInProgress = false;

function typeEffect(element, text, speed, callback) {
  if (element) {
    element.innerHTML = text;
    element.classList.remove("typing", "typing-red");
  }
  isTypingInProgress = false;
  if (callback) callback();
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
  let isAudioPlaying = false;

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
    if (!currentQuest || currentQuest.target !== targetType) return;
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
    }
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

  if (soundToggle) {
    soundToggle.addEventListener('click', () => {
      if (!bgAudio) return;
      if (isAudioPlaying) {
        bgAudio.pause();
        soundIcon.textContent = "🔇";
      } else {
        bgAudio.volume = 0.4;
        bgAudio.play().catch(() => {
        });
        soundIcon.textContent = "🔊";
      }
      isAudioPlaying = !isAudioPlaying;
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
  let isTypingActive = false;
  
  const originalPcText = pcText.innerHTML.trim();
  const originalMobileText = mobileText.innerHTML.trim();
  const initialText = isLargeScreen ? originalPcText : originalMobileText;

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

  const lockedRandomMessages = ["کمی آرام‌تر.", "آتش هنوز روشن است.", "همه چیز قرار نیست یک‌باره اتفاق بیفتد."];

  const oracleMessages = ["گاهی یک ایده کوچک ارزش دنبال کردن دارد.", "پروژه‌ها از یک مسئله ساده شروع می‌شوند.", "اگر چیزی جالب بود، ارزش بررسی بیشتر را دارد.", "هر بار که برمی‌گردید، شاید چیز تازه‌ای اینجا باشد.", "گاهی بهتر است کنار آتش بمانید و فکر کنید."];


  const letterFiles = [1, 2, 3, 4].map(n => 'knight-letter-0' + n + '.png');
  const drinkFile = 'knight-drink-sheet.png';
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let knightPhase = 'intro';
  let knightTimer = null;
  let knightAccepted = false;
  let knightCancelled = false;

  function loadKnightAsset(src) {
    return new Promise(resolve => {
      const asset = new Image();
      asset.onload = () => resolve(true);
      asset.onerror = () => resolve(false);
      asset.src = src;
    });
  }

  const lettersReady = Promise.all(letterFiles.map(loadKnightAsset)).then(results => results.every(Boolean));
  const drinkReady = loadKnightAsset(drinkFile);

  function knightState(phase, frame) {
    knightPhase = phase;
    knightImg.dataset.phase = phase;
    knightImg.dataset.frame = String(frame);
  }

  function letterFrame(index, phase) {
    knightImg.style.backgroundImage = 'url("' + letterFiles[index] + '")';
    knightImg.style.backgroundSize = '100% 100%';
    knightImg.style.backgroundPosition = 'center';
    knightState(phase, index + 1);
  }

  function drinkFrame(index, phase) {
    knightImg.style.backgroundImage = 'url("' + drinkFile + '")';
    knightImg.style.backgroundSize = '800% 400%';
    knightImg.style.backgroundPosition = (index % 8 * 100 / 7) + '% ' + (Math.floor(index / 8) * 100 / 3) + '%';
    knightState(phase, index + 1);
  }

  function playKnightFrames(frames, render, phase, complete, index = 0) {
    if (knightCancelled) return;
    const frame = frames[index];
    render(frame[0], phase);
    knightTimer = setTimeout(() => {
      if (index + 1 < frames.length) {
        playKnightFrames(frames, render, phase, complete, index + 1);
      } else {
        knightTimer = null;
        complete();
      }
    }, frame[1]);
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
      const delay = 1000 + Math.floor(Math.random() * 9000);
      knightTimer = setTimeout(startDrinking, delay);
    });
  }

  function stowLetter() {
    if (!knightImg || !knightAccepted || knightCancelled || knightPhase !== 'letter-held') return;
    const finished = () => {
      letterFrame(0, 'idle');
      startDrinking();
    };
    if (reducedMotion.matches) {
      finished();
    } else {
      playKnightFrames([[3, 80], [2, 100], [1, 100], [0, 100]], letterFrame, 'letter-stow', finished);
    }
  }

  async function beginKnightScene() {
    if (!knightImg) return;
    letterFrame(0, 'intro');
    const available = await lettersReady;
    if (knightCancelled) return;
    if (!available) {
      knightState('idle', 1);
      if (knightAccepted) startDrinking();
      return;
    }
    const hold = () => {
      letterFrame(3, 'letter-held');
      if (knightAccepted) stowLetter();
    };
    if (reducedMotion.matches) {
      hold();
    } else {
      playKnightFrames([[0, 360], [1, 280], [2, 280], [3, 280]], letterFrame, 'letter-reveal', hold);
    }
  }

  function acceptKnightScene() {
    knightAccepted = true;
    if (knightPhase === 'letter-held') stowLetter();
    if (knightPhase === 'idle') startDrinking();
  }

  function cancelKnightScene() {
    knightCancelled = true;
    clearTimeout(knightTimer);
    knightTimer = null;
  }

  typeEffect(activeText, finalInitialText);
  showChoices();
  beginKnightScene();

  function handleResize() {
    const nextLarge = window.innerWidth >= 1280;
    if (nextLarge === isLargeScreen) return;
    const previousText = activeText.innerHTML;
    activeChoicesContainer.classList.add("hidden");
    isLargeScreen = nextLarge;
    activeText = isLargeScreen ? pcText : mobileText;
    activeChoicesContainer = isLargeScreen ? pcChoices : mobileChoices;
    typeEffect(activeText, previousText);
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
      
      if (selectionLocked && !isTypingActive && !isTypingInProgress) {
        showFloatingBubble("هومم... گرم‌تر شد.", false);
        if (Math.random() > 0.5) {
          isTypingActive = true;
          const fireThanks = "ممنون مسافر! هیزم خوبی بود. حالا بیا باز هم کنار آتش استراحت کن.";
          typeEffect(activeText, fireThanks, 30, () => { isTypingActive = false; });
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
      acceptKnightScene();
      const resultText = "انتخاب خوبی بود. پروژه‌ها در گیت‌هاب قرار دارند؛ راه‌های ارتباطی هم همین‌جا هستند.";
      if (isRealMobile) {
        activeText.classList.remove('typing-red');
        activeText.classList.add('typing');
      }
      typeEffect(activeText, resultText, 35);
    } else {
      linksArea.classList.add('hidden');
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

  function showFloatingBubble(message, isWarning = false) {
    if (!knightContainer) return;
    const existingBubbles = knightContainer.querySelectorAll('.pixel-pop-bubble');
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
    knightContainer.appendChild(bubble);
    bubble.addEventListener('animationend', () => { bubble.remove(); });
  }

  if (cokiImg) {
    cokiImg.addEventListener('click', (e) => {
      e.stopPropagation();
      progressQuest('coki');
      cokiImg.classList.remove('hit-shake-coki');
      void cokiImg.offsetWidth;
      cokiImg.classList.add('hit-shake-coki');
      
      if (isTypingInProgress) return;
      
      isTypingActive = true;
      let cokiResponse = "اسمش کوکیه. هی کوکی با اون بازی نکن!";
      if (Math.random() > 0.6) {
        cokiResponse = "کوکی شمشیر رو ول کن الان به بادمون میدی!";
      }
      typeEffect(activeText, cokiResponse, 30, () => {
        isTypingActive = false;
      });
    });
  }

  if (knightImg) {
    knightImg.addEventListener('click', (e) => {
      e.stopPropagation();
      progressQuest('knight');
      knightImg.classList.remove('hit-shake');
      void knightImg.offsetWidth; 
      knightImg.classList.add('hit-shake');

      if (!selectionLocked) {
        showFloatingBubble("ابتدا انتخاب کنید.", false);
      } 
      else if (selectionLocked) {
        if (isTypingInProgress) return;

        if (Math.random() < 0.4) {
          const randomIndex = Math.floor(Math.random() * lockedRandomMessages.length);
          const randomMsg = lockedRandomMessages[randomIndex];
          showFloatingBubble(randomMsg, !isRealMobile);
        } else {
          const randomOracleIndex = Math.floor(Math.random() * oracleMessages.length);
          const randomOracleMsg = oracleMessages[randomOracleIndex];
          isTypingActive = true;
          if (isRealMobile) {
            activeText.classList.remove('typing-red');
            activeText.classList.add('typing');
          }
          typeEffect(activeText, randomOracleMsg, 30, () => {
            isTypingActive = false;
          });
        }
      }
    });

  }

});
