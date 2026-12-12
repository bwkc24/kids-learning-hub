(function () {

    // --- MODIFIED: Replaced PHONETIC_SOUNDS with EXAMPLE_WORDS ---
    // This list uses simple, common words for each letter.
    const EXAMPLE_WORDS = {
        'A': 'Apple',
        'B': 'Boy',
        'C': 'Cat',
        'D': 'Dog',
        'E': 'Egg',
        'F': 'Fish',
        'G': 'Goat',
        'H': 'Hat',
        'I': 'Igloo',
        'J': 'Jar',
        'K': 'Kite',
        'L': 'Lion',
        'M': 'Moon',
        'N': 'Nest',
        'O': 'Octopus',
        'P': 'Pig',
        'Q': 'Queen',
        'R': 'Ring',
        'S': 'Sun',
        'T': 'Turtle',
        'U': 'Umbrella',
        'V': 'Volcano',
        'W': 'Watch',
        'X': 'X-ray',
        'Y': 'Yo-yo',
        'Z': 'Zebra'
    };

    // NEW: Full alphabet for Level 2
    const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

    // This function generates a random bright color (RGB between 100-250)
    function getRandomBrightColor() {
        let r = Math.floor(Math.random() * 150) + 100; // 100-250
        let g = Math.floor(Math.random() * 150) + 100; // 100-250
        let b = Math.floor(Math.random() * 150) + 100; // 100-250

        const toHex = (c) => `0${c.toString(16)}`.slice(-2);
        return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
    }

    /**
     * Creates a DOM-based starburst effect on a target element.
     * @param {HTMLElement} targetElement - The element to burst from.
     */
    function playDomStarEffect(targetElement) {
        const numStars = 10; // Number of star particles
        const container = document.body; // Attach to body for positioning

        // Get the position of the letter box
        const rect = targetElement.getBoundingClientRect();
        const startX = rect.left + rect.width / 2;
        const startY = rect.top + rect.height / 2;

        for (let i = 0; i < numStars; i++) {
            const star = document.createElement('div');
            star.classList.add('star-particle');
            star.style.backgroundColor = `hsl(${Math.random() * 360}, 90%, 70%)`;

            container.appendChild(star);

            // Set initial position
            star.style.left = `${startX}px`;
            star.style.top = `${startY}px`;

            // Calculate random destination
            const angle = Math.random() * 2 * Math.PI;
            const distance = Math.random() * 80 + 50; // 50px to 130px
            const destX = Math.cos(angle) * distance;
            const destY = Math.sin(angle) * distance;

            // Apply animation
            star.style.setProperty('--dest-x', `${destX}px`);
            star.style.setProperty('--dest-y', `${destY}px`);
            star.style.animation = `starburst 0.8s ease-out forwards`;

            // Remove the star after the animation finishes
            setTimeout(() => {
                star.remove();
            }, 800);
        }
    }

    // --- NEW: Sound playback function ---
    async function playSound(sound) {
        sound.currentTime = 0; // Rewind to start
        try {
            await sound.play();
        } catch (err) {
            console.error("Audio play failed:", err);
        }
    }

    // Wait for the page to be fully loaded
    document.addEventListener('DOMContentLoaded', () => {
        if (window.unlockSpeechIfNeeded) {
            window.unlockSpeechIfNeeded();
        }

        const container = document.getElementById('alphabet-container');
        const level1Button = document.getElementById('level-1-button');
        const colorPalette = document.getElementById('color-palette');
        const bodyElement = document.body;
        const speechToggleButton = document.getElementById('speech-toggle-button');
        const caseToggleButton = document.getElementById('case-toggle-button');

        // --- NEW: Level 2 Elements ---
        const level2Button = document.getElementById('level-2-button');
        const alphabetPrompt = document.getElementById('alphabet-prompt');

        // --- Corrected path to sounds folder ---
        const goodSound = new Audio('sounds/correct.mp3');
        const badSound = new Audio('sounds/wrong.mp3');

        // --- NEW: Game State ---
        let currentGameMode = 'level1'; // 'level1' or 'level2'
        let currentTargetLetter = null; // For Level 2
        let lettersToFind = [];
        let isTransitioning = false; // 防止過場期間重複點擊或語音卡死

        let speechMode = 'letter'; // Can be 'letter' or 'letterAndWord'
        speechToggleButton.textContent = 'Switch to Words';

        let caseMode = 'upper'; // Can be 'upper' or 'lower'

        colorPalette.addEventListener('click', (event) => {
            if (event.target.classList.contains('color-swatch')) {
                const newColor = event.target.dataset.color;
                bodyElement.style.background = 'none';
                bodyElement.style.backgroundColor = newColor;
            }
        });

        speechToggleButton.addEventListener('click', () => {
            if (speechMode === 'letter') {
                speechMode = 'letterAndWord';
                speechToggleButton.textContent = 'Switch to Letters';
            } else {
                speechMode = 'letter';
                speechToggleButton.textContent = 'Switch to Words';
            }
        });

        caseToggleButton.addEventListener('click', () => {
            if (caseMode === 'upper') {
                caseMode = 'lower';
                caseToggleButton.textContent = 'Switch to Uppercase';
            } else {
                caseMode = 'upper';
                caseToggleButton.textContent = 'Switch to Lowercase';
            }
            updateCase();
        });

        // --- 1. Create all the letter blocks ---
        ALPHABET.forEach(letter => {
            const letterBox = document.createElement('div');
            letterBox.classList.add('letter-box');
            letterBox.textContent = (caseMode === 'upper') ? letter : letter.toLowerCase();
            letterBox.dataset.letter = letter;
            letterBox.dataset.letterUpper = letter;
            letterBox.dataset.letterLower = letter.toLowerCase();
            container.appendChild(letterBox);
        });

        // --- 2. Create the function that handles the interaction ---
        function handleInteraction(targetElement) {
            if (!targetElement.classList.contains('letter-box')) return;

            if (currentGameMode === 'level1') {
                handleLevel1Click(targetElement);
            } else if (currentGameMode === 'level2') {
                handleLevel2Click(targetElement);
            }
        }

        // --- Logic for Level 1 ---
        function handleLevel1Click(targetElement) {
            const letter = targetElement.dataset.letter;

            const randomBgColor = getRandomBrightColor();
            targetElement.style.backgroundColor = randomBgColor;
            targetElement.style.color = 'white';
            targetElement.style.borderColor = randomBgColor;
            targetElement.style.transform = 'scale(1.05)';

            setTimeout(() => {
                targetElement.style.transform = '';
            }, 200);

            speakLetter(letter);
        }

        // --- Logic for Level 2 (Sticker Book Mode) ---
        function handleLevel2Click(targetElement) {
            if (isTransitioning || targetElement.classList.contains('found') || targetElement.classList.contains('wrong')) {
                return;
            }

            const clickedLetter = targetElement.dataset.letter;

            if (clickedLetter === currentTargetLetter) {
                isTransitioning = true;

                playSound(goodSound);
                playDomStarEffect(targetElement);

                const randomBgColor = getRandomBrightColor();
                targetElement.style.backgroundColor = randomBgColor;
                targetElement.style.color = 'white';
                targetElement.style.borderColor = randomBgColor;
                targetElement.classList.add('found');

                lettersToFind = lettersToFind.filter(l => l !== currentTargetLetter);

                let hasAdvanced = false;
                const advanceGame = () => {
                    if (hasAdvanced) return;
                    hasAdvanced = true;
                    isTransitioning = false;

                    if (lettersToFind.length === 0) {
                        finishLevel2();
                    } else {
                        pickNewTargetLetter();
                    }
                };

                window.speakText(`You found ${currentTargetLetter}!`, advanceGame);
                setTimeout(advanceGame, 1800);

            } else {
                playSound(badSound);
                targetElement.classList.add('wrong');
                setTimeout(() => {
                    targetElement.classList.remove('wrong');
                }, 500);
            }
        }

        // --- 3. Create the function that speaks ---
        function speakLetter(letter) {
            const nameSound = letter.toLowerCase();
            const exampleWord = EXAMPLE_WORDS[letter];

            if (speechMode === 'letterAndWord') {
                window.speakText(nameSound, () => {
                    window.speakText(exampleWord);
                });
            } else {
                window.speakText(nameSound);
            }
        }

        // --- 4. Create the function to update letter case ---
        function updateCase() {
            const allBoxes = document.querySelectorAll('.letter-box');
            allBoxes.forEach(box => {
                if (caseMode === 'upper') {
                    box.textContent = box.dataset.letterUpper;
                } else {
                    box.textContent = box.dataset.letterLower;
                }
            });
        }

        // --- 5. Set up all the event listeners ---
        container.addEventListener('click', (event) => {
            handleInteraction(event.target);
        });

        container.addEventListener('touchmove', (event) => {
            if (currentGameMode !== 'level1') return;

            const touch = event.touches[0];
            const element = document.elementFromPoint(touch.clientX, touch.clientY);

            if (element && element.classList.contains('letter-box') && !element.dataset.hasVisited) {
                element.dataset.hasVisited = 'true';
                handleInteraction(element);
                setTimeout(() => {
                    delete element.dataset.hasVisited;
                }, 400);
            }
        });

        container.addEventListener('mouseover', (event) => {
            if (currentGameMode !== 'level1') return;

            if (event.buttons === 1) {
                handleInteraction(event.target);
            }
        });

        // --- 6. Make the level buttons work ---
        level1Button.addEventListener('click', startLevel1);
        level2Button.addEventListener('click', startLevel2);

        // --- Functions to start/reset levels ---
        function clearAllBoxes() {
            const allBoxes = document.querySelectorAll('.letter-box');
            allBoxes.forEach(box => {
                box.style.backgroundColor = '';
                box.style.color = '';
                box.style.borderColor = '';
                box.style.transform = '';
                delete box.dataset.hasVisited;
                box.classList.remove('found', 'wrong');
            });
        }

        function startLevel1() {
            currentGameMode = 'level1';
            isTransitioning = false;
            bodyElement.classList.remove('level-2-active');

            clearAllBoxes();

            caseMode = 'upper';
            caseToggleButton.textContent = 'Switch to Lowercase';
            updateCase();
        }

        function startLevel2() {
            currentGameMode = 'level2';
            isTransitioning = false;
            bodyElement.classList.add('level-2-active');

            clearAllBoxes();

            lettersToFind = [...ALPHABET];
            pickNewTargetLetter();
        }

        function pickNewTargetLetter() {
            if (lettersToFind.length === 0) {
                finishLevel2();
                return;
            }

            currentTargetLetter = lettersToFind[Math.floor(Math.random() * lettersToFind.length)];
            alphabetPrompt.textContent = `Find the letter: ${currentTargetLetter}`;
            window.speakText(`Find ${currentTargetLetter}`);
        }

        function finishLevel2() {
            alphabetPrompt.textContent = "You found them all!";
            if (window.StickerManager) {
                window.StickerManager.awardSticker('alpha_star');
            }
            if (window.playConfettiEffect) {
                window.playConfettiEffect();
            }
            window.speakText("You found them all! Great job!", () => {
                setTimeout(startLevel2, 2000);
            });
        }

    });

})();
