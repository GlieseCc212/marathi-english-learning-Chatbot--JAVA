let socket;
let mediaRecorder;
let audioChunks = [];
let isRecording = false;
let speechTimeout;
let currentTranscript = '';
let finalTranscript = '';
let speechSynthesis = window.speechSynthesis;
let isSpeaking = false;

// Accent Checker Variables
let currentPhrase = null;
let accentRecognition = null;

// Charts for progress tracking
let accuracyChart = null;
let practiceChart = null;

// Add session start time tracking
let sessionStartTime;

// Add structured practice sentences
const practiceSentences = {
    simple: [
        {
            text: "How are you feeling today",
            focus: "Basic greeting and emotions",
            tips: "Focus on clear pronunciation of 'how' and 'feeling'"
        },
        {
            text: "The weather is beautiful",
            focus: "Weather description",
            tips: "Practice the 'th' sound and word linking"
        },
        {
            text: "I like to read books",
            focus: "Hobbies and interests",
            tips: "Focus on the 'r' sound in 'read'"
        },
        {
            text: "Good morning everyone",
            focus: "Daily greetings",
            tips: "Practice the 'g' sound and word stress"
        },
        {
            text: "Thank you very much",
            focus: "Polite expressions",
            tips: "Focus on the 'th' sound and word linking"
        },
        {
            text: "What time is it now",
            focus: "Basic questions",
            tips: "Practice question intonation"
        },
        {
            text: "My name is John Smith",
            focus: "Self introduction",
            tips: "Focus on clear name pronunciation"
        },
        {
            text: "I live in New York",
            focus: "Location expressions",
            tips: "Practice proper noun pronunciation"
        },
        {
            text: "Can you help me please",
            focus: "Asking for help",
            tips: "Focus on polite tone and clear 'p' sound"
        },
        {
            text: "Have a nice weekend",
            focus: "Good wishes",
            tips: "Practice the 'w' sound and ending"
        }
    ],
    moderate: [
        {
            text: "Could you explain that again",
            focus: "Asking for clarification",
            tips: "Practice the 'could' and 'explain' sounds"
        },
        {
            text: "I enjoy learning new things",
            focus: "Expressing interests",
            tips: "Focus on the 'ng' sound in 'learning'"
        },
        {
            text: "What are your weekend plans",
            focus: "Making conversation",
            tips: "Practice the 'w' sound and question intonation"
        },
        {
            text: "The restaurant was excellent",
            focus: "Giving opinions",
            tips: "Focus on 'r' and 't' sounds"
        },
        {
            text: "Would you mind helping me",
            focus: "Polite requests",
            tips: "Practice modal verb pronunciation"
        },
        {
            text: "I completely understand your point",
            focus: "Showing agreement",
            tips: "Focus on word stress and linking"
        },
        {
            text: "Let me think about it first",
            focus: "Decision making",
            tips: "Practice 'th' sound and intonation"
        },
        {
            text: "The meeting starts at three",
            focus: "Time expressions",
            tips: "Focus on number pronunciation"
        },
        {
            text: "This project is interesting",
            focus: "Work discussions",
            tips: "Practice 'ing' ending clearly"
        },
        {
            text: "I usually exercise after work",
            focus: "Daily routines",
            tips: "Focus on 'u' and 'r' sounds"
        }
    ],
    high: [
        {
            text: "The technological advancement is remarkable",
            focus: "Complex vocabulary",
            tips: "Break down 'technological' into syllables"
        },
        {
            text: "Environmental sustainability matters",
            focus: "Academic topics",
            tips: "Focus on clear syllables in long words"
        },
        {
            text: "Please elaborate on your perspective",
            focus: "Professional discussion",
            tips: "Practice formal vocabulary pronunciation"
        },
        {
            text: "The implementation was particularly successful",
            focus: "Business reporting",
            tips: "Focus on word stress in long sentences"
        },
        {
            text: "We should prioritize organizational efficiency",
            focus: "Management concepts",
            tips: "Practice breaking down complex words"
        },
        {
            text: "The statistical analysis shows significant growth",
            focus: "Data discussion",
            tips: "Focus on technical term pronunciation"
        },
        {
            text: "I appreciate your comprehensive feedback",
            focus: "Professional communication",
            tips: "Practice clear articulation of long words"
        },
        {
            text: "The methodology requires further development",
            focus: "Academic discussion",
            tips: "Focus on scientific terminology"
        },
        {
            text: "We need to establish clear objectives",
            focus: "Goal setting",
            tips: "Practice stress on key terms"
        },
        {
            text: "The preliminary results are encouraging",
            focus: "Research discussion",
            tips: "Focus on academic vocabulary"
        }
    ]
};

let currentPhraseIndex = 0;

// Add state tracking for chatbot
let isChatbotReady = false;
let currentPracticeState = {
    hasStarted: false,
    currentPhrase: null,
    difficulty: 'simple'
};

// Initialize WebSocket connection
function initWebSocket() {
    const protocol = window.location.protocol === 'https:' ? 'wss://' : 'ws://';
    socket = new WebSocket(protocol + window.location.host + '/ws/chat');
    
    socket.onmessage = function(event) {
        const response = event.data;
        appendMessage(response, 'bot');
        speakResponse(response).then(() => {
            // After bot finishes speaking, restart recording if it was active
            if (isCollectingInput) {
                const startButton = document.getElementById('startRecording');
                const stopButton = document.getElementById('stopRecording');
                if (startButton && !startButton.disabled) {
                    startButton.click();
                }
            }
        });
    };
    
    socket.onclose = function() {
        console.log('WebSocket connection closed');
        setTimeout(initWebSocket, 3000);
    };

    socket.onerror = function(error) {
        console.error('WebSocket error:', error);
    };
}

// Text to Speech function - modified for faster response
function speakResponse(text) {
    return new Promise((resolve) => {
        if (!text) {
            resolve();
            return;
        }
        
        // Cancel any ongoing speech immediately
        window.speechSynthesis.cancel();
        
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 0.9;  // Slightly slower rate for better clarity
        utterance.pitch = 1.0;
        utterance.volume = 1.0;
        utterance.lang = 'en-US';

        // Keep speech synthesis active with shorter interval
        let speechTimer;
        function keepAlive() {
            window.speechSynthesis.pause();
            window.speechSynthesis.resume();
            speechTimer = setTimeout(keepAlive, 2000); // Reduced from 5000ms to 2000ms
        }

        const speak = () => {
            const voices = window.speechSynthesis.getVoices();
            const englishVoices = voices.filter(voice => 
                voice.lang.startsWith('en-') && !voice.localService
            );
            
            if (englishVoices.length > 0) {
                utterance.voice = englishVoices[0];
            }
            
            keepAlive(); // Start keeping speech synthesis active
            window.speechSynthesis.speak(utterance);
        };

        const botMessage = document.querySelector('.message.bot-message:last-child');
        if (botMessage) {
            const speakingIndicator = document.createElement('div');
            speakingIndicator.className = 'speaking-indicator';
            speakingIndicator.textContent = '🔊';
            botMessage.appendChild(speakingIndicator);

            utterance.onstart = () => {
                isSpeaking = true;
                botMessage.classList.add('speaking');
            };

            utterance.onend = () => {
                isSpeaking = false;
                botMessage.classList.remove('speaking');
                const indicator = botMessage.querySelector('.speaking-indicator');
                if (indicator) {
                    indicator.remove();
                }
                if (speechTimer) {
                    clearTimeout(speechTimer);
                }
                window.speechSynthesis.cancel();
                resolve();
            };

            utterance.onerror = (event) => {
                console.error('Speech synthesis error:', event);
                isSpeaking = false;
                botMessage.classList.remove('speaking');
                const indicator = botMessage.querySelector('.speaking-indicator');
                if (indicator) {
                    indicator.remove();
                }
                if (speechTimer) {
                    clearTimeout(speechTimer);
                }
                window.speechSynthesis.cancel();
                resolve();
            };
        }

        // Pre-load voices if needed
        if (window.speechSynthesis.getVoices().length === 0) {
            window.speechSynthesis.addEventListener('voiceschanged', () => {
                speak();
            }, { once: true });
        } else {
            // Speak immediately
            speak();
        }
    });
}

// Grammar Checker Functions
function initGrammarChecker() {
    const startButton = document.getElementById('startGrammarRecording');
    const stopButton = document.getElementById('stopGrammarRecording');
    const checkButton = document.getElementById('checkGrammar');
    const inputArea = document.getElementById('grammarInput');
    const resultsDiv = document.getElementById('grammarResults');

    const grammarRecognition = new (window.SpeechRecognition || window.webkitSpeechRecognition)();
    grammarRecognition.continuous = true;
    grammarRecognition.interimResults = true;
    
    let currentTranscript = '';
    let silenceTimer = null;
    const SILENCE_DURATION = 1000; // 1 second of silence

    grammarRecognition.onstart = function() {
        console.log('Grammar recognition started');
        currentTranscript = '';
        inputArea.value = '';
        resultsDiv.style.display = 'none';
    };

    grammarRecognition.onresult = function(event) {
        let interimTranscript = '';
        let finalText = '';
        
        // Collect all results
        for (let i = event.resultIndex; i < event.results.length; i++) {
            const transcript = event.results[i][0].transcript;
            if (event.results[i].isFinal) {
                finalText += transcript;
            } else {
                interimTranscript += transcript;
            }
        }
        
        // Update current transcript if we have final text
        if (finalText) {
            currentTranscript += finalText + ' ';
            inputArea.value = currentTranscript;
            
            // Reset silence timer
            if (silenceTimer) {
                clearTimeout(silenceTimer);
            }
            
            // Start new silence timer
            silenceTimer = setTimeout(() => {
                if (currentTranscript.trim()) {
                    stopButton.click();
                    checkGrammar(currentTranscript.trim());
                }
            }, SILENCE_DURATION);
        }
        
        // Show interim results
        if (interimTranscript) {
            inputArea.value = currentTranscript + interimTranscript;
        }
    };

    grammarRecognition.onerror = function(event) {
        console.error('Grammar recognition error:', event.error);
        if (silenceTimer) {
            clearTimeout(silenceTimer);
        }
        startButton.disabled = false;
        stopButton.disabled = true;
    };

    grammarRecognition.onend = function() {
        console.log('Grammar recognition ended');
        if (silenceTimer) {
            clearTimeout(silenceTimer);
        }
        startButton.disabled = false;
        stopButton.disabled = true;
    };

    if (startButton) {
        startButton.addEventListener('click', () => {
            startButton.disabled = true;
            stopButton.disabled = false;
            if (silenceTimer) {
                clearTimeout(silenceTimer);
            }
            currentTranscript = '';
            grammarRecognition.start();
        });
    }

    if (stopButton) {
        stopButton.addEventListener('click', () => {
            startButton.disabled = false;
            stopButton.disabled = true;
            if (silenceTimer) {
                clearTimeout(silenceTimer);
            }
            grammarRecognition.stop();
        });
    }

    // Handle manual text input checking
    if (checkButton) {
        checkButton.addEventListener('click', () => {
            const text = inputArea.value.trim();
            if (text) {
                checkGrammar(text);
            }
        });
    }

    // Enter key in textarea triggers grammar check
    if (inputArea) {
        inputArea.addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                checkButton.click();
            }
        });
    }
}

async function checkGrammar(text) {
    const resultsDiv = document.getElementById('grammarResults');
    
    try {
        // Show loading state
        resultsDiv.style.display = 'block';
        resultsDiv.innerHTML = '<div class="text-center"><div class="spinner-border text-primary" role="status"><span class="visually-hidden">Loading...</span></div><p class="mt-2">Checking grammar...</p></div>';

        const response = await fetch('/api/grammar/check', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ text }),
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || 'Grammar check failed');
        }

        if (!data.analysis) {
            throw new Error('Invalid response format');
        }

        // Parse the analysis JSON string into an object
        const analysis = JSON.parse(data.analysis);
        
        if (!analysis.errors || !analysis.correctedText) {
            throw new Error('Invalid analysis format');
        }

        displayGrammarResults(analysis);
    } catch (error) {
        console.error('Error checking grammar:', error);
        resultsDiv.innerHTML = `
            <div class="alert alert-danger">
                <h5 class="alert-heading">Error checking grammar</h5>
                <p>${error.message || 'Please try again later.'}</p>
            </div>
        `;
    }
}

function displayGrammarResults(result) {
    const resultsDiv = document.getElementById('grammarResults');
    resultsDiv.style.display = 'block';
    
    let html = '<div class="corrections-container">';
    
    if (result.errors && result.errors.length > 0) {
        html += '<h5 class="mb-3">Grammar Corrections:</h5>';
        result.errors.forEach(error => {
            html += `
                <div class="correction-item mb-3">
                    <div class="correction-details p-3 border rounded bg-light">
                        <div class="correction-text mb-2">
                            <span class="text-danger"><i class="fas fa-times-circle"></i> ${error.original}</span>
                            <span class="correction-arrow mx-2">→</span>
                            <span class="correct-word text-success"><i class="fas fa-check-circle"></i> ${error.correction}</span>
                        </div>
                        <div class="explanation text-muted">
                            <i class="fas fa-info-circle"></i> ${error.explanation}
                        </div>
                    </div>
                </div>
            `;
        });
        
        html += `
            <div class="corrected-text-section mt-4">
                <h5>Corrected Text:</h5>
                <div class="p-3 border rounded bg-white">
                    ${result.correctedText}
                </div>
            </div>
        `;
    } else {
        // Only show "Perfect" message if the text is actually correct
        const hasBasicErrors = /[A-Z]/.test(result.correctedText) !== /[A-Z]/.test(result.correctedText) || // Capitalization mismatch
                              result.correctedText.toLowerCase() !== result.correctedText.toLowerCase() || // Content mismatch
                              !/^[A-Z]/.test(result.correctedText); // Doesn't start with capital letter
        
        if (!hasBasicErrors) {
            html += `
                <div class="alert alert-success">
                    <i class="fas fa-check-circle"></i> Perfect! No grammar errors found.
                </div>
            `;
        } else {
            html += `
                <div class="alert alert-warning">
                    <i class="fas fa-exclamation-circle"></i> Unable to analyze grammar properly. Please try again.
                </div>
            `;
        }
        
        html += `
            <div class="mt-3">
                <strong>Your text:</strong>
                <div class="p-3 border rounded bg-white">
                    ${result.correctedText}
                </div>
            </div>
        `;
    }
    
    html += '</div>';
    resultsDiv.innerHTML = html;
}

// Accent Checker Functions
function initAccentChecker() {
    try {
        // Check browser support for speech recognition
        if (!('SpeechRecognition' in window) && !('webkitSpeechRecognition' in window)) {
            throw new Error('Speech recognition is not supported in this browser. Please use Chrome or Edge.');
        }
        
        // Initialize speech recognition
        window.accentRecognition = new (window.SpeechRecognition || window.webkitSpeechRecognition)();
        window.accentRecognition.continuous = false; // Changed to false to better handle single phrases
        window.accentRecognition.interimResults = true;
        window.accentRecognition.lang = 'en-US';
        
        // Get UI elements
        const transcriptDiv = document.querySelector('.real-time-transcript') || createTranscriptDiv();
        const startButton = document.getElementById('startAccentRecording');
        const stopButton = document.getElementById('stopAccentRecording');
        const listenButton = document.getElementById('listenPhrase');
        const nextButton = document.getElementById('nextPhrase');
        
        // Set up event handlers
        window.accentRecognition.onstart = function() {
            console.log('Accent recognition started');
            if (transcriptDiv) {
                transcriptDiv.innerHTML = `
                    <div class="alert alert-info">
                        <i class="fas fa-microphone"></i> Listening... Speak the phrase now.
                    </div>
                `;
            }
            if (startButton) startButton.disabled = true;
            if (stopButton) stopButton.disabled = false;
        };
        
        window.accentRecognition.onresult = function(event) {
            console.log('Got speech recognition result');
            let interimTranscript = '';
            let finalTranscript = '';

            for (let i = event.resultIndex; i < event.results.length; i++) {
                const transcript = event.results[i][0].transcript;
                if (event.results[i].isFinal) {
                    finalTranscript = transcript;
                    console.log('Final transcript:', finalTranscript);
                    
                    // Stop recording automatically after final result
                    window.accentRecognition.stop();
                } else {
                    interimTranscript = transcript;
                    console.log('Interim transcript:', interimTranscript);
                }
            }

            // Update transcript display
            if (transcriptDiv) {
                if (interimTranscript) {
                    transcriptDiv.innerHTML = `
                        <div class="current-speech alert alert-info">
                            <strong>You're saying:</strong> ${interimTranscript}
                        </div>
                    `;
                }
                
                if (finalTranscript) {
                    transcriptDiv.innerHTML = `
                        <div class="final-speech alert alert-success">
                            <strong>You said:</strong> ${finalTranscript}
                        </div>
                    `;
                    
                    // Process the final transcript
                    if (currentPracticeState.currentPhrase) {
                        const analysisResult = analyzeAccuracy(finalTranscript.trim(), currentPracticeState.currentPhrase.text);
                        console.log('Analysis result:', analysisResult);
                        updateAccuracyDisplay(analysisResult);
                        
                        // Record progress
                        const sessionDuration = Math.round((Date.now() - sessionStartTime) / 1000);
                        recordProgress('ACCENT', currentPracticeState.difficulty, analysisResult.accuracy, sessionDuration);
                        recordPracticedPhrase(currentPracticeState.currentPhrase.text, finalTranscript, analysisResult.accuracy, currentPracticeState.difficulty);
                    }
                }
            }
        };
        
        window.accentRecognition.onerror = function(event) {
            console.error('Speech recognition error:', event.error);
            if (transcriptDiv) {
                transcriptDiv.innerHTML = `
                    <div class="alert alert-danger">
                        <i class="fas fa-exclamation-circle"></i> Error: ${event.error}. Please try again.
                    </div>
                `;
            }
            if (startButton) startButton.disabled = false;
            if (stopButton) stopButton.disabled = true;
        };
        
        window.accentRecognition.onend = function() {
            console.log('Speech recognition ended');
            if (startButton) startButton.disabled = false;
            if (stopButton) stopButton.disabled = true;
        };
        
        // Add click handlers for buttons
        if (startButton) {
            startButton.onclick = function() {
                try {
                    console.log('Starting accent recording...');
                    sessionStartTime = Date.now();
                    
                    // Clear previous displays
                    if (transcriptDiv) transcriptDiv.innerHTML = '';
                    const accuracyBar = document.getElementById('accuracyBar');
                    const accuracyText = document.getElementById('accuracyText');
                    if (accuracyBar) accuracyBar.style.width = '0%';
                    if (accuracyText) accuracyText.textContent = 'Speak the phrase...';
                    
                    window.accentRecognition.start();
                } catch (error) {
                    console.error('Error starting recognition:', error);
                    alert('Error starting speech recognition. Please try again.');
                    this.disabled = false;
                    if (stopButton) stopButton.disabled = true;
                }
            };
        }
        
        if (stopButton) {
            stopButton.onclick = function() {
                try {
                    console.log('Stopping accent recording...');
                    window.accentRecognition.stop();
                } catch (error) {
                    console.error('Error stopping recognition:', error);
                }
            };
        }
        
        // Enable buttons if we have a current phrase
        if (currentPracticeState.currentPhrase) {
            if (startButton) startButton.disabled = false;
            if (listenButton) listenButton.disabled = false;
            if (nextButton) nextButton.disabled = false;
        }
        
    } catch (error) {
        console.error('Error initializing accent checker:', error);
        const practiceArea = document.getElementById('practiceArea');
        if (practiceArea) {
            practiceArea.innerHTML = `
                <div class="alert alert-danger">
                    <h5>Speech Recognition Error</h5>
                    <p>${error.message}</p>
                    <p>Please make sure you're using a supported browser (Chrome recommended) and have given microphone permissions.</p>
                </div>
            `;
        }
    }
}

// Helper function to create transcript div
function createTranscriptDiv() {
    const transcriptDiv = document.createElement('div');
    transcriptDiv.className = 'real-time-transcript mt-3';
    const practiceArea = document.getElementById('practiceArea');
    if (practiceArea) {
        practiceArea.appendChild(transcriptDiv);
    }
    return transcriptDiv;
}

// Helper function to update accuracy display
function updateAccuracyDisplay(analysisResult) {
    const accuracyBar = document.getElementById('accuracyBar');
    const accuracyText = document.getElementById('accuracyText');
    
    if (accuracyBar) {
        accuracyBar.style.width = `${analysisResult.accuracy}%`;
        accuracyBar.className = `progress-bar ${getAccuracyClass(analysisResult.accuracy)}`;
    }
    
    if (accuracyText) {
        let feedbackHtml = `<div class="mt-2"><strong>Accuracy: ${analysisResult.accuracy}%</strong>`;
        
        // Add pronunciation tips if accuracy is not 100%
        if (analysisResult.accuracy < 100) {
            feedbackHtml += `<div class="pronunciation-feedback mt-2">`;
            
            // Quick tips for mispronounced words
            let mispronouncedWords = analysisResult.wordAnalysis.filter(word => !word.match);
            if (mispronouncedWords.length > 0) {
                feedbackHtml += `
                    <div class="alert alert-info mt-2">
                        <strong>Quick Tips:</strong><br>
                `;
                
                mispronouncedWords.forEach(word => {
                    feedbackHtml += `• "${word.target}": ${getPronunciationTip(word.target, word.spoken)}<br>`;
                });
                
                feedbackHtml += `</div>`;
            }
            
            // Add general tip only if accuracy is low
            if (analysisResult.accuracy < 70) {
                feedbackHtml += `
                    <div class="alert alert-warning mt-2">
                        💡 Try listening to the correct pronunciation and practice slowly
                    </div>
                `;
            }
            
            feedbackHtml += `</div>`;
        }
        
        accuracyText.innerHTML = feedbackHtml;
    }
}

// Helper function to get pronunciation tips
function getPronunciationTip(target, spoken) {
    // Common pronunciation patterns
    const patterns = {
        th: "Place your tongue between your teeth and blow air out",
        r: "Curl your tongue back slightly",
        w: "Round your lips more",
        v: "Touch your bottom lip with your upper teeth",
        l: "Touch the roof of your mouth with your tongue",
        ng: "Make the sound in the back of your throat",
        ed: "For past tense, remember it can sound like 't', 'd', or 'id'"
    };
    
    // Check for common sound patterns
    for (let pattern in patterns) {
        if (target.includes(pattern) && !spoken.includes(pattern)) {
            return patterns[pattern];
        }
    }
    
    // Default tips based on word length difference
    if (spoken.length < target.length) {
        return "Try to pronounce all syllables clearly";
    } else if (spoken.length > target.length) {
        return "Try to be more concise with the pronunciation";
    }
    
    return "Focus on matching the exact sounds of the word";
}

// Helper function to get accuracy class
function getAccuracyClass(accuracy) {
    if (accuracy >= 90) return 'bg-success';
    if (accuracy >= 70) return 'bg-info';
    if (accuracy >= 50) return 'bg-warning';
    return 'bg-danger';
}

// Update the setDifficulty function
function setDifficulty(level) {
    currentPracticeState.difficulty = level;
    currentPracticeState.hasStarted = true;
    
    // Show practice area
    const practiceArea = document.getElementById('practiceArea');
    if (practiceArea) {
        practiceArea.style.display = 'block';
    }
    
    // Get first phrase
    getNewPhrase(level);
    
    // Enable recording buttons and set up handlers
    const startButton = document.getElementById('startAccentRecording');
    const stopButton = document.getElementById('stopAccentRecording');
    const listenButton = document.getElementById('listenPhrase');
    const nextButton = document.getElementById('nextPhrase');
    
    if (startButton) startButton.disabled = false;
    if (stopButton) stopButton.disabled = true;
    
    // Set up Listen button handler
    if (listenButton) {
        listenButton.disabled = false;
        listenButton.onclick = function() {
            if (currentPracticeState.currentPhrase && currentPracticeState.currentPhrase.text) {
                speakResponse(currentPracticeState.currentPhrase.text);
            }
        };
    }
    
    // Set up Next Phrase button handler
    if (nextButton) {
        nextButton.disabled = false;
        nextButton.onclick = function() {
            if (currentPracticeState.difficulty) {
                getNewPhrase(currentPracticeState.difficulty);
            }
        };
    }
}

// Update getNewPhrase function
async function getNewPhrase(difficulty) {
    try {
        // Show loading state
        const currentPhraseElement = document.getElementById('currentPhrase');
        if (currentPhraseElement) {
            currentPhraseElement.innerHTML = `
                <div class="alert alert-info">
                    <div class="spinner-border spinner-border-sm" role="status">
                        <span class="visually-hidden">Loading...</span>
                    </div>
                    Loading new phrase...
                </div>
            `;
        }

        // Fetch phrase from API
        const response = await fetch('/api/accent/generate-phrase', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ difficulty })
        });

        if (!response.ok) {
            throw new Error('Failed to get phrase from API');
        }

        const data = await response.json();
        let phraseData;
        
        try {
            // Parse the response data
            phraseData = typeof data.response === 'string' ? JSON.parse(data.response) : data.response;
            
            // If we don't get valid phrase data, throw error
            if (!phraseData || !phraseData.text) {
                throw new Error('Invalid phrase data');
            }
        } catch (e) {
            console.log('Error parsing API response, using fallback phrase');
            // Use fallback phrase if API call fails
            phraseData = practiceSentences[difficulty][Math.floor(Math.random() * practiceSentences[difficulty].length)];
        }

        // Remove any remaining punctuation
        phraseData.text = removePunctuation(phraseData.text);
        
        // Update current phrase state
        currentPracticeState.currentPhrase = phraseData;
        
        // Update the display
        if (currentPhraseElement) {
            currentPhraseElement.innerHTML = `
                <div class="current-phrase-container p-3 border rounded">
                    <div class="difficulty-badge badge bg-${getDifficultyColor(difficulty)} mb-2">
                        ${difficulty.charAt(0).toUpperCase() + difficulty.slice(1)}
                    </div>
                    <div class="phrase-text h4 mb-3">${phraseData.text}</div>
                    <div class="focus-area text-muted mb-2">
                        <i class="fas fa-bullseye"></i> Focus: ${phraseData.focus || 'Clear pronunciation'}
                    </div>
                </div>
            `;
        }
        
        // Reset accuracy display
        const accuracyBar = document.getElementById('accuracyBar');
        const accuracyText = document.getElementById('accuracyText');
        
        if (accuracyBar) accuracyBar.style.width = '0%';
        if (accuracyText) accuracyText.innerHTML = '<div class="mt-2">Speak the phrase above...</div>';
        
        // Clear transcript
        const transcriptDiv = document.querySelector('.real-time-transcript');
        if (transcriptDiv) {
            transcriptDiv.innerHTML = '';
        }
        
    } catch (error) {
        console.error('Error getting new phrase:', error);
        // Show error and use fallback phrase
        const fallbackPhrase = practiceSentences[difficulty][Math.floor(Math.random() * practiceSentences[difficulty].length)];
        currentPracticeState.currentPhrase = fallbackPhrase;
        
        const currentPhraseElement = document.getElementById('currentPhrase');
        if (currentPhraseElement) {
            currentPhraseElement.innerHTML = `
                <div class="alert alert-warning">
                    <p>Could not fetch new phrase from server. Using practice phrase:</p>
                    <div class="phrase-text h4 mb-3">${fallbackPhrase.text}</div>
                    <div class="focus-area text-muted mb-2">${fallbackPhrase.focus}</div>
                </div>
            `;
        }
    }
}

// Progress Tracking Functions
function initProgressTracking() {
    const accuracyCtx = document.getElementById('accuracyChart').getContext('2d');
    const practiceCtx = document.getElementById('practiceChart').getContext('2d');

    // Initialize accuracy trend chart
    accuracyChart = new Chart(accuracyCtx, {
        type: 'line',
        data: {
            labels: [],
            datasets: [{
                label: 'Overall Accuracy',
                data: [],
                borderColor: 'rgb(75, 192, 192)',
                tension: 0.1,
                fill: false
            }, {
                label: 'Simple Phrases',
                data: [],
                borderColor: 'rgb(75, 192, 75)',
                tension: 0.1,
                fill: false
            }, {
                label: 'Moderate Phrases',
                data: [],
                borderColor: 'rgb(255, 159, 64)',
                tension: 0.1,
                fill: false
            }, {
                label: 'High Difficulty',
                data: [],
                borderColor: 'rgb(255, 99, 132)',
                tension: 0.1,
                fill: false
            }]
        },
        options: {
            responsive: true,
            plugins: {
                title: {
                    display: true,
                    text: 'Pronunciation Accuracy Progress'
                },
                tooltip: {
                    mode: 'index',
                    intersect: false
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    max: 100,
                    title: {
                        display: true,
                        text: 'Accuracy (%)'
                    }
                },
                x: {
                    title: {
                        display: true,
                        text: 'Practice Sessions'
                    }
                }
            }
        }
    });

    // Initialize practice activity chart
    practiceChart = new Chart(practiceCtx, {
        type: 'bar',
        data: {
            labels: [],
            datasets: [{
                label: 'Practice Minutes',
                data: [],
                backgroundColor: [
                    'rgba(75, 192, 75, 0.5)',  // Simple
                    'rgba(255, 159, 64, 0.5)', // Moderate
                    'rgba(255, 99, 132, 0.5)'  // High
                ],
                borderColor: [
                    'rgb(75, 192, 75)',
                    'rgb(255, 159, 64)',
                    'rgb(255, 99, 132)'
                ],
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            plugins: {
                title: {
                    display: true,
                    text: 'Practice Time by Difficulty Level'
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    title: {
                        display: true,
                        text: 'Minutes'
                    }
                }
            }
        }
    });

    // Load initial data
    updateProgressCharts();
}

// Function to record progress
async function recordProgress(sessionType, difficulty, accuracy, duration) {
    try {
        const response = await fetch('/api/progress/record', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                sessionType,
                difficulty,
                accuracy,
                duration
            })
        });

        if (!response.ok) {
            throw new Error('Failed to record progress');
        }

        const result = await response.json();
        console.log('Progress recorded:', result);

        // Update charts immediately
        updateProgressCharts();
    } catch (error) {
        console.error('Error recording progress:', error);
    }
}

// Function to update progress charts
async function updateProgressCharts() {
    try {
        const response = await fetch('/api/progress/stats/ACCENT?days=7');
        if (!response.ok) {
            throw new Error('Failed to fetch progress stats');
        }

        const stats = await response.json();
        console.log('Received progress stats:', stats);

        if (stats && stats.dailyStats) {
            updateChartsWithData(stats);
            
            // Display summary statistics
            displaySummaryStats(stats);
            
            // Display recent phrases if available
            if (stats.recentPhrases && stats.recentPhrases.length > 0) {
                displayRecentPhrases(stats.recentPhrases);
            }
        }
    } catch (error) {
        console.error('Error updating progress charts:', error);
    }
}

// Function to update charts with new data
function updateChartsWithData(stats) {
    const dates = Object.keys(stats.dailyStats);
    
    // Prepare data for accuracy chart
    const accuracyData = {
        overall: [],
        simple: [],
        moderate: [],
        high: []
    };
    
    const practiceData = {
        simple: 0,
        moderate: 0,
        high: 0
    };

    dates.forEach(date => {
        const dayStats = stats.dailyStats[date];
        
        // Accuracy data
        accuracyData.overall.push(dayStats.avgAccuracy || 0);
        accuracyData.simple.push(dayStats.accuracyByDifficulty?.simple || 0);
        accuracyData.moderate.push(dayStats.accuracyByDifficulty?.moderate || 0);
        accuracyData.high.push(dayStats.accuracyByDifficulty?.high || 0);
        
        // Practice time data
        if (dayStats.timeByDifficulty) {
            practiceData.simple += (dayStats.timeByDifficulty.simple || 0) / 60;
            practiceData.moderate += (dayStats.timeByDifficulty.moderate || 0) / 60;
            practiceData.high += (dayStats.timeByDifficulty.high || 0) / 60;
        }
    });

    // Update accuracy chart
    accuracyChart.data.labels = dates;
    accuracyChart.data.datasets[0].data = accuracyData.overall;
    accuracyChart.data.datasets[1].data = accuracyData.simple;
    accuracyChart.data.datasets[2].data = accuracyData.moderate;
    accuracyChart.data.datasets[3].data = accuracyData.high;
    accuracyChart.update();

    // Update practice chart
    practiceChart.data.labels = ['Simple', 'Moderate', 'High'];
    practiceChart.data.datasets[0].data = [
        Math.round(practiceData.simple),
        Math.round(practiceData.moderate),
        Math.round(practiceData.high)
    ];
    practiceChart.update();
}

// Function to display summary statistics
function displaySummaryStats(stats) {
    const summaryDiv = document.getElementById('progressSummary');
    if (summaryDiv) {
        const totalPhrases = stats.totalPractices || 0;
        const avgAccuracy = stats.averageAccuracy || 0;
        const bestScore = stats.bestScore || 0;
        const totalTime = Math.round((stats.totalPracticeTime || 0) / 60);

        summaryDiv.innerHTML = `
            <div class="row g-3 mb-4">
                <div class="col-md-6 col-lg-3">
                    <div class="card h-100">
                        <div class="card-body text-center">
                            <h6 class="card-title text-muted mb-2">Total Phrases</h6>
                            <h2 class="mb-0">${totalPhrases}</h2>
                        </div>
                    </div>
                </div>
                <div class="col-md-6 col-lg-3">
                    <div class="card h-100">
                        <div class="card-body text-center">
                            <h6 class="card-title text-muted mb-2">Average Accuracy</h6>
                            <h2 class="mb-0">${avgAccuracy}%</h2>
                        </div>
                    </div>
                </div>
                <div class="col-md-6 col-lg-3">
                    <div class="card h-100">
                        <div class="card-body text-center">
                            <h6 class="card-title text-muted mb-2">Best Score</h6>
                            <h2 class="mb-0">${bestScore}%</h2>
                        </div>
                    </div>
                </div>
                <div class="col-md-6 col-lg-3">
                    <div class="card h-100">
                        <div class="card-body text-center">
                            <h6 class="card-title text-muted mb-2">Total Practice Time</h6>
                            <h2 class="mb-0">${totalTime} min</h2>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }
}

// Chat Functions
function sendMessage(message) {
    if (socket && socket.readyState === WebSocket.OPEN) {
        socket.send(message);
        appendMessage(message, 'user');
    }
}

function appendMessage(message, sender) {
    const chatMessages = document.getElementById('chatMessages');
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${sender}-message`;
    
    const contentDiv = document.createElement('div');
    contentDiv.className = 'message-content';
    contentDiv.textContent = message;
    
    messageDiv.appendChild(contentDiv);
    
    if (sender === 'bot') {
        const controlsDiv = document.createElement('div');
        controlsDiv.className = 'message-controls';
        
        const speakButton = document.createElement('button');
        speakButton.className = 'btn btn-sm btn-outline-secondary';
        speakButton.innerHTML = '<i class="fas fa-volume-up"></i>';
        speakButton.title = 'Listen';
        speakButton.onclick = () => speakResponse(message);
        
        controlsDiv.appendChild(speakButton);
        messageDiv.appendChild(controlsDiv);
    }
    
    chatMessages.appendChild(messageDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

// Initialize Chat Recording
function initChatRecording() {
    const startButton = document.getElementById('startRecording');
    const stopButton = document.getElementById('stopRecording');
    const textInput = document.getElementById('textInput');
    const sendTextButton = document.getElementById('sendText');
    
    const chatRecognition = new (window.SpeechRecognition || window.webkitSpeechRecognition)();
    chatRecognition.continuous = true;
    chatRecognition.interimResults = true;
    
    let currentTranscript = '';
    let isCollectingInput = false;
    let silenceTimer = null;
    const SILENCE_DURATION = 1000; // 1 second of silence
    
    // Handle text input
    if (sendTextButton) {
        sendTextButton.addEventListener('click', () => {
            const text = textInput.value.trim();
            if (text) {
                sendMessage(text);
                textInput.value = '';
            }
        });
    }

    if (textInput) {
        textInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                sendTextButton.click();
            }
        });
    }
    
    chatRecognition.onstart = function() {
        console.log('Speech recognition started');
        currentTranscript = '';
        isCollectingInput = true;
    };
    
    chatRecognition.onresult = function(event) {
        let interimTranscript = '';
        let finalText = '';
        
        // Collect all results
        for (let i = event.resultIndex; i < event.results.length; i++) {
            const transcript = event.results[i][0].transcript;
            if (event.results[i].isFinal) {
                finalText += transcript;
            } else {
                interimTranscript += transcript;
            }
        }
        
        // Update current transcript if we have final text
        if (finalText) {
            currentTranscript += finalText + ' ';
            
            // Reset silence timer
            if (silenceTimer) {
                clearTimeout(silenceTimer);
            }
            
            // Start new silence timer
            silenceTimer = setTimeout(() => {
                if (currentTranscript.trim()) {
                    const finalMessage = currentTranscript.trim();
                    sendMessage(finalMessage);
                    currentTranscript = '';
                    // Stop recording after sending message
                    stopButton.click();
                }
            }, SILENCE_DURATION);
        }
    };
    
    chatRecognition.onerror = function(event) {
        console.error('Speech recognition error:', event.error);
        if (silenceTimer) {
            clearTimeout(silenceTimer);
        }
        startButton.disabled = false;
        stopButton.disabled = true;
        isCollectingInput = false;
    };
    
    chatRecognition.onend = function() {
        console.log('Speech recognition ended');
        if (isCollectingInput && currentTranscript.trim()) {
            const finalMessage = currentTranscript.trim();
            sendMessage(finalMessage);
        }
        if (silenceTimer) {
            clearTimeout(silenceTimer);
        }
        currentTranscript = '';
        isCollectingInput = false;
        startButton.disabled = false;
        stopButton.disabled = true;
    };
    
    if (startButton) {
        startButton.addEventListener('click', () => {
            startButton.disabled = true;
            stopButton.disabled = false;
            if (silenceTimer) {
                clearTimeout(silenceTimer);
            }
            currentTranscript = '';
            chatRecognition.start();
        });
    }
    
    if (stopButton) {
        stopButton.addEventListener('click', () => {
            startButton.disabled = false;
            stopButton.disabled = true;
            isCollectingInput = false;
            if (silenceTimer) {
                clearTimeout(silenceTimer);
            }
            chatRecognition.stop();
        });
    }
}

// Helper function to get difficulty color
function getDifficultyColor(difficulty) {
    switch(difficulty) {
        case 'simple': return 'success';
        case 'moderate': return 'warning';
        case 'high': return 'danger';
        default: return 'primary';
    }
}

// Add function to record practiced phrases
async function recordPracticedPhrase(targetPhrase, spokenPhrase, accuracy, difficulty) {
    try {
        const response = await fetch('/api/progress/phrases/record', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                targetPhrase,
                spokenPhrase,
                accuracy,
                difficulty
            })
        });

        if (!response.ok) {
            throw new Error('Failed to record practiced phrase');
        }

        // Update progress charts after recording new phrase
        updateProgressCharts();
    } catch (error) {
        console.error('Error recording practiced phrase:', error);
    }
}

// Add function to display recent phrases
function displayRecentPhrases(phrases) {
    const container = document.getElementById('recentPhrases');
    if (!container) return;

    let html = '<h5 class="mb-3">Recent Practice Phrases</h5>';
    html += '<div class="list-group">';

    phrases.forEach(phrase => {
        const date = new Date(phrase.practiceDate).toLocaleDateString();
        const accuracyClass = phrase.accuracy >= 80 ? 'success' : 
                            phrase.accuracy >= 60 ? 'warning' : 'danger';

        html += `
            <div class="list-group-item">
                <div class="d-flex justify-content-between align-items-center">
                    <div>
                        <h6 class="mb-1">Target: ${phrase.targetPhrase}</h6>
                        <p class="mb-1 text-muted">Spoken: ${phrase.spokenPhrase}</p>
                    </div>
                    <div class="text-end">
                        <span class="badge bg-${accuracyClass}">${phrase.accuracy}%</span>
                        <div class="small text-muted">${date}</div>
                        <span class="badge bg-secondary">${phrase.difficulty}</span>
                    </div>
                </div>
            </div>
        `;
    });

    html += '</div>';
    container.innerHTML = html;
}

// Add function to remove punctuation except apostrophes
function removePunctuation(text) {
    // Replace all punctuation except apostrophes with spaces
    return text.replace(/[.,\/#!$%\^&\*;:{}=\-_`~()?"]/g, ' ')
               .replace(/\s+/g, ' ')  // Replace multiple spaces with single space
               .trim();
}

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    // Initialize speech synthesis
    if ('speechSynthesis' in window) {
        window.speechSynthesis.getVoices();
        const dummyUtterance = new SpeechSynthesisUtterance('');
        window.speechSynthesis.speak(dummyUtterance);
        window.speechSynthesis.cancel();
    } else {
        console.error('Speech synthesis not supported');
    }
    
    // Initialize Bootstrap
    if (typeof bootstrap !== 'undefined') {
        // Initialize all tooltips
        const tooltipTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="tooltip"]'));
        tooltipTriggerList.map(function (tooltipTriggerEl) {
            return new bootstrap.Tooltip(tooltipTriggerEl);
        });
        
        // Initialize all popovers
        const popoverTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="popover"]'));
        popoverTriggerList.map(function (popoverTriggerEl) {
            return new bootstrap.Popover(popoverTriggerEl);
        });
    } else {
        console.error('Bootstrap is not loaded');
    }
    
    // Initialize all components
    initWebSocket();
    initGrammarChecker();
    initAccentChecker();
    initProgressTracking();
    initChatRecording();
    initChatbot();
    
    // Add modal event listeners
    document.querySelectorAll('.modal').forEach(modal => {
        modal.addEventListener('shown.bs.modal', function() {
            // Reset components when modal is shown
            if (this.id === 'chatbotModal') {
                initChatbot();
            } else if (this.id === 'grammarModal') {
                document.getElementById('grammarInput').value = '';
                document.getElementById('grammarResults').style.display = 'none';
            } else if (this.id === 'accentModal') {
                // Reset accent checker
                const practiceArea = document.getElementById('practiceArea');
                if (practiceArea) {
                    practiceArea.style.display = 'none';
                }
                const currentPhraseElement = document.getElementById('currentPhrase');
                if (currentPhraseElement) {
                    currentPhraseElement.innerHTML = 'Select a difficulty level to start';
                }
                const accuracyBar = document.getElementById('accuracyBar');
                const accuracyText = document.getElementById('accuracyText');
                if (accuracyBar) accuracyBar.style.width = '0%';
                if (accuracyText) accuracyText.innerHTML = 'Accuracy: 0%';
            }
        });
    });
    
    // Add difficulty button event listeners
    document.querySelectorAll('[data-difficulty]').forEach(button => {
        button.addEventListener('click', function() {
            const difficulty = this.getAttribute('data-difficulty');
            setDifficulty(difficulty);
        });
    });
});

// Update the chatbot initialization
function initChatbot() {
    const chatbotContainer = document.getElementById('chatMessages');
    if (!chatbotContainer) return;

    // Clear any existing messages
    chatbotContainer.innerHTML = '';
    
    // Add welcome message
    appendMessage("Hello! I'm your English learning assistant. How can I help you today?", 'bot');
    
    // Initialize chat recording
    const startButton = document.getElementById('startRecording');
    const stopButton = document.getElementById('stopRecording');
    const textInput = document.getElementById('textInput');
    const sendTextButton = document.getElementById('sendText');
    
    if (startButton && stopButton) {
        startButton.disabled = false;
        stopButton.disabled = true;
    }
    
    if (textInput && sendTextButton) {
        textInput.value = '';
    }
    
    isChatbotReady = true;
}

// Add missing analyzeAccuracy function
function analyzeAccuracy(spokenText, targetText) {
    // Normalize both texts
    spokenText = spokenText.toLowerCase().trim();
    targetText = targetText.toLowerCase().trim();
    
    // Split into words
    const spokenWords = spokenText.split(/\s+/);
    const targetWords = targetText.split(/\s+/);
    
    // Count matching words
    let matchCount = 0;
    const wordAnalysis = [];
    
    // Compare each word
    for (let i = 0; i < Math.max(spokenWords.length, targetWords.length); i++) {
        const spokenWord = spokenWords[i] || '';
        const targetWord = targetWords[i] || '';
        
        // Check if words match or are similar
        const isMatch = spokenWord === targetWord || 
                        (spokenWord.length > 0 && targetWord.length > 0 && 
                         (spokenWord.includes(targetWord) || targetWord.includes(spokenWord)));
        
        wordAnalysis.push({
            spoken: spokenWord,
            target: targetWord,
            match: isMatch
        });
        
        if (isMatch) {
            matchCount++;
        }
    }
    
    // Calculate accuracy percentage
    const accuracy = targetWords.length > 0 ? Math.round((matchCount / targetWords.length) * 100) : 0;
    
    // Check for extra words
    const extraWords = spokenWords.length > targetWords.length ? 
                      spokenWords.slice(targetWords.length) : [];
    
    return {
        accuracy,
        wordAnalysis,
        extraWords
    };
}

// Add missing functions for opening modals
function openChatbot() {
    const chatbotModal = new bootstrap.Modal(document.getElementById('chatbotModal'));
    chatbotModal.show();
}

function openGrammarChecker() {
    const grammarModal = new bootstrap.Modal(document.getElementById('grammarModal'));
    grammarModal.show();
}

function openAccentChecker() {
    const accentModal = new bootstrap.Modal(document.getElementById('accentModal'));
    accentModal.show();
}

function openProgressTracking() {
    const progressModal = new bootstrap.Modal(document.getElementById('progressModal'));
    progressModal.show();
    updateProgressCharts();
}